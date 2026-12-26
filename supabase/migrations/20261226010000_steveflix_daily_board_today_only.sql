-- The daily changes event and venue every day, so its board only ever compares scores from today's (UTC) challenge.
create or replace function public.steveflix_board(p_board text, p_span text default 'all', p_device text default null)
returns table (name text, country text, score numeric, verified boolean, created_at timestamptz, mine boolean)
language sql stable security definer set search_path = '' as $$
  select b.name, b.country, b.score, b.verified, b.created_at, b.device = coalesce(p_device, '') from (
    select distinct on (s.device) s.* from public.steveflix_scores s
    where s.board = p_board
      and (p_board <> 'daily' or s.day = (now() at time zone 'utc')::date)
      and s.created_at >= case p_span when 'day' then now() - interval '1 day' when 'week' then now() - interval '7 days' else '-infinity'::timestamptz end
    order by s.device, s.score desc, s.created_at
  ) b order by b.score desc, b.created_at limit 50
$$;
