-- FAZAD International Model School — Supabase schema
-- Run this file in the Supabase SQL Editor, then run supabase/seed.sql.
-- After creating your first user in Authentication > Users, promote them:
--   update public.profiles set role = 'admin' where email = 'your-admin@email.com';

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.site_content (
  id text primary key default 'main',
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.gallery_items (
  id text primary key default gen_random_uuid()::text,
  title text not null check (char_length(title) between 1 and 160),
  category text not null check (category in ('Academic Activities', 'School Events', 'Sports', 'Cultural Activities', 'Celebrations', 'Classroom Activities')),
  image_url text not null,
  description text not null default '',
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.posts (
  id text primary key default gen_random_uuid()::text,
  title text not null check (char_length(title) between 1 and 200),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  excerpt text not null default '',
  content text not null default '',
  category text not null check (category in ('Announcement', 'Event', 'Academic', 'News', 'Notice')),
  image_url text not null default '',
  event_date date,
  is_published boolean not null default true,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admissions (
  id text primary key default gen_random_uuid()::text,
  student_name text not null check (char_length(student_name) between 2 and 120),
  date_of_birth date not null,
  gender text not null check (gender in ('Male', 'Female')),
  class_applying text not null check (char_length(class_applying) between 1 and 80),
  parent_name text not null check (char_length(parent_name) between 2 and 120),
  phone text not null check (char_length(phone) between 7 and 24),
  email text not null check (position('@' in email) > 1),
  additional_info text not null default '' check (char_length(additional_info) <= 2000),
  pin_code text,
  status text not null default 'new' check (status in ('new', 'contacted', 'enrolled', 'closed')),
  created_at timestamptz not null default now()
);

alter table public.admissions add column if not exists pin_code text;

create table if not exists public.contact_messages (
  id text primary key default gen_random_uuid()::text,
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (position('@' in email) > 1),
  phone text not null default '' check (char_length(phone) <= 24),
  subject text not null check (char_length(subject) between 2 and 160),
  message text not null check (char_length(message) between 5 and 3000),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null default '',
  full_name text not null default '',
  role text not null default 'editor' check (role in ('admin', 'editor', 'teacher', 'student')),
  admission_number text not null default '',
  class_level text not null default '',
  created_at timestamptz not null default now()
);

alter table public.profiles add column if not exists admission_number text not null default '';
alter table public.profiles add column if not exists class_level text not null default '';
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('admin', 'editor', 'teacher', 'student'));

-- ---------------------------------------------------------------------------
-- Role helpers
-- ---------------------------------------------------------------------------

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'editor')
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
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.is_academic_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'editor', 'teacher')
  );
$$;

grant execute on function public.is_staff() to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_academic_staff() to anon, authenticated;

-- Create a profile automatically for every new Auth user. New users start as editors.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(coalesce(new.email, ''), '@', 1)),
    'editor'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep post timestamps fresh.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists posts_touch_updated_at on public.posts;
create trigger posts_touch_updated_at
  before update on public.posts
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.site_content enable row level security;
alter table public.gallery_items enable row level security;
alter table public.posts enable row level security;
alter table public.admissions enable row level security;
alter table public.contact_messages enable row level security;
alter table public.profiles enable row level security;

-- site_content: public read, staff write
drop policy if exists "site_content_public_read" on public.site_content;
create policy "site_content_public_read" on public.site_content
  for select to anon, authenticated using (true);

drop policy if exists "site_content_staff_insert" on public.site_content;
create policy "site_content_staff_insert" on public.site_content
  for insert to authenticated with check (public.is_staff());

drop policy if exists "site_content_staff_update" on public.site_content;
create policy "site_content_staff_update" on public.site_content
  for update to authenticated using (public.is_staff()) with check (public.is_staff());

-- gallery_items: published items are public, staff manage everything
drop policy if exists "gallery_public_read" on public.gallery_items;
create policy "gallery_public_read" on public.gallery_items
  for select to anon, authenticated using (is_published or public.is_staff());

drop policy if exists "gallery_staff_insert" on public.gallery_items;
create policy "gallery_staff_insert" on public.gallery_items
  for insert to authenticated with check (public.is_staff());

drop policy if exists "gallery_staff_update" on public.gallery_items;
create policy "gallery_staff_update" on public.gallery_items
  for update to authenticated using (public.is_staff()) with check (public.is_staff());

drop policy if exists "gallery_staff_delete" on public.gallery_items;
create policy "gallery_staff_delete" on public.gallery_items
  for delete to authenticated using (public.is_staff());

-- posts: published posts are public, staff manage everything
drop policy if exists "posts_public_read" on public.posts;
create policy "posts_public_read" on public.posts
  for select to anon, authenticated using (is_published or public.is_staff());

drop policy if exists "posts_staff_insert" on public.posts;
create policy "posts_staff_insert" on public.posts
  for insert to authenticated with check (public.is_staff());

drop policy if exists "posts_staff_update" on public.posts;
create policy "posts_staff_update" on public.posts
  for update to authenticated using (public.is_staff()) with check (public.is_staff());

drop policy if exists "posts_staff_delete" on public.posts;
create policy "posts_staff_delete" on public.posts
  for delete to authenticated using (public.is_staff());

-- admissions: anyone may submit a new enquiry; only admins may read or manage
drop policy if exists "admissions_public_insert" on public.admissions;
create policy "admissions_public_insert" on public.admissions
  for insert to anon, authenticated with check (status = 'new');

drop policy if exists "admissions_admin_read" on public.admissions;
create policy "admissions_admin_read" on public.admissions
  for select to authenticated using (public.is_admin());

drop policy if exists "admissions_admin_update" on public.admissions;
create policy "admissions_admin_update" on public.admissions
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admissions_admin_delete" on public.admissions;
create policy "admissions_admin_delete" on public.admissions
  for delete to authenticated using (public.is_admin());

-- contact_messages: anyone may send a message; only admins may read or manage
drop policy if exists "messages_public_insert" on public.contact_messages;
create policy "messages_public_insert" on public.contact_messages
  for insert to anon, authenticated with check (is_read = false);

drop policy if exists "messages_admin_read" on public.contact_messages;
create policy "messages_admin_read" on public.contact_messages
  for select to authenticated using (public.is_admin());

drop policy if exists "messages_admin_update" on public.contact_messages;
create policy "messages_admin_update" on public.contact_messages
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "messages_admin_delete" on public.contact_messages;
create policy "messages_admin_delete" on public.contact_messages
  for delete to authenticated using (public.is_admin());

-- profiles: users can read their own profile; admins can read and update all
drop policy if exists "profiles_read_own_or_admin" on public.profiles;
create policy "profiles_read_own_or_admin" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_directory_read" on public.profiles;
create policy "profiles_directory_read" on public.profiles
  for select to authenticated using (true);

drop policy if exists "profiles_admin_update" on public.profiles;
create policy "profiles_admin_update" on public.profiles
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Storage: public media bucket with staff-only uploads
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'school-media',
  'school-media',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "school_media_public_read" on storage.objects;
create policy "school_media_public_read" on storage.objects
  for select to anon, authenticated using (bucket_id = 'school-media');

drop policy if exists "school_media_staff_insert" on storage.objects;
create policy "school_media_staff_insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'school-media' and public.is_staff());

drop policy if exists "school_media_staff_update" on storage.objects;
create policy "school_media_staff_update" on storage.objects
  for update to authenticated using (bucket_id = 'school-media' and public.is_staff())
  with check (bucket_id = 'school-media' and public.is_staff());

drop policy if exists "school_media_staff_delete" on storage.objects;
create policy "school_media_staff_delete" on storage.objects
  for delete to authenticated using (bucket_id = 'school-media' and public.is_staff());

-- ---------------------------------------------------------------------------
-- School services: notices, e-learning, results, PINs, marketplace
-- ---------------------------------------------------------------------------

create table if not exists public.notices (
  id text primary key default gen_random_uuid()::text,
  title text not null,
  content text not null,
  target_audience text not null default 'all' check (target_audience in ('all', 'students', 'teachers', 'parents')),
  target_class text not null default '',
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  is_published boolean not null default true,
  published_at date not null default current_date,
  expires_at date,
  created_at timestamptz not null default now()
);

create table if not exists public.learning_resources (
  id text primary key default gen_random_uuid()::text,
  title text not null,
  description text not null default '',
  type text not null default 'document' check (type in ('document', 'video', 'link', 'worksheet')),
  url text not null,
  subject text not null,
  class_level text not null default 'All Classes',
  created_at timestamptz not null default now()
);

create table if not exists public.assignments (
  id text primary key default gen_random_uuid()::text,
  title text not null,
  instructions text not null,
  subject text not null,
  class_level text not null default 'All Classes',
  due_date date not null,
  created_at timestamptz not null default now()
);

create table if not exists public.results (
  id text primary key default gen_random_uuid()::text,
  admission_number text not null,
  student_name text not null,
  class_level text not null,
  subject text not null,
  session text not null,
  term text not null,
  ca1 numeric(5,2) not null default 0 check (ca1 >= 0 and ca1 <= 20),
  ca2 numeric(5,2) not null default 0 check (ca2 >= 0 and ca2 <= 20),
  exam numeric(5,2) not null default 0 check (exam >= 0 and exam <= 60),
  created_at timestamptz not null default now(),
  unique (admission_number, subject, session, term)
);

create table if not exists public.issued_pins (
  id text primary key default gen_random_uuid()::text,
  code text not null unique,
  type text not null check (type in ('admission', 'result')),
  status text not null default 'active' check (status in ('active', 'used', 'expired', 'revoked')),
  expires_at date not null,
  student_email text not null default '',
  order_id text,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.pin_orders (
  id text primary key default gen_random_uuid()::text,
  reference text not null unique,
  full_name text not null,
  email text not null,
  phone text not null,
  pin_type text not null check (pin_type in ('admission', 'result')),
  amount numeric(12,2) not null default 0,
  status text not null default 'pending' check (status in ('pending', 'paid', 'cancelled')),
  pin_code text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create table if not exists public.products (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  description text not null default '',
  category text not null default 'Books',
  price numeric(12,2) not null default 0 check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  image_url text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.store_orders (
  id text primary key default gen_random_uuid()::text,
  reference text not null unique,
  customer_name text not null,
  phone text not null,
  email text not null,
  items jsonb not null default '[]'::jsonb,
  total numeric(12,2) not null default 0,
  note text not null default '',
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'completed', 'cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists public.attendance (
  id text primary key default gen_random_uuid()::text,
  admission_number text not null,
  student_name text not null,
  class_level text not null,
  date date not null,
  status text not null check (status in ('present', 'absent', 'late')),
  marked_by text not null default '',
  created_at timestamptz not null default now(),
  unique (admission_number, date)
);

create table if not exists public.direct_messages (
  id text primary key default gen_random_uuid()::text,
  sender_id text not null,
  sender_name text not null,
  sender_role text not null check (sender_role in ('admin', 'editor', 'teacher', 'student')),
  recipient_id text not null,
  recipient_name text not null,
  subject text not null,
  body text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- RLS: notices / e-learning / products

alter table public.notices enable row level security;
alter table public.learning_resources enable row level security;
alter table public.assignments enable row level security;
alter table public.results enable row level security;
alter table public.issued_pins enable row level security;
alter table public.pin_orders enable row level security;
alter table public.products enable row level security;
alter table public.store_orders enable row level security;
alter table public.attendance enable row level security;
alter table public.direct_messages enable row level security;

drop policy if exists "notices_public_read" on public.notices;
create policy "notices_public_read" on public.notices for select to anon, authenticated using (is_published = true);
drop policy if exists "notices_staff_all" on public.notices;
create policy "notices_staff_all" on public.notices for all to authenticated using (public.is_staff()) with check (public.is_staff());

drop policy if exists "resources_public_read" on public.learning_resources;
create policy "resources_public_read" on public.learning_resources for select to anon, authenticated using (true);
drop policy if exists "resources_staff_all" on public.learning_resources;
create policy "resources_staff_all" on public.learning_resources for all to authenticated using (public.is_staff()) with check (public.is_staff());

drop policy if exists "assignments_public_read" on public.assignments;
create policy "assignments_public_read" on public.assignments for select to anon, authenticated using (true);
drop policy if exists "assignments_staff_all" on public.assignments;
create policy "assignments_staff_all" on public.assignments for all to authenticated using (public.is_staff()) with check (public.is_staff());

drop policy if exists "products_public_read" on public.products;
create policy "products_public_read" on public.products for select to anon, authenticated using (is_active = true);
drop policy if exists "products_staff_all" on public.products;
create policy "products_staff_all" on public.products for all to authenticated using (public.is_staff()) with check (public.is_staff());

drop policy if exists "assignments_teacher_all" on public.assignments;
create policy "assignments_teacher_all" on public.assignments for all to authenticated using (public.is_academic_staff()) with check (public.is_academic_staff());

-- RLS: results, PINs and store orders are admin-only (result checker uses the function below)

drop policy if exists "results_admin_all" on public.results;
create policy "results_admin_all" on public.results for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "results_teacher_read" on public.results;
create policy "results_teacher_read" on public.results for select to authenticated using (public.is_academic_staff());

drop policy if exists "results_student_read" on public.results;
create policy "results_student_read" on public.results for select to authenticated using (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'student'
      and upper(replace(p.admission_number, ' ', '')) = upper(replace(results.admission_number, ' ', ''))
  )
);

-- Attendance: academic staff manage records; a student reads their own records.
drop policy if exists "attendance_academic_all" on public.attendance;
create policy "attendance_academic_all" on public.attendance for all to authenticated using (public.is_academic_staff()) with check (public.is_academic_staff());

drop policy if exists "attendance_student_read" on public.attendance;
create policy "attendance_student_read" on public.attendance for select to authenticated using (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'student'
      and upper(replace(p.admission_number, ' ', '')) = upper(replace(attendance.admission_number, ' ', ''))
  )
);

-- Direct messages: each account reads messages it sent or received and marks its own inbox read.
drop policy if exists "direct_messages_read_own" on public.direct_messages;
create policy "direct_messages_read_own" on public.direct_messages for select to authenticated
  using (sender_id = auth.uid()::text or recipient_id = auth.uid()::text or public.is_admin());

drop policy if exists "direct_messages_send" on public.direct_messages;
create policy "direct_messages_send" on public.direct_messages for insert to authenticated
  with check (sender_id = auth.uid()::text);

drop policy if exists "direct_messages_update_own" on public.direct_messages;
create policy "direct_messages_update_own" on public.direct_messages for update to authenticated
  using (recipient_id = auth.uid()::text or sender_id = auth.uid()::text or public.is_admin())
  with check (recipient_id = auth.uid()::text or sender_id = auth.uid()::text or public.is_admin());

drop policy if exists "pins_admin_all" on public.issued_pins;
create policy "pins_admin_all" on public.issued_pins for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "pin_orders_public_insert" on public.pin_orders;
create policy "pin_orders_public_insert" on public.pin_orders for insert to anon, authenticated with check (status = 'pending' and pin_code is null and amount = 0);
drop policy if exists "pin_orders_admin_all" on public.pin_orders;
create policy "pin_orders_admin_all" on public.pin_orders for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "store_orders_public_insert" on public.store_orders;
create policy "store_orders_public_insert" on public.store_orders for insert to anon, authenticated with check (status = 'pending');
drop policy if exists "store_orders_admin_all" on public.store_orders;
create policy "store_orders_admin_all" on public.store_orders for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Result checker: validate the PIN, consume it once, and return the student's rows
-- plus all class rows for the same class, session and term.
create or replace function public.check_result_with_pin(
  p_pin text,
  p_admission_number text,
  p_session text,
  p_term text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pin public.issued_pins%rowtype;
  v_class text;
  v_student_name text;
  v_admission text;
  v_rows jsonb;
  v_class_rows jsonb;
begin
  select * into v_pin
  from public.issued_pins
  where upper(code) = upper(trim(p_pin)) and type = 'result'
  for update;

  if not found then
    raise exception 'This result PIN is not valid. Check the code and try again.';
  end if;
  if v_pin.status = 'used' then
    raise exception 'This result PIN has already been used.';
  end if;
  if v_pin.status <> 'active' then
    raise exception 'This result PIN is not active. Contact the school office.';
  end if;
  if v_pin.expires_at < current_date then
    raise exception 'This result PIN has expired. Contact the school office.';
  end if;

  select r.class_level, r.student_name, r.admission_number
    into v_class, v_student_name, v_admission
  from public.results r
  where upper(replace(r.admission_number, ' ', '')) = upper(replace(trim(p_admission_number), ' ', ''))
    and r.session = p_session
    and r.term = p_term
  limit 1;

  if v_class is null then
    raise exception 'No results were found for these details. Check the admission number, session and term.';
  end if;

  select jsonb_agg(to_jsonb(r) order by r.subject) into v_rows
  from public.results r
  where upper(replace(r.admission_number, ' ', '')) = upper(replace(trim(p_admission_number), ' ', ''))
    and r.session = p_session
    and r.term = p_term;

  select jsonb_agg(to_jsonb(r) order by r.subject) into v_class_rows
  from public.results r
  where r.class_level = v_class and r.session = p_session and r.term = p_term;

  update public.issued_pins
  set status = 'used', used_at = now()
  where id = v_pin.id;

  return jsonb_build_object(
    'student', jsonb_build_object(
      'admission_number', v_admission,
      'student_name', v_student_name,
      'class_level', v_class
    ),
    'session', p_session,
    'term', p_term,
    'rows', coalesce(v_rows, '[]'::jsonb),
    'class_rows', coalesce(v_class_rows, '[]'::jsonb)
  );
end;
$$;

grant execute on function public.check_result_with_pin(text, text, text, text) to anon, authenticated;

-- Validate a result PIN before the results form is unlocked. The same PIN is
-- validated again and consumed by check_result_with_pin when the result opens.
create or replace function public.validate_result_pin(p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pin public.issued_pins%rowtype;
begin
  select * into v_pin
  from public.issued_pins
  where upper(code) = upper(trim(p_pin)) and type = 'result';

  if not found then
    raise exception 'This result PIN is not valid. Check the code and try again.';
  end if;
  if v_pin.status = 'used' then
    raise exception 'This result PIN has already been used.';
  end if;
  if v_pin.status = 'revoked' then
    raise exception 'This result PIN has been revoked. Contact the school office.';
  end if;
  if v_pin.status <> 'active' or v_pin.expires_at < current_date then
    raise exception 'This result PIN has expired. Contact the school office.';
  end if;

  return jsonb_build_object('code', v_pin.code, 'expires_at', v_pin.expires_at);
end;
$$;

grant execute on function public.validate_result_pin(text) to anon, authenticated;

-- PIN-gated admission: validate an admission PIN before showing the form, then
-- consume the same PIN atomically when the application is submitted.
create or replace function public.validate_admission_pin(p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pin public.issued_pins%rowtype;
begin
  select * into v_pin
  from public.issued_pins
  where upper(code) = upper(trim(p_pin)) and type = 'admission';

  if not found then
    raise exception 'This admission PIN is not valid. Check the code and try again.';
  end if;
  if v_pin.status = 'used' then
    raise exception 'This admission PIN has already been used.';
  end if;
  if v_pin.status = 'revoked' then
    raise exception 'This admission PIN has been revoked. Contact the school office.';
  end if;
  if v_pin.status <> 'active' or v_pin.expires_at < current_date then
    raise exception 'This admission PIN has expired. Contact the school office.';
  end if;

  return jsonb_build_object('code', v_pin.code, 'expires_at', v_pin.expires_at);
end;
$$;

grant execute on function public.validate_admission_pin(text) to anon, authenticated;

create or replace function public.submit_admission_with_pin(p_pin text, p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pin public.issued_pins%rowtype;
  v_id text;
begin
  select * into v_pin
  from public.issued_pins
  where upper(code) = upper(trim(p_pin)) and type = 'admission'
  for update;

  if not found then
    raise exception 'This admission PIN is not valid. Check the code and try again.';
  end if;
  if v_pin.status = 'used' then
    raise exception 'This admission PIN has already been used.';
  end if;
  if v_pin.status = 'revoked' then
    raise exception 'This admission PIN has been revoked. Contact the school office.';
  end if;
  if v_pin.status <> 'active' or v_pin.expires_at < current_date then
    raise exception 'This admission PIN has expired. Contact the school office.';
  end if;

  insert into public.admissions (
    student_name, date_of_birth, gender, class_applying, parent_name, phone, email, additional_info, pin_code, status
  ) values (
    trim(p_payload ->> 'student_name'),
    (p_payload ->> 'date_of_birth')::date,
    p_payload ->> 'gender',
    p_payload ->> 'class_applying',
    trim(p_payload ->> 'parent_name'),
    trim(p_payload ->> 'phone'),
    lower(trim(p_payload ->> 'email')),
    coalesce(trim(p_payload ->> 'additional_info'), ''),
    v_pin.code,
    'new'
  ) returning id into v_id;

  update public.issued_pins
  set status = 'used', used_at = now()
  where id = v_pin.id;

  return jsonb_build_object('id', v_id);
end;
$$;

grant execute on function public.submit_admission_with_pin(text, jsonb) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Realtime publication & replica identity
-- ---------------------------------------------------------------------------

do $$
declare
  t text;
  realtime_tables text[] := array[
    'site_content',
    'gallery_items',
    'posts',
    'admissions',
    'contact_messages',
    'profiles',
    'notices',
    'learning_resources',
    'assignments',
    'results',
    'issued_pins',
    'pin_orders',
    'products',
    'store_orders',
    'attendance',
    'direct_messages'
  ];
begin
  foreach t in array realtime_tables loop
    execute format('alter table public.%I replica identity full', t);
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Server-side secrets (sealed: RLS enabled with zero client policies)
-- ---------------------------------------------------------------------------

create table if not exists public.admin_secrets (
  key text primary key,
  value_hash text not null,
  updated_at timestamptz not null default now()
);

alter table public.admin_secrets enable row level security;
revoke all on table public.admin_secrets from anon, authenticated;

-- Tighten issued_pins so new PINs can only be minted via password-verified RPCs.
drop policy if exists "pins_admin_all" on public.issued_pins;
drop policy if exists "pins_admin_select" on public.issued_pins;
drop policy if exists "pins_admin_update" on public.issued_pins;
drop policy if exists "pins_admin_delete" on public.issued_pins;

create policy "pins_admin_select" on public.issued_pins
  for select to authenticated using (public.is_admin());
create policy "pins_admin_update" on public.issued_pins
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "pins_admin_delete" on public.issued_pins
  for delete to authenticated using (public.is_admin());

-- Internal helper: verify the PIN generation password against bcrypt hash.
create or replace function public._assert_pin_password(p_password text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_hash text;
begin
  select value_hash into v_hash
  from public.admin_secrets
  where key = 'pin_generation_password';

  if v_hash is null then
    raise exception 'PIN generation password is not configured on the server.';
  end if;

  if coalesce(trim(p_password), '') = '' or crypt(p_password, v_hash) <> v_hash then
    raise exception 'Incorrect PIN generation password. Access denied.';
  end if;
end;
$$;

revoke all on function public._assert_pin_password(text) from public, anon, authenticated;

-- Internal helper: generate one unique readable PIN code.
create or replace function public._next_pin_code(p_type text)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_chars constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_prefix text := case when p_type = 'admission' then 'ADM' else 'RES' end;
  v_bytes bytea;
  v_part1 text;
  v_part2 text;
  v_code text;
  v_i integer;
  v_attempt integer;
begin
  for v_attempt in 1..25 loop
    v_bytes := gen_random_bytes(8);
    v_part1 := '';
    v_part2 := '';
    for v_i in 0..3 loop
      v_part1 := v_part1 || substr(v_chars, (get_byte(v_bytes, v_i) % length(v_chars)) + 1, 1);
      v_part2 := v_part2 || substr(v_chars, (get_byte(v_bytes, v_i + 4) % length(v_chars)) + 1, 1);
    end loop;
    v_code := 'FZAD-' || v_prefix || '-' || v_part1 || '-' || v_part2;
    if not exists (select 1 from public.issued_pins where upper(code) = v_code) then
      return v_code;
    end if;
  end loop;
  raise exception 'Could not generate a unique PIN code. Please try again.';
end;
$$;

revoke all on function public._next_pin_code(text) from public, anon, authenticated;

-- Admin RPC: generate 1-20 admission or result PINs (requires PIN password).
create or replace function public.admin_generate_pins(
  p_type text,
  p_quantity integer,
  p_expires_at date,
  p_student_email text default '',
  p_auth_password text default ''
)
returns setof public.issued_pins
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_qty integer;
  v_i integer;
  v_code text;
  v_row public.issued_pins%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required.';
  end if;

  perform public._assert_pin_password(p_auth_password);

  if p_type not in ('admission', 'result') then
    raise exception 'Invalid PIN type.';
  end if;

  v_qty := greatest(1, least(20, coalesce(p_quantity, 1)));
  if p_expires_at is null then
    raise exception 'Choose an expiry date.';
  end if;

  for v_i in 1..v_qty loop
    v_code := public._next_pin_code(p_type);
    insert into public.issued_pins (
      id, code, type, status, expires_at, student_email, order_id, used_at
    ) values (
      'pin_' || gen_random_uuid()::text,
      v_code,
      p_type,
      'active',
      p_expires_at,
      coalesce(trim(p_student_email), ''),
      null,
      null
    ) returning * into v_row;
    return next v_row;
  end loop;
end;
$$;

revoke all on function public.admin_generate_pins(text, integer, date, text, text) from public, anon;
grant execute on function public.admin_generate_pins(text, integer, date, text, text) to authenticated;

-- Admin RPC: confirm a pending PIN request and mint its PIN (requires PIN password).
create or replace function public.admin_confirm_pin_order(
  p_order_id text,
  p_auth_password text default ''
)
returns public.issued_pins
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_order public.pin_orders%rowtype;
  v_code text;
  v_pin public.issued_pins%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required.';
  end if;

  perform public._assert_pin_password(p_auth_password);

  select * into v_order
  from public.pin_orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'PIN order not found.';
  end if;
  if v_order.status = 'paid' and v_order.pin_code is not null then
    raise exception 'This order has already been confirmed.';
  end if;
  if v_order.status = 'cancelled' then
    raise exception 'This order has been cancelled.';
  end if;

  v_code := public._next_pin_code(v_order.pin_type);

  insert into public.issued_pins (
    id, code, type, status, expires_at, student_email, order_id, used_at
  ) values (
    'pin_' || gen_random_uuid()::text,
    v_code,
    v_order.pin_type,
    'active',
    make_date(extract(year from current_date)::integer + 1, 12, 31),
    coalesce(v_order.email, ''),
    v_order.id,
    null
  ) returning * into v_pin;

  update public.pin_orders
  set status = 'paid', pin_code = v_code, paid_at = now()
  where id = v_order.id;

  return v_pin;
end;
$$;

revoke all on function public.admin_confirm_pin_order(text, text) from public, anon;
grant execute on function public.admin_confirm_pin_order(text, text) to authenticated;

-- Admin RPC: create a confirmed Auth user + profile (student, teacher, editor, admin).
create or replace function public.admin_create_account(
  p_email text,
  p_password text,
  p_full_name text,
  p_role text,
  p_class_level text default '',
  p_admission_number text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, extensions
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_name text := trim(coalesce(p_full_name, ''));
  v_role text := lower(trim(coalesce(p_role, '')));
  v_class text := trim(coalesce(p_class_level, ''));
  v_adm text := upper(trim(coalesce(p_admission_number, '')));
  v_id uuid := gen_random_uuid();
  v_now timestamptz := now();
  v_profile public.profiles%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required.';
  end if;

  if v_email = '' or position('@' in v_email) <= 1 then
    raise exception 'Please enter a valid email address.';
  end if;
  if char_length(coalesce(p_password, '')) < 8 then
    raise exception 'Portal password must be at least 8 characters long.';
  end if;
  if char_length(v_name) < 2 then
    raise exception 'Please enter the full name.';
  end if;
  if v_role not in ('admin', 'editor', 'teacher', 'student') then
    raise exception 'Invalid account role.';
  end if;
  if exists (select 1 from auth.users where lower(email) = v_email) then
    raise exception 'An account with this email already exists.';
  end if;

  insert into auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    confirmation_token,
    recovery_token,
    email_change_token_new,
    email_change,
    phone_change,
    phone_change_token,
    email_change_token_current,
    reauthentication_token,
    email_change_confirm_status,
    raw_app_meta_data,
    raw_user_meta_data,
    is_sso_user,
    is_anonymous,
    created_at,
    updated_at
  ) values (
    '00000000-0000-0000-0000-000000000000',
    v_id,
    'authenticated',
    'authenticated',
    v_email,
    crypt(p_password, gen_salt('bf')),
    v_now,
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    0,
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('full_name', v_name, 'email_verified', true),
    false,
    false,
    v_now,
    v_now
  );

  insert into auth.identities (
    id,
    user_id,
    provider_id,
    identity_data,
    provider,
    last_sign_in_at,
    created_at,
    updated_at
  ) values (
    gen_random_uuid(),
    v_id,
    v_id::text,
    jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true, 'phone_verified', false),
    'email',
    v_now,
    v_now,
    v_now
  );

  insert into public.profiles (id, email, full_name, role, class_level, admission_number)
  values (v_id, v_email, v_name, v_role, v_class, v_adm)
  on conflict (id) do update
    set email = excluded.email,
        full_name = excluded.full_name,
        role = excluded.role,
        class_level = excluded.class_level,
        admission_number = excluded.admission_number
  returning * into v_profile;

  return to_jsonb(v_profile);
end;
$$;

revoke all on function public.admin_create_account(text, text, text, text, text, text) from public, anon;
grant execute on function public.admin_create_account(text, text, text, text, text, text) to authenticated;

-- Admin RPC: reset any account's portal password.
create or replace function public.admin_reset_account_password(
  p_user_id uuid,
  p_password text
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, extensions
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator access required.';
  end if;

  if char_length(coalesce(p_password, '')) < 8 then
    raise exception 'Portal password must be at least 8 characters long.';
  end if;

  update auth.users
  set encrypted_password = crypt(p_password, gen_salt('bf')),
      email_confirmed_at = coalesce(email_confirmed_at, now()),
      updated_at = now()
  where id = p_user_id;

  if not found then
    raise exception 'Account not found.';
  end if;

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.admin_reset_account_password(uuid, text) from public, anon;
grant execute on function public.admin_reset_account_password(uuid, text) to authenticated;

-- Admin RPC: delete a non-self account (cascades to identities & profiles).
create or replace function public.admin_delete_account(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator access required.';
  end if;

  if p_user_id = auth.uid() then
    raise exception 'You cannot delete your own administrator account.';
  end if;

  delete from auth.users where id = p_user_id;
  if not found then
    raise exception 'Account not found.';
  end if;

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.admin_delete_account(uuid) from public, anon;
grant execute on function public.admin_delete_account(uuid) to authenticated;

