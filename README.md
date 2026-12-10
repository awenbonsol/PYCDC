# PYCDC Staff Portal

A staff-only web app for **Pulong Yantok Child Development Center (PYCDC)** in Angat, Bulacan — a partner of Compassion Pilipinas (Program **PH0256**). It manages child profiles: viewing the roster, onboarding a child through a guided form, and reviewing each child's family, health, and program details.


---

## Tech stack

- **Next.js 16** (App Router) with **React 19** and **TypeScript**
- **Tailwind CSS v4**
- **Supabase** — Postgres, Auth, Storage, and Row Level Security
- **Zod** for form validation
- **npm** for scripts

## How to run

### 0. Prerequisites

- **Node.js 20.9 or newer** — check with `node -v`
- **npm** (bundled with Node)
- A free **Supabase** account

### 1. Clone and install

```bash
git clone https://github.com/awenbonsol/PYCDC.git
cd PYCDC
npm install
```

### 2. Create a Supabase project

1. Open <https://supabase.com/dashboard> and create a new project. The free tier is enough.
2. Wait for provisioning to finish.
3. Go to **Project Settings → API** (sometimes labeled **API Keys**) and copy:
   - **Project URL** (looks like `https://xxxx.supabase.co`)
   - **anon / public** API key

> Use the **anon public** key only. Never put the `service_role` key in this app.

### 3. Create the database schema

1. In the Supabase dashboard, open **SQL Editor → New query**.
2. Copy the **entire** contents of [`supabase/schema.sql`](supabase/schema.sql) and paste it into the editor. The same SQL is also shown below if you prefer to copy it here.
3. Click **Run**.

The script is idempotent (safe to re-run). It creates:

- the tables: `staff_profiles`, `program_tracks`, `families`, `children`, `child_health`, `measurements`, `status_history`
- the `is_staff()` / `is_admin()` helpers and all RLS policies
- the private `child-photos` storage bucket and its policies

It **inserts no rows** — the app starts empty.

<details>
<summary><strong>Show the full SQL to run</strong> (same as supabase/schema.sql)</summary>

```sql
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
```

</details>

### 4. Configure environment variables

Create a file named **`.env.local`** in the project root (the folder that contains `package.json`):

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
```

- `.env.local` is git-ignored. Do not commit it or share your keys.
- `.env.example` is included as a template.
- `NEXT_PUBLIC_*` values are read at **build/dev start**. Restart the server (and rebuild for production) after changing them.

### 5. Create your first admin account

Pick one option.

**Option A — from the app (easiest)**

1. Start the dev server (step 6).
2. Open <http://localhost:3000/login>.
3. Choose **Create account**, select **Admin**, and enter a full name, email, and password (8+ characters).

For this to work, new sign-ups must be enabled under **Authentication → Sign In / Providers → Allow new users to sign up**.

> While sign-ups are enabled, anyone who can reach `/login` can create an admin account. After creating your team's accounts, turn sign-ups off (or remove the **Create account** tab).

**Option B — from the Supabase dashboard**

1. Go to **Authentication → Users → Add user**.
2. Enter an email and password, and enable **Auto Confirm User**.
3. Sign in at `/login` with the **Admin** toggle. The app creates the matching `staff_profiles` row on the first sign-in.

**Option C — link an existing auth user manually**

Run this in the SQL Editor (replace the email):

```sql
insert into public.staff_profiles (id, full_name, role)
select id, 'PYCDC Admin', 'admin'
from auth.users
where email = 'you@example.org'
on conflict (id) do update
  set role = 'admin', is_active = true;
```

> The role toggle on `/login` is enforced: an admin account must choose **Admin**, and a staff account must choose **Staff**.

### 6. Run the app

```bash
npm run dev
```

Open <http://localhost:3000>. You should be redirected to `/login`.

On your first visit:

1. Sign in as **Admin**.
2. Open **Program tracks** in the sidebar and add at least one active track (use the names PYCDC actually uses). Onboarding stays paused until a track exists.
3. Open **Children → Onboard a child** and create the first profile.
4. The children list stays empty until you add someone.

### 7. Production build (optional)

```bash
npm run build
npm start
```

This serves the app as it would run in production. Because `NEXT_PUBLIC_*` values are inlined at build time, **rebuild after changing `.env.local`**.

## Common setup problems

| Problem | Fix |
|---|---|
| “Supabase is not configured” | `.env.local` is missing or has a typo. Restart `npm run dev` (or rebuild for production). |
| Table or column not found | `supabase/schema.sql` has not been run on this project. Run it again. |
| `new row violates row-level security policy` | The signed-in user has no active row in `staff_profiles`. Use Option B or C above, or check with the query below. |
| “New sign-ups are disabled” on Create account | Enable sign-ups in Supabase, or create the user from the dashboard (Option B). |
| Signup succeeds but sign-in fails | Email confirmation is on. Confirm the email, or disable **Confirm email** under **Authentication → Sign In / Providers → Email** for local development. |
| Program tracks list is empty | Sign in as Admin and add a track under **Program tracks**. |

Check which auth users are linked to a staff profile:

```sql
select u.email, p.full_name, p.role, p.is_active
from auth.users u
left join public.staff_profiles p on p.id = u.id
order by u.created_at desc;
```

## Roles

| Capability | Admin | Staff |
|---|---|---|
| View children, families, health records | ✅ | ✅ |
| Create/edit children and record families | ✅ | ✅ |
| Add health records during onboarding | ✅ | ✅ |
| Manage program tracks | ✅ | ❌ |
| Edit/delete health records | ✅ | ❌ |
| Delete children, families, photos | ✅ | ❌ |

Role checks are enforced by Supabase RLS, not just the UI.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run typecheck` | TypeScript check (no emit) |
