-- PYCDC staff portal — Feature 1 schema
-- Run this in the Supabase SQL editor (or via `supabase db push`).

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.staff_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  role text not null default 'staff' check (role in ('admin', 'staff')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.program_tracks (
  code text primary key,
  name text not null,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.families (
  id uuid primary key default gen_random_uuid(),
  guardian_name text not null,
  relationship text not null default 'Guardian',
  contact text,
  barangay text,
  household_size integer check (household_size between 1 and 30),
  income_bracket text,
  created_at timestamptz not null default now()
);

create table if not exists public.children (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  first_name text not null,
  last_name text not null,
  birthdate date not null,
  sex text not null check (sex in ('male', 'female')),
  program text not null,
  status text not null default 'active' check (
    status in ('active', 'graduated', 'withdrawn')
  ),
  enrolled_at date not null default current_date,
  school text,
  grade_level text,
  photo_path text,
  family_id uuid references public.families (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.child_health (
  child_id uuid primary key references public.children (id) on delete cascade,
  blood_type text,
  allergies text,
  notes text,
  updated_at timestamptz not null default now()
);

create table if not exists public.measurements (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children (id) on delete cascade,
  taken_at date not null default current_date,
  height_cm numeric(5, 1),
  weight_kg numeric(5, 1),
  recorded_by uuid references public.staff_profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.status_history (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children (id) on delete cascade,
  from_status text,
  to_status text not null,
  changed_by uuid references public.staff_profiles (id) on delete set null,
  changed_at timestamptz not null default now()
);

create index if not exists children_program_idx on public.children (program);
create index if not exists children_status_idx on public.children (status);
create index if not exists children_enrolled_at_idx on public.children (enrolled_at);
create index if not exists children_family_idx on public.children (family_id);
create index if not exists measurements_child_idx on public.measurements (child_id);
create index if not exists status_history_child_idx on public.status_history (child_id);

-- The program column stores a program_tracks.code. Older installs had a
-- hardcoded CHECK constraint instead, so drop it before adding the foreign key.
alter table public.children drop constraint if exists children_program_check;
alter table public.children drop constraint if exists children_program_fkey;
alter table public.children
  add constraint children_program_fkey
  foreign key (program) references public.program_tracks (code)
  on update cascade on delete restrict;

-- ---------------------------------------------------------------------------
-- Authorization helpers
-- ---------------------------------------------------------------------------

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.staff_profiles
    where id = auth.uid() and is_active = true
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.staff_profiles
    where id = auth.uid() and is_active = true and role = 'admin'
  );
$$;

grant execute on function public.is_staff() to authenticated;
grant execute on function public.is_admin() to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------

alter table public.staff_profiles enable row level security;
alter table public.program_tracks enable row level security;
alter table public.families enable row level security;
alter table public.children enable row level security;
alter table public.child_health enable row level security;
alter table public.measurements enable row level security;
alter table public.status_history enable row level security;

drop policy if exists "Staff can read their own profile" on public.staff_profiles;
create policy "Staff can read their own profile"
  on public.staff_profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "Admins manage staff profiles" on public.staff_profiles;
create policy "Admins manage staff profiles"
  on public.staff_profiles for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Self-service accounts from /login. A signed-in user may create their own
-- profile row exactly once. The row's role is chosen in the login form, so
-- this policy lets that user become an admin. Keep Supabase sign-ups disabled
-- (or remove the "Create account" tab) if you don't want that.
drop policy if exists "Users can create their own staff profile" on public.staff_profiles;
create policy "Users can create their own staff profile"
  on public.staff_profiles for insert to authenticated
  with check (id = auth.uid());

drop policy if exists "Staff can read program tracks" on public.program_tracks;
create policy "Staff can read program tracks"
  on public.program_tracks for select to authenticated
  using (public.is_staff());

drop policy if exists "Admins manage program tracks" on public.program_tracks;
create policy "Admins manage program tracks"
  on public.program_tracks for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Staff can read families" on public.families;
create policy "Staff can read families"
  on public.families for select to authenticated
  using (public.is_staff());
drop policy if exists "Staff can add families" on public.families;
create policy "Staff can add families"
  on public.families for insert to authenticated
  with check (public.is_staff());
drop policy if exists "Staff can update families" on public.families;
create policy "Staff can update families"
  on public.families for update to authenticated
  using (public.is_staff())
  with check (public.is_staff());
drop policy if exists "Admins can delete families" on public.families;
create policy "Admins can delete families"
  on public.families for delete to authenticated
  using (public.is_admin());

drop policy if exists "Staff can read children" on public.children;
create policy "Staff can read children"
  on public.children for select to authenticated
  using (public.is_staff());
drop policy if exists "Staff can add children" on public.children;
create policy "Staff can add children"
  on public.children for insert to authenticated
  with check (public.is_staff());
drop policy if exists "Staff can update children" on public.children;
create policy "Staff can update children"
  on public.children for update to authenticated
  using (public.is_staff())
  with check (public.is_staff());
drop policy if exists "Admins can delete children" on public.children;
create policy "Admins can delete children"
  on public.children for delete to authenticated
  using (public.is_admin());

drop policy if exists "Staff can read health records" on public.child_health;
create policy "Staff can read health records"
  on public.child_health for select to authenticated
  using (public.is_staff());
drop policy if exists "Staff can add health records" on public.child_health;
create policy "Staff can add health records"
  on public.child_health for insert to authenticated
  with check (public.is_staff());
drop policy if exists "Admins can update health records" on public.child_health;
create policy "Admins can update health records"
  on public.child_health for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());
drop policy if exists "Admins can delete health records" on public.child_health;
create policy "Admins can delete health records"
  on public.child_health for delete to authenticated
  using (public.is_admin());

drop policy if exists "Staff can read measurements" on public.measurements;
create policy "Staff can read measurements"
  on public.measurements for select to authenticated
  using (public.is_staff());
drop policy if exists "Staff can record measurements" on public.measurements;
create policy "Staff can record measurements"
  on public.measurements for insert to authenticated
  with check (public.is_staff());
drop policy if exists "Admins manage measurements" on public.measurements;
create policy "Admins manage measurements"
  on public.measurements for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());
drop policy if exists "Admins delete measurements" on public.measurements;
create policy "Admins delete measurements"
  on public.measurements for delete to authenticated
  using (public.is_admin());

drop policy if exists "Staff can read status history" on public.status_history;
create policy "Staff can read status history"
  on public.status_history for select to authenticated
  using (public.is_staff());
drop policy if exists "Staff can append status history" on public.status_history;
create policy "Staff can append status history"
  on public.status_history for insert to authenticated
  with check (public.is_staff());

-- ---------------------------------------------------------------------------
-- Storage: private child photos
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'child-photos',
  'child-photos',
  false,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

drop policy if exists "Staff can read child photos" on storage.objects;
create policy "Staff can read child photos"
  on storage.objects for select to authenticated
  using (bucket_id = 'child-photos' and public.is_staff());

drop policy if exists "Staff can upload child photos" on storage.objects;
create policy "Staff can upload child photos"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'child-photos' and public.is_staff());

drop policy if exists "Staff can replace child photos" on storage.objects;
create policy "Staff can replace child photos"
  on storage.objects for update to authenticated
  using (bucket_id = 'child-photos' and public.is_staff())
  with check (bucket_id = 'child-photos' and public.is_staff());

drop policy if exists "Admins can delete child photos" on storage.objects;
create policy "Admins can delete child photos"
  on storage.objects for delete to authenticated
  using (bucket_id = 'child-photos' and public.is_admin());
