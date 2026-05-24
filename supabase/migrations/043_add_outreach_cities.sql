create table if not exists public.outreach_cities (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz default now() not null,
  unique(name)
);

-- Enable RLS
alter table public.outreach_cities enable row level security;

-- Policies: all authenticated users can read, insert, delete
-- (team-wide visibility to prevent duplicate outreach)
create policy "Allow authenticated read" on public.outreach_cities
  for select to authenticated using (true);

create policy "Allow authenticated insert" on public.outreach_cities
  for insert to authenticated with check (true);

create policy "Allow authenticated delete" on public.outreach_cities
  for delete to authenticated using (true);
