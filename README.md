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

- the tables: `staff_profiles`, `program_tracks`, `families`, `children`, `child_health`, `measurements`, `status_history`, `activity_categories`, `activity_schedules`, `activity_attendance`, `registration_invites`
- the `is_staff()` / `is_admin()` helpers, the invite-based `registration_invite_status()` / `complete_registration()` RPCs, and all RLS policies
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
  email text,
  role text not null default 'staff' check (role in ('admin', 'staff')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Older installs predate the email column; add it and backfill from auth.users.
alter table public.staff_profiles add column if not exists email text;
update public.staff_profiles p
set email = u.email
from auth.users u
where u.id = p.id and p.email is null;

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

-- Registration is invite-only. Staff profiles are created by the
-- complete_registration() RPC below after a valid admin-issued invite is
-- confirmed, or directly by an admin. Remove the old self-service policy so
-- signed-in users can no longer create their own profile (or choose a role).
drop policy if exists "Users can create their own staff profile" on public.staff_profiles;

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

-- ---------------------------------------------------------------------------
-- Feature 2: calendar (activity categories, schedules, attendance)
-- ---------------------------------------------------------------------------

create table if not exists public.activity_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  color text not null default 'brand' check (
    color in ('brand', 'emerald', 'blush', 'amber', 'violet', 'sky')
  ),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.activity_schedules (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category_id uuid not null references public.activity_categories (id) on delete restrict,
  description text,
  venue text,
  start_time time not null,
  end_time time not null,
  weekdays text[] not null,
  starts_on date not null,
  ends_on date,
  created_by uuid references public.staff_profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint activity_schedules_time_check check (end_time > start_time),
  constraint activity_schedules_dates_check check (ends_on is null or ends_on >= starts_on),
  constraint activity_schedules_weekdays_check check (
    cardinality(weekdays) between 1 and 7
    and weekdays <@ array['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']::text[]
  )
);

-- Activities cover the calendar. Drop the separate event tables if a previous
-- run of this script created them.
drop function if exists public.register_for_event(uuid, uuid);
drop table if exists public.event_registrations;
drop table if exists public.events;

create table if not exists public.activity_attendance (
  id uuid primary key default gen_random_uuid(),
  schedule_id uuid not null references public.activity_schedules (id) on delete cascade,
  occurs_on date not null,
  child_id uuid not null references public.children (id) on delete cascade,
  status text not null check (status in ('attended', 'absent')),
  recorded_by uuid references public.staff_profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (schedule_id, occurs_on, child_id)
);

create index if not exists activity_schedules_category_idx
  on public.activity_schedules (category_id);
create index if not exists activity_schedules_starts_on_idx
  on public.activity_schedules (starts_on);
create index if not exists activity_attendance_schedule_idx
  on public.activity_attendance (schedule_id, occurs_on);
create index if not exists activity_attendance_child_idx
  on public.activity_attendance (child_id);

create or replace function public.activity_attendance_matches_schedule()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_weekdays text[];
  v_starts date;
  v_ends date;
  v_dow text;
  v_child_status text;
begin
  select weekdays, starts_on, ends_on
    into v_weekdays, v_starts, v_ends
  from public.activity_schedules
  where id = new.schedule_id;

  if not found then
    raise exception 'Activity schedule not found';
  end if;

  if new.occurs_on < v_starts or (v_ends is not null and new.occurs_on > v_ends) then
    raise exception 'That date is outside this activity schedule';
  end if;

  v_dow := case extract(dow from new.occurs_on)
    when 0 then 'sun'
    when 1 then 'mon'
    when 2 then 'tue'
    when 3 then 'wed'
    when 4 then 'thu'
    when 5 then 'fri'
    else 'sat'
  end;

  if not (v_dow = any (v_weekdays)) then
    raise exception 'This activity does not run on that weekday';
  end if;

  if tg_op = 'INSERT' then
    select status into v_child_status
    from public.children
    where id = new.child_id;

    if v_child_status is distinct from 'active' then
      raise exception 'Only active children can be marked';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists activity_attendance_schedule_check on public.activity_attendance;
create trigger activity_attendance_schedule_check
  before insert or update on public.activity_attendance
  for each row execute function public.activity_attendance_matches_schedule();

alter table public.activity_categories enable row level security;
alter table public.activity_schedules enable row level security;
alter table public.activity_attendance enable row level security;

drop policy if exists "Staff can read activity categories" on public.activity_categories;
create policy "Staff can read activity categories"
  on public.activity_categories for select to authenticated
  using (public.is_staff());
drop policy if exists "Staff can add activity categories" on public.activity_categories;
create policy "Staff can add activity categories"
  on public.activity_categories for insert to authenticated
  with check (public.is_staff());
drop policy if exists "Staff can update activity categories" on public.activity_categories;
create policy "Staff can update activity categories"
  on public.activity_categories for update to authenticated
  using (public.is_staff())
  with check (public.is_staff());
drop policy if exists "Admins can delete activity categories" on public.activity_categories;
create policy "Admins can delete activity categories"
  on public.activity_categories for delete to authenticated
  using (public.is_admin());

drop policy if exists "Staff can read activity schedules" on public.activity_schedules;
create policy "Staff can read activity schedules"
  on public.activity_schedules for select to authenticated
  using (public.is_staff());
drop policy if exists "Staff can add activity schedules" on public.activity_schedules;
create policy "Staff can add activity schedules"
  on public.activity_schedules for insert to authenticated
  with check (public.is_staff());
drop policy if exists "Staff can update activity schedules" on public.activity_schedules;
create policy "Staff can update activity schedules"
  on public.activity_schedules for update to authenticated
  using (public.is_staff())
  with check (public.is_staff());
drop policy if exists "Admins can delete activity schedules" on public.activity_schedules;
create policy "Admins can delete activity schedules"
  on public.activity_schedules for delete to authenticated
  using (public.is_admin());

drop policy if exists "Staff can read activity attendance" on public.activity_attendance;
create policy "Staff can read activity attendance"
  on public.activity_attendance for select to authenticated
  using (public.is_staff());
drop policy if exists "Staff can add activity attendance" on public.activity_attendance;
create policy "Staff can add activity attendance"
  on public.activity_attendance for insert to authenticated
  with check (public.is_staff());
drop policy if exists "Staff can update activity attendance" on public.activity_attendance;
create policy "Staff can update activity attendance"
  on public.activity_attendance for update to authenticated
  using (public.is_staff())
  with check (public.is_staff());
drop policy if exists "Admins can delete activity attendance" on public.activity_attendance;
create policy "Admins can delete activity attendance"
  on public.activity_attendance for delete to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Feature 3: invite-only staff registration
-- ---------------------------------------------------------------------------

create table if not exists public.registration_invites (
  id uuid primary key default gen_random_uuid(),
  token text not null unique default encode(gen_random_bytes(24), 'hex'),
  role text not null default 'staff' check (role in ('admin', 'staff')),
  note text,
  created_by uuid references public.staff_profiles (id) on delete set null,
  expires_at timestamptz not null,
  used_at timestamptz,
  used_by uuid references auth.users (id) on delete set null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists registration_invites_expires_at_idx
  on public.registration_invites (expires_at);
create index if not exists registration_invites_created_at_idx
  on public.registration_invites (created_at desc);

alter table public.registration_invites enable row level security;

drop policy if exists "Admins manage registration invites" on public.registration_invites;
create policy "Admins manage registration invites"
  on public.registration_invites for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Public, token-scoped status check used by /register before showing the form.
-- It only reveals whether a single token is valid, never other invites.
create or replace function public.registration_invite_status(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_invite public.registration_invites%rowtype;
  v_reason text;
begin
  if p_token is null or btrim(p_token) = '' then
    return jsonb_build_object('valid', false, 'reason', 'not_found');
  end if;

  select * into v_invite
  from public.registration_invites
  where token = p_token;

  if not found then
    return jsonb_build_object('valid', false, 'reason', 'not_found');
  end if;

  if v_invite.revoked_at is not null then
    v_reason := 'revoked';
  elsif v_invite.used_at is not null then
    v_reason := 'used';
  elsif v_invite.expires_at <= now() then
    v_reason := 'expired';
  else
    v_reason := null;
  end if;

  return jsonb_build_object(
    'valid', v_reason is null,
    'reason', v_reason,
    'role', v_invite.role,
    'expires_at', v_invite.expires_at
  );
end;
$$;

revoke all on function public.registration_invite_status(text) from public;
grant execute on function public.registration_invite_status(text) to anon, authenticated;

-- Called after the invited staff member confirms their email OTP. The role and
-- expiry come from the invite row, never from client-supplied metadata. Locks
-- the invite row so two concurrent sign-ups cannot redeem the same link.
create or replace function public.complete_registration(
  p_token text,
  p_full_name text
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_invite public.registration_invites%rowtype;
  v_uid uuid := auth.uid();
  v_email text;
  v_name text := btrim(regexp_replace(coalesce(p_full_name, ''), '\s+', ' ', 'g'));
begin
  if v_uid is null then
    raise exception 'Confirm your email address before completing registration.';
  end if;

  if char_length(v_name) < 2 then
    raise exception 'Enter your full name.';
  end if;

  select * into v_invite
  from public.registration_invites
  where token = p_token
  for update;

  if not found then
    raise exception 'This registration link is invalid.';
  end if;

  if v_invite.revoked_at is not null then
    raise exception 'This registration link has been revoked.';
  end if;

  if v_invite.used_at is not null then
    raise exception 'This registration link has already been used.';
  end if;

  if v_invite.expires_at <= now() then
    raise exception 'This registration link has expired. Ask an admin for a new one.';
  end if;

  if exists (select 1 from public.staff_profiles where id = v_uid) then
    raise exception 'This account already has a staff profile.';
  end if;

  select email into v_email from auth.users where id = v_uid;

  insert into public.staff_profiles (id, full_name, email, role, is_active)
  values (v_uid, v_name, v_email, v_invite.role, true);

  update public.registration_invites
  set used_at = now(), used_by = v_uid
  where id = v_invite.id;

  return v_invite.role;
end;
$$;

revoke all on function public.complete_registration(text, text) from public, anon;
grant execute on function public.complete_registration(text, text) to authenticated;

-- New tables are created after the earlier grant, so grant again.
grant select, insert, update, delete on all tables in schema public to authenticated;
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

### 5. Configure auth email templates (email verification codes)

Registration confirmation and password resets use numeric codes sent by Supabase. The app accepts codes from **6 to 10 digits**, matching Supabase’s configurable **OTP Length** setting (for example, 8-digit codes work too). The ready-made templates are in:

- [`supabase/email-templates/confirm-signup.html`](supabase/email-templates/confirm-signup.html)
- [`supabase/email-templates/reset-password.html`](supabase/email-templates/reset-password.html)

In the Supabase dashboard:

1. Open **Authentication → Sign In / Providers → Email** and make sure **Confirm email** and **Allow new users to sign up** are both enabled.
2. Open **Authentication → Emails** (or **Email Templates**):
   - **Confirm sign up** — subject e.g. `Confirm your PYCDC account`; paste the contents of `confirm-signup.html`.
   - **Reset password** — subject e.g. `Reset your PYCDC password`; paste the contents of `reset-password.html`.
3. Keep `{{ .Token }}` in both templates. The app asks for that numeric code — do not replace it with `{{ .ConfirmationURL }}`.
4. Optional: set the email OTP expiry to 3600 seconds so codes last 1 hour, matching the template copy.
5. Check the Supabase **OTP Length** setting (6–10 digits). The app accepts any length in that range, so an 8-digit OTP works without changing the app.

> Keep **Allow new users to sign up** enabled so invited staff can create their auth user from `/register`. The public **Create account** UI is hidden, and `supabase/schema.sql` blocks profile creation unless the sign-up carries a valid admin-issued invite token — so an account created directly through the Supabase API still cannot sign in without an invite. If **Confirm email** is off, registration completes immediately without a code.

### 6. Create your first admin account

Registration inside the app is hidden and invite-only, so **at least one admin must already exist in Supabase before anyone can sign in**.

**Option A — recommended (dashboard user + SQL link)**

1. In the Supabase dashboard, go to **Authentication → Users → Add user**.
2. Enter an email and password, and enable **Auto Confirm User**.
3. Run this in the SQL Editor (replace the email and name):

```sql
insert into public.staff_profiles (id, full_name, email, role, is_active)
select id, 'PYCDC Admin', email, 'admin', true
from auth.users
where email = 'you@example.org'
on conflict (id) do update
  set full_name = excluded.full_name,
      email = excluded.email,
      role = 'admin',
      is_active = true;
```

**Option B — link an existing auth user**

Run the same SQL snippet above for an existing user in **Authentication → Users**.

> `/login` has no role toggle and no self-registration: the account's role always comes from its `staff_profiles` row. After the first admin exists, sign in and use **Staff access** in the sidebar to generate expirable registration links for staff.

How the invite flow works:

1. An admin opens **Staff access** and creates a one-time link (valid for 1 hour – 7 days) for **Staff** or **Admin**.
2. Send the link to the staff member (`/register?token=…`).
3. They enter their name, email, and password, then confirm the verification code sent to their email.
4. `complete_registration()` creates their `staff_profiles` row using the role and expiry stored on the invite, and marks the link used. They can now sign in.
5. Admins can revoke unused links at any time; expired, revoked, and already-used links are rejected.

### 7. Run the app

```bash
npm run dev
```

Open <http://localhost:3000>. You should be redirected to `/login`.

On your first visit:

1. Sign in with the first admin account created in step 6.
2. Open **Program tracks** in the sidebar and add at least one active track (use the names PYCDC actually uses). Onboarding stays paused until a track exists.
3. Open **Children → Onboard a child** and create the first profile.
4. To add team members, open **Staff access** and send them an expiring registration link.
5. The children list stays empty until you add someone.

### 8. Production build (optional)

```bash
npm run build
npm start
```

This serves the app as it would run in production. Because `NEXT_PUBLIC_*` values are inlined at build time, **rebuild after changing `.env.local`**.

## Common setup problems

| Problem | Fix |
|---|---|
| “Supabase is not configured” | `.env.local` is missing or has a typo. Restart `npm run dev` (or rebuild for production). |
| Table or column not found / `complete_registration` missing | `supabase/schema.sql` has not been run on this project. Run it again (it adds `registration_invites`, the RPCs, and removes the old self-service profile policy). |
| `new row violates row-level security policy` | The signed-in user has no active row in `staff_profiles`. Create/link the first admin using step 6, or check with the query below. |
| “Signups not allowed” when registering from an invite link | Enable **Allow new users to sign up** under **Authentication → Sign In / Providers → Email**. |
| Registration link says expired / used / revoked / invalid | Ask an admin to create a new link under **Staff access**. Each link is one-time and expires automatically. |
| No confirmation or reset code email arrives | Check the templates in step 5 are saved, **Confirm email** is on, and look in spam. Supabase also rate-limits repeated emails. |
| “That code is incorrect or expired” | Use the latest email and request a new code; codes expire (1 hour by default). Make sure the template uses `{{ .Token }}`, not `{{ .ConfirmationURL }}`, and the code has 6–10 digits. |
| Password reset email contains a link instead of a code | Paste `supabase/email-templates/reset-password.html` into the Supabase **Reset password** template. |
| Sign-in says the account isn't linked to a staff profile | The account has no active `staff_profiles` row. Use a valid registration link, or link the admin from Supabase as in step 6. |
| Program tracks list is empty | Sign in as Admin and add a track under **Program tracks**. |

Check which auth users are linked to a staff profile:

```sql
select u.email, p.full_name, p.email as profile_email, p.role, p.is_active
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
| Manage staff access & create/revoke registration links | ✅ | ❌ |
| Edit/delete health records | ✅ | ❌ |
| Delete children, families, photos | ✅ | ❌ |
| View the calendar and activities | ✅ | ✅ |
| Create and edit activities and categories | ✅ | ✅ |
| Record activity attendance | ✅ | ✅ |
| Delete activities, attendance, and categories | ✅ | ❌ |

Role checks are enforced by Supabase RLS, not just the UI. If the calendar page or Staff access page says a table is missing, re-run [`supabase/schema.sql`](supabase/schema.sql) — it is safe to run again and drops the old event tables and self-service registration policy.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run typecheck` | TypeScript check (no emit) |
