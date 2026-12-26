-- STEVE FLIX leaderboards. Lives in the shared tiny-mana-jams project, so everything is prefixed steveflix_.
-- Browsers can call steveflix_board() and nothing else; only the steveflix-submit edge function writes.
create table public.steveflix_scores (
  id text primary key,
  board text not null check (board in ('long','high','accuracy','rapid','daily','gold','earnings','legacy')),
  score numeric(14,2) not null check (score >= 0),
  name text not null check (char_length(name) between 1 and 18),
  country text not null default 'UNK' check (country ~ '^[A-Z]{3}$'),
  device text not null,
  day date,
  verified boolean not null default false,
  input_hash text not null unique,
  inputs jsonb,
  created_at timestamptz not null default now()
);
create index steveflix_scores_board_score on public.steveflix_scores (board, score desc);
create index steveflix_scores_board_time on public.steveflix_scores (board, created_at desc);
create index steveflix_scores_device on public.steveflix_scores (device, board, created_at desc);
comment on table public.steveflix_scores is 'STEVE FLIX leaderboard scores. verified = the server replayed the flick. Written only by the steveflix-submit edge function; read only via steveflix_board().';

create table public.steveflix_submissions (id bigint generated always as identity primary key, device text not null, ip text not null, at timestamptz not null default now());
create index steveflix_submissions_at on public.steveflix_submissions (at);
create index steveflix_submissions_device on public.steveflix_submissions (device, at);
create index steveflix_submissions_ip on public.steveflix_submissions (ip, at);
comment on table public.steveflix_submissions is 'STEVE FLIX rate limiting. ip is a salted hash. Rows are deleted after a day.';

-- No policies on purpose: with RLS on, browsers can neither read nor write these tables directly.
alter table public.steveflix_scores enable row level security;
alter table public.steveflix_submissions enable row level security;
revoke all on public.steveflix_scores, public.steveflix_submissions from anon, authenticated;

-- Top 50, one row per device (its best). Device ids, hashes and inputs are never returned.
create function public.steveflix_board(p_board text, p_span text default 'all', p_device text default null)
returns table (name text, country text, score numeric, verified boolean, created_at timestamptz, mine boolean)
language sql stable security definer set search_path = '' as $$
  select b.name, b.country, b.score, b.verified, b.created_at, b.device = coalesce(p_device, '') from (
    select distinct on (s.device) s.* from public.steveflix_scores s
    where s.board = p_board and s.created_at >= case p_span when 'day' then now() - interval '1 day' when 'week' then now() - interval '7 days' else '-infinity'::timestamptz end
    order by s.device, s.score desc, s.created_at
  ) b order by b.score desc, b.created_at limit 50
$$;
revoke all on function public.steveflix_board(text, text, text) from public;
grant execute on function public.steveflix_board(text, text, text) to anon, authenticated;

-- Limits: 12 a minute and 120 a day per device, 40 a minute and 400 a day per network. Also clears old rows.
create function public.steveflix_slot(p_device text, p_ip text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('steveflix'), hashtext(p_ip));
  delete from public.steveflix_submissions where at < now() - interval '1 day';
  if (select count(*) from public.steveflix_submissions where device = p_device and at > now() - interval '1 minute') >= 12
  or (select count(*) from public.steveflix_submissions where device = p_device) >= 120
  or (select count(*) from public.steveflix_submissions where ip = p_ip and at > now() - interval '1 minute') >= 40
  or (select count(*) from public.steveflix_submissions where ip = p_ip) >= 400 then return false; end if;
  insert into public.steveflix_submissions (device, ip) values (p_device, p_ip);
  -- Past a week only a device's best per board can still appear, so the rest go.
  delete from public.steveflix_scores s where s.device = p_device and s.created_at < now() - interval '8 days'
    and exists (select 1 from public.steveflix_scores t where t.device = s.device and t.board = s.board and (t.score, t.id) > (s.score, s.id));
  return true;
end $$;
revoke all on function public.steveflix_slot(text, text) from public, anon, authenticated;
grant execute on function public.steveflix_slot(text, text) to service_role;
