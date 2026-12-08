-- Pet Parent Assistant: core data tables and per-user security
-- Safe to run more than once.

create table if not exists public.pets (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default auth.user_id(),
  name text not null,
  species text not null,
  breed text,
  birthday date,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.care_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default auth.user_id(),
  pet_id uuid not null references public.pets(id) on delete cascade,
  title text not null,
  task_type text not null default 'general',
  due_at timestamptz,
  completed boolean not null default false,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.supplies (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default auth.user_id(),
  pet_id uuid references public.pets(id) on delete cascade,
  name text not null,
  quantity numeric(10,2) not null default 0,
  unit text not null default 'items',
  low_at numeric(10,2) not null default 1,
  created_at timestamptz not null default now()
);

alter table public.pets enable row level security;
alter table public.care_tasks enable row level security;
alter table public.supplies enable row level security;

drop policy if exists "pet owners manage their pets" on public.pets;
create policy "pet owners manage their pets" on public.pets
  for all to authenticated
  using ((select auth.user_id()) = user_id)
  with check ((select auth.user_id()) = user_id);

drop policy if exists "pet owners manage their care tasks" on public.care_tasks;
create policy "pet owners manage their care tasks" on public.care_tasks
  for all to authenticated
  using ((select auth.user_id()) = user_id)
  with check (
    (select auth.user_id()) = user_id
    and exists (
      select 1 from public.pets
      where pets.id = care_tasks.pet_id
        and pets.user_id = (select auth.user_id())
    )
  );

drop policy if exists "pet owners manage their supplies" on public.supplies;
create policy "pet owners manage their supplies" on public.supplies
  for all to authenticated
  using ((select auth.user_id()) = user_id)
  with check (
    (select auth.user_id()) = user_id
    and (pet_id is null or exists (
      select 1 from public.pets
      where pets.id = supplies.pet_id
        and pets.user_id = (select auth.user_id())
    ))
  );

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.pets, public.care_tasks, public.supplies to authenticated;
