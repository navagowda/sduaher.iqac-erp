-- SDUAHER IQAC ERP: daily limit for AI document reading
-- Paste into Supabase > SQL Editor > New query, then click Run. Safe to run more than once.
-- It stores only a date and a count. No documents or personal data are kept here.

create table if not exists public.ai_usage (
  day  date primary key,
  used int  not null default 0
);
alter table public.ai_usage enable row level security;
-- No policies: website visitors cannot read or change this table.

create or replace function public.ai_take(p_limit int)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  n int;
  d date := (now() at time zone 'Asia/Kolkata')::date;
begin
  insert into public.ai_usage (day, used) values (d, 0) on conflict (day) do nothing;
  update public.ai_usage set used = used + 1 where day = d and used < p_limit returning used into n;
  return n is not null;
end;
$$;

revoke all on function public.ai_take(int) from public, anon, authenticated;
grant execute on function public.ai_take(int) to service_role;
