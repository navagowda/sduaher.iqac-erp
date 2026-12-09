-- SDUAHER IQAC ERP: shared DEMO database (practice data only)
-- Paste this whole file into Supabase > SQL Editor > New query, then click Run.
-- Safe to run more than once.
--
-- What it creates
--   1. demo_state     one row holding the shared practice data (records, history, desk holders)
--   2. save_demo()    the only way to change that row; rejects stale or oversized writes
--   3. demo-evidence  a file bucket for uploaded documents (PDF and images, up to 25 MB each)
--   4. live updates   so a change on one screen appears on every other open screen
--
-- Anyone with the website link can read and act in this demo, exactly as today.
-- Do not upload real or personal documents: the demo is open to anyone with the link.

-- 1. Shared state ------------------------------------------------------------
create table if not exists public.demo_state (
  id         int primary key default 1 check (id = 1),
  data       jsonb not null,
  version    bigint not null default 1,
  updated_at timestamptz not null default now()
);

alter table public.demo_state enable row level security;

drop policy if exists "Anyone can read the demo" on public.demo_state;
create policy "Anyone can read the demo"
  on public.demo_state for select
  to anon, authenticated
  using (true);
-- No insert, update or delete policies: changes go only through save_demo().

-- 2. Write function ------------------------------------------------------------
create or replace function public.save_demo(p_version bigint, p_data jsonb)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v bigint;
begin
  if p_data is null or jsonb_typeof(p_data) <> 'object' or not (p_data ? 'recs') then
    raise exception 'Invalid demo data';
  end if;
  if octet_length(p_data::text) > 3000000 then
    raise exception 'Demo data too large';
  end if;

  if p_version = 0 then
    insert into public.demo_state (id, data, version) values (1, p_data, 1)
    on conflict (id) do nothing;
    if not found then
      raise exception 'conflict';
    end if;
    return 1;
  end if;

  update public.demo_state
     set data = p_data, version = version + 1, updated_at = now()
   where id = 1 and version = p_version
  returning version into v;

  if v is null then
    raise exception 'conflict';
  end if;
  return v;
end;
$$;

revoke all on function public.save_demo(bigint, jsonb) from public;
grant execute on function public.save_demo(bigint, jsonb) to anon, authenticated;

-- 3. Document bucket -----------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('demo-evidence', 'demo-evidence', true, 26214400,
        array['application/pdf','image/png','image/jpeg','image/webp','image/gif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Anyone can upload demo evidence" on storage.objects;
create policy "Anyone can upload demo evidence"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'demo-evidence');
-- Files can be read through the public bucket. No update or delete policies: uploads cannot be altered or removed from the website.

-- 4. Live updates --------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'demo_state'
  ) then
    alter publication supabase_realtime add table public.demo_state;
  end if;
end $$;

-- Done. The website fills the demo with practice data the first time it opens.
