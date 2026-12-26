-- STEVE FLIX leaderboards. Browsers can read the public view and nothing else; only the edge function writes.
create table if not exists public.scores (
  id text primary key,
  board text not null check (board in ('long','high','accuracy','rapid','daily','gold','earnings','legacy')),
  score numeric(14,2) not null check (score >= 0),
  name text not null check (char_length(name) between 1 and 18),
  country text not null default 'UNK' check (country ~ '^[A-Z]{3}$'),
  device text not null,
  day date,
  verified boolean not null default false,
  input_hash text not null,
  inputs jsonb,
  created_at timestamptz not null default now(),
  unique (input_hash)
);
create index if not exists scores_board_score on public.scores (board, score desc);
create index if not exists scores_board_time on public.scores (board, created_at desc);
create index if not exists scores_device on public.scores (device, created_at desc);

create table if not exists public.submission_log (id bigint generated always as identity primary key, device text not null, ip text not null, at timestamptz not null default now());
create index if not exists submission_log_at on public.submission_log (at);

alter table public.scores enable row level security;
alter table public.submission_log enable row level security;
-- No policies on purpose: with RLS on, anon and authenticated can neither read nor write these tables directly.
revoke all on public.scores, public.submission_log from anon, authenticated;

-- Public columns only. Device ids, hashes and raw inputs never leave the database.
create or replace view public.leaderboard with (security_invoker = off) as
  select board, name, country, score, verified, created_at from public.scores;
revoke all on public.leaderboard from anon, authenticated;
grant select on public.leaderboard to anon, authenticated;

-- Rate limit: 12 a minute and 120 a day per device, 40 a minute per network.
create or replace function public.take_submission_slot(p_device text, p_ip text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext(p_device));
  delete from public.submission_log where at < now() - interval '1 day';
  if (select count(*) from public.submission_log where device = p_device and at > now() - interval '1 minute') >= 12
  or (select count(*) from public.submission_log where device = p_device) >= 120
  or (select count(*) from public.submission_log where ip = p_ip and at > now() - interval '1 minute') >= 40 then return false; end if;
  insert into public.submission_log (device, ip) values (p_device, p_ip);
  return true;
end $$;
revoke all on function public.take_submission_slot(text, text) from public, anon, authenticated;
grant execute on function public.take_submission_slot(text, text) to service_role;
