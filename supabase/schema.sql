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

-- ---------------------------------------------------------------------------
-- Online Registration Portal: admission documents, students & teachers tables
-- ---------------------------------------------------------------------------

alter table public.admissions add column if not exists passport_path text not null default '';
alter table public.admissions add column if not exists birth_cert_path text not null default '';
alter table public.admissions add column if not exists prev_report_path text not null default '';
alter table public.admissions add column if not exists transfer_cert_path text not null default '';
alter table public.admissions add column if not exists payment_proof_path text not null default '';
alter table public.admissions add column if not exists admission_number text not null default '';
alter table public.admissions add column if not exists approved_at timestamptz;

create table if not exists public.students (
  id text primary key default 'stu_' || gen_random_uuid()::text,
  admission_number text not null unique,
  full_name text not null check (char_length(full_name) between 2 and 120),
  date_of_birth date,
  gender text not null default '',
  class_level text not null default '',
  parent_name text not null default '',
  phone text not null default '',
  email text not null default '',
  passport_path text not null default '',
  birth_cert_path text not null default '',
  prev_report_path text not null default '',
  transfer_cert_path text not null default '',
  payment_proof_path text not null default '',
  admission_id text,
  profile_id uuid references auth.users (id) on delete set null,
  status text not null default 'active' check (status in ('active', 'graduated', 'withdrawn', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.teachers (
  id text primary key default 'tch_' || gen_random_uuid()::text,
  staff_id text not null unique,
  full_name text not null check (char_length(full_name) between 2 and 120),
  email text not null default '',
  phone text not null default '',
  subject text not null default '',
  class_level text not null default '',
  qualification text not null default '',
  profile_id uuid references auth.users (id) on delete set null,
  status text not null default 'active' check (status in ('active', 'on_leave', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists students_touch_updated_at on public.students;
create trigger students_touch_updated_at
  before update on public.students
  for each row execute function public.touch_updated_at();

drop trigger if exists teachers_touch_updated_at on public.teachers;
create trigger teachers_touch_updated_at
  before update on public.teachers
  for each row execute function public.touch_updated_at();

alter table public.students enable row level security;
alter table public.teachers enable row level security;

drop policy if exists "students_admin_all" on public.students;
create policy "students_admin_all" on public.students
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "students_academic_read" on public.students;
create policy "students_academic_read" on public.students
  for select to authenticated using (public.is_academic_staff());

drop policy if exists "students_self_read" on public.students;
create policy "students_self_read" on public.students
  for select to authenticated using (
    profile_id = auth.uid() or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'student'
        and upper(replace(p.admission_number, ' ', '')) = upper(replace(students.admission_number, ' ', ''))
    )
  );

drop policy if exists "teachers_admin_all" on public.teachers;
create policy "teachers_admin_all" on public.teachers
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "teachers_staff_read" on public.teachers;
create policy "teachers_staff_read" on public.teachers
  for select to authenticated using (public.is_academic_staff());

-- Enable Realtime for students & teachers tables.
do $$
declare
  t text;
begin
  foreach t in array array['students', 'teachers'] loop
    execute format('alter table public.%I replica identity full', t);
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- Private storage bucket for applicant documents (passports, birth certs, etc.).
-- Applicants can upload new files; ONLY admins may read or delete them (via signed URLs).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'admission-documents',
  'admission-documents',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "admission_docs_public_upload" on storage.objects;
create policy "admission_docs_public_upload" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'admission-documents' and name like 'applications/%');

drop policy if exists "admission_docs_admin_read" on storage.objects;
create policy "admission_docs_admin_read" on storage.objects
  for select to authenticated
  using (bucket_id = 'admission-documents' and public.is_admin());

drop policy if exists "admission_docs_admin_delete" on storage.objects;
create policy "admission_docs_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'admission-documents' and public.is_admin());

-- Sequential unique admission number generator: FAZAD/YYYY/0001
create or replace function public._next_admission_number()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_year text := extract(year from current_date)::text;
  v_prefix text := 'FAZAD/' || v_year || '/';
  v_seq integer;
  v_candidate text;
begin
  perform pg_advisory_xact_lock(hashtext('fazad_admission_seq_' || v_year));

  select coalesce(max(
    case
      when split_part(admission_number, '/', 3) ~ '^[0-9]+$'
      then split_part(admission_number, '/', 3)::integer
      else 0
    end
  ), 0) + 1
  into v_seq
  from (
    select admission_number from public.students where admission_number like v_prefix || '%'
    union all
    select admission_number from public.admissions where admission_number like v_prefix || '%'
    union all
    select admission_number from public.profiles where admission_number like v_prefix || '%'
  ) existing;

  loop
    v_candidate := v_prefix || lpad(v_seq::text, 4, '0');
    exit when not exists (select 1 from public.students where upper(admission_number) = upper(v_candidate))
          and not exists (select 1 from public.admissions where upper(admission_number) = upper(v_candidate));
    v_seq := v_seq + 1;
  end loop;

  return v_candidate;
end;
$$;

revoke all on function public._next_admission_number() from public, anon, authenticated;

-- Sequential unique staff ID generator: TCH/YYYY/001
create or replace function public._next_staff_id()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_year text := extract(year from current_date)::text;
  v_prefix text := 'TCH/' || v_year || '/';
  v_seq integer;
  v_candidate text;
begin
  perform pg_advisory_xact_lock(hashtext('fazad_teacher_seq_' || v_year));

  select coalesce(max(
    case
      when split_part(staff_id, '/', 3) ~ '^[0-9]+$'
      then split_part(staff_id, '/', 3)::integer
      else 0
    end
  ), 0) + 1
  into v_seq
  from public.teachers
  where staff_id like v_prefix || '%';

  loop
    v_candidate := v_prefix || lpad(v_seq::text, 3, '0');
    exit when not exists (select 1 from public.teachers where upper(staff_id) = upper(v_candidate));
    v_seq := v_seq + 1;
  end loop;

  return v_candidate;
end;
$$;

revoke all on function public._next_staff_id() from public, anon, authenticated;

-- Update submit_admission_with_pin to require passport photo & save optional documents.
create or replace function public.submit_admission_with_pin(p_pin text, p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pin public.issued_pins%rowtype;
  v_id text;
  v_passport text := coalesce(trim(p_payload ->> 'passport_path'), '');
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
  if v_passport = '' or v_passport not like 'applications/%' then
    raise exception 'A passport photograph is required to submit your registration.';
  end if;

  insert into public.admissions (
    student_name, date_of_birth, gender, class_applying, parent_name, phone, email, additional_info,
    passport_path, birth_cert_path, prev_report_path, transfer_cert_path, payment_proof_path,
    pin_code, status
  ) values (
    trim(p_payload ->> 'student_name'),
    (p_payload ->> 'date_of_birth')::date,
    p_payload ->> 'gender',
    p_payload ->> 'class_applying',
    trim(p_payload ->> 'parent_name'),
    trim(p_payload ->> 'phone'),
    lower(trim(p_payload ->> 'email')),
    coalesce(trim(p_payload ->> 'additional_info'), ''),
    v_passport,
    coalesce(trim(p_payload ->> 'birth_cert_path'), ''),
    coalesce(trim(p_payload ->> 'prev_report_path'), ''),
    coalesce(trim(p_payload ->> 'transfer_cert_path'), ''),
    coalesce(trim(p_payload ->> 'payment_proof_path'), ''),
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

-- Admin RPC: approve admission registration -> auto-generate admission number + add to students table.
create or replace function public.admin_approve_admission(
  p_admission_id text,
  p_class_level text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_adm public.admissions%rowtype;
  v_adm_no text;
  v_class text;
  v_student public.students%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required.';
  end if;

  select * into v_adm
  from public.admissions
  where id = p_admission_id
  for update;

  if not found then
    raise exception 'Admission application not found.';
  end if;

  -- Idempotent if already approved
  if v_adm.admission_number <> '' then
    select * into v_student
    from public.students
    where admission_number = v_adm.admission_number
    limit 1;
    if found then
      return jsonb_build_object('admission_number', v_adm.admission_number, 'student', to_jsonb(v_student), 'already_approved', true);
    end if;
    v_adm_no := v_adm.admission_number;
  else
    v_adm_no := public._next_admission_number();
  end if;

  v_class := coalesce(nullif(trim(coalesce(p_class_level, '')), ''), v_adm.class_applying);

  insert into public.students (
    admission_number, full_name, date_of_birth, gender, class_level,
    parent_name, phone, email,
    passport_path, birth_cert_path, prev_report_path, transfer_cert_path, payment_proof_path,
    admission_id, status
  ) values (
    v_adm_no,
    v_adm.student_name,
    v_adm.date_of_birth,
    v_adm.gender,
    v_class,
    v_adm.parent_name,
    v_adm.phone,
    v_adm.email,
    coalesce(v_adm.passport_path, ''),
    coalesce(v_adm.birth_cert_path, ''),
    coalesce(v_adm.prev_report_path, ''),
    coalesce(v_adm.transfer_cert_path, ''),
    coalesce(v_adm.payment_proof_path, ''),
    v_adm.id,
    'active'
  )
  on conflict (admission_number) do update
    set class_level = excluded.class_level,
        status = 'active'
  returning * into v_student;

  update public.admissions
  set status = 'enrolled',
      admission_number = v_adm_no,
      class_applying = v_class,
      approved_at = coalesce(approved_at, now())
  where id = v_adm.id;

  return jsonb_build_object(
    'admission_number', v_adm_no,
    'student', to_jsonb(v_student),
    'already_approved', false
  );
end;
$$;

revoke all on function public.admin_approve_admission(text, text) from public, anon;
grant execute on function public.admin_approve_admission(text, text) to authenticated;

-- Helper RPCs for creating students & teachers manually with auto IDs.
create or replace function public.admin_create_student(
  p_full_name text,
  p_class_level text,
  p_gender text default '',
  p_date_of_birth date default null,
  p_parent_name text default '',
  p_phone text default '',
  p_email text default '',
  p_admission_number text default ''
)
returns public.students
language plpgsql
security definer
set search_path = public
as $$
declare
  v_adm_no text := upper(trim(coalesce(p_admission_number, '')));
  v_student public.students%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required.';
  end if;
  if char_length(trim(coalesce(p_full_name, ''))) < 2 then
    raise exception 'Enter the student full name.';
  end if;
  if v_adm_no = '' then
    v_adm_no := public._next_admission_number();
  end if;

  insert into public.students (
    admission_number, full_name, class_level, gender, date_of_birth,
    parent_name, phone, email, status
  ) values (
    v_adm_no,
    trim(p_full_name),
    trim(coalesce(p_class_level, '')),
    trim(coalesce(p_gender, '')),
    p_date_of_birth,
    trim(coalesce(p_parent_name, '')),
    trim(coalesce(p_phone, '')),
    lower(trim(coalesce(p_email, ''))),
    'active'
  ) returning * into v_student;

  return v_student;
end;
$$;

revoke all on function public.admin_create_student(text, text, text, date, text, text, text, text) from public, anon;
grant execute on function public.admin_create_student(text, text, text, date, text, text, text, text) to authenticated;

create or replace function public.admin_create_teacher(
  p_full_name text,
  p_email text default '',
  p_phone text default '',
  p_subject text default '',
  p_class_level text default '',
  p_qualification text default '',
  p_staff_id text default ''
)
returns public.teachers
language plpgsql
security definer
set search_path = public
as $$
declare
  v_staff_id text := upper(trim(coalesce(p_staff_id, '')));
  v_teacher public.teachers%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required.';
  end if;
  if char_length(trim(coalesce(p_full_name, ''))) < 2 then
    raise exception 'Enter the teacher full name.';
  end if;
  if v_staff_id = '' then
    v_staff_id := public._next_staff_id();
  end if;

  insert into public.teachers (
    staff_id, full_name, email, phone, subject, class_level, qualification, status
  ) values (
    v_staff_id,
    trim(p_full_name),
    lower(trim(coalesce(p_email, ''))),
    trim(coalesce(p_phone, '')),
    trim(coalesce(p_subject, '')),
    trim(coalesce(p_class_level, '')),
    trim(coalesce(p_qualification, '')),
    'active'
  ) returning * into v_teacher;

  return v_teacher;
end;
$$;

revoke all on function public.admin_create_teacher(text, text, text, text, text, text, text) from public, anon;
grant execute on function public.admin_create_teacher(text, text, text, text, text, text, text) to authenticated;

-- Upgrade admin_create_account to also auto-link/insert into students or teachers tables.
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

  if v_role = 'student' and v_adm = '' then
    v_adm := public._next_admission_number();
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    confirmation_token, recovery_token, email_change_token_new, email_change,
    phone_change, phone_change_token, email_change_token_current, reauthentication_token,
    email_change_confirm_status, raw_app_meta_data, raw_user_meta_data,
    is_sso_user, is_anonymous, created_at, updated_at
  ) values (
    '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated',
    v_email, crypt(p_password, gen_salt('bf')), v_now,
    '', '', '', '', '', '', '', '', 0,
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('full_name', v_name, 'email_verified', true),
    false, false, v_now, v_now
  );

  insert into auth.identities (
    id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
  ) values (
    gen_random_uuid(), v_id, v_id::text,
    jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true, 'phone_verified', false),
    'email', v_now, v_now, v_now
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

  if v_role = 'student' then
    insert into public.students (admission_number, full_name, class_level, email, profile_id, status)
    values (v_adm, v_name, v_class, v_email, v_id, 'active')
    on conflict (admission_number) do update
      set profile_id = v_id,
          email = case when public.students.email = '' then excluded.email else public.students.email end;
  elsif v_role = 'teacher' then
    if exists (select 1 from public.teachers where lower(email) = v_email) then
      update public.teachers set profile_id = v_id, class_level = case when v_class <> '' then v_class else class_level end where lower(email) = v_email;
    else
      insert into public.teachers (staff_id, full_name, email, class_level, profile_id, status)
      values (public._next_staff_id(), v_name, v_email, v_class, v_id, 'active');
    end if;
  end if;

  return to_jsonb(v_profile);
end;
$$;

-- ==========================================================================
-- Fees & Payment Receipt Uploads (School Fee, Report Card Fee, Software Fee)
-- ==========================================================================

create table if not exists public.fee_items (
  id text primary key default ('fee_' || gen_random_uuid()::text),
  fee_type text not null check (fee_type in ('school_fee', 'report_card_fee', 'software_fee')),
  title text not null,
  description text not null default '',
  amount numeric(12, 2) not null default 0 check (amount >= 0),
  class_level text not null default '',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.fee_settings (
  id text primary key default 'main',
  bank_name text not null default '',
  account_name text not null default '',
  account_number text not null default '',
  payment_instructions text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.fee_payments (
  id text primary key default ('fpay_' || gen_random_uuid()::text),
  reference text unique not null,
  fee_type text not null check (fee_type in ('school_fee', 'report_card_fee', 'software_fee')),
  fee_title text not null,
  student_name text not null,
  admission_number text not null default '',
  class_level text not null,
  session text not null,
  term text not null,
  payer_name text not null,
  phone text not null,
  email text not null default '',
  amount_paid numeric(12, 2) not null check (amount_paid > 0),
  payment_method text not null default 'Bank Transfer',
  payment_date date not null default current_date,
  receipt_path text not null,
  note text not null default '',
  status text not null default 'pending' check (status in ('pending', 'verified', 'rejected')),
  admin_note text not null default '',
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists fee_items_touch_updated_at on public.fee_items;
create trigger fee_items_touch_updated_at
  before update on public.fee_items
  for each row execute function public.touch_updated_at();

drop trigger if exists fee_settings_touch_updated_at on public.fee_settings;
create trigger fee_settings_touch_updated_at
  before update on public.fee_settings
  for each row execute function public.touch_updated_at();

drop trigger if exists fee_payments_touch_updated_at on public.fee_payments;
create trigger fee_payments_touch_updated_at
  before update on public.fee_payments
  for each row execute function public.touch_updated_at();

-- Enable RLS
alter table public.fee_items enable row level security;
alter table public.fee_settings enable row level security;
alter table public.fee_payments enable row level security;

-- fee_items policies
drop policy if exists "fee_items_public_read" on public.fee_items;
create policy "fee_items_public_read"
  on public.fee_items for select
  to anon, authenticated
  using (is_active = true or public.is_admin());

drop policy if exists "fee_items_admin_write" on public.fee_items;
create policy "fee_items_admin_write"
  on public.fee_items for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- fee_settings policies
drop policy if exists "fee_settings_public_read" on public.fee_settings;
create policy "fee_settings_public_read"
  on public.fee_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "fee_settings_admin_write" on public.fee_settings;
create policy "fee_settings_admin_write"
  on public.fee_settings for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- fee_payments policies (private receipts: only admins can read/update/delete directly)
drop policy if exists "fee_payments_admin_all" on public.fee_payments;
create policy "fee_payments_admin_all"
  on public.fee_payments for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Grants
grant select on public.fee_items to anon, authenticated;
grant insert, update, delete on public.fee_items to authenticated;
grant select on public.fee_settings to anon, authenticated;
grant insert, update, delete on public.fee_settings to authenticated;
grant select, insert, update, delete on public.fee_payments to authenticated;

-- Seed the 3 default fee categories (amount 0 means admin will set the official fee)
insert into public.fee_items (id, fee_type, title, description, amount, class_level, is_active, sort_order)
values
  ('fee_school_default', 'school_fee', 'School Fee', 'Termly tuition and classroom learning fees. Upload your payment receipt for bursary verification.', 0, '', true, 1),
  ('fee_report_card_default', 'report_card_fee', 'Report Card Fee', 'Termly report card processing, printing, and result portal access fee.', 0, '', true, 2),
  ('fee_software_default', 'software_fee', 'Software Fee', 'School portal, digital learning platform, and student records software fee.', 0, '', true, 3)
on conflict (id) do nothing;

insert into public.fee_settings (id, bank_name, account_name, account_number, payment_instructions)
values ('main', '', '', '', '')
on conflict (id) do nothing;

-- Private storage bucket for payment receipt pictures / PDFs
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'payment-receipts',
  'payment-receipts',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update
  set public = false,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

drop policy if exists "payment_receipts_public_upload" on storage.objects;
create policy "payment_receipts_public_upload"
  on storage.objects for insert
  to anon, authenticated
  with check (
    bucket_id = 'payment-receipts'
    and name like 'receipts/%'
    and position('..' in name) = 0
  );

drop policy if exists "payment_receipts_admin_read" on storage.objects;
create policy "payment_receipts_admin_read"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'payment-receipts' and public.is_admin());

drop policy if exists "payment_receipts_admin_delete" on storage.objects;
create policy "payment_receipts_admin_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'payment-receipts' and public.is_admin());

-- Realtime support
alter table public.fee_items replica identity full;
alter table public.fee_settings replica identity full;
alter table public.fee_payments replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'fee_items'
  ) then
    alter publication supabase_realtime add table public.fee_items;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'fee_settings'
  ) then
    alter publication supabase_realtime add table public.fee_settings;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'fee_payments'
  ) then
    alter publication supabase_realtime add table public.fee_payments;
  end if;
end $$;

-- RPC: public submission of fee payment with required receipt picture path
create or replace function public.submit_fee_payment(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_fee_type text := lower(trim(coalesce(p_payload->>'fee_type', '')));
  v_fee_title text := trim(coalesce(p_payload->>'fee_title', ''));
  v_student_name text := trim(coalesce(p_payload->>'student_name', ''));
  v_admission_number text := upper(trim(coalesce(p_payload->>'admission_number', '')));
  v_class_level text := trim(coalesce(p_payload->>'class_level', ''));
  v_session text := trim(coalesce(p_payload->>'session', ''));
  v_term text := trim(coalesce(p_payload->>'term', ''));
  v_payer_name text := trim(coalesce(p_payload->>'payer_name', ''));
  v_phone text := trim(coalesce(p_payload->>'phone', ''));
  v_email text := lower(trim(coalesce(p_payload->>'email', '')));
  v_amount numeric(12, 2);
  v_method text := trim(coalesce(p_payload->>'payment_method', 'Bank Transfer'));
  v_date date := current_date;
  v_receipt_path text := trim(coalesce(p_payload->>'receipt_path', ''));
  v_note text := trim(coalesce(p_payload->>'note', ''));
  v_id text := 'fpay_' || gen_random_uuid()::text;
  v_ref text;
  v_chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_suffix text := '';
  v_i integer;
begin
  if v_fee_type not in ('school_fee', 'report_card_fee', 'software_fee') then
    raise exception 'Please select a valid fee type (School Fee, Report Card Fee or Software Fee).';
  end if;

  if v_fee_title = '' then
    v_fee_title := case v_fee_type
      when 'school_fee' then 'School Fee'
      when 'report_card_fee' then 'Report Card Fee'
      else 'Software Fee'
    end;
  end if;

  if length(v_student_name) < 2 then
    raise exception 'Enter the student’s full name.';
  end if;
  if v_class_level = '' then
    raise exception 'Select the student’s class level.';
  end if;
  if v_session = '' or v_term = '' then
    raise exception 'Select the academic session and term.';
  end if;
  if length(v_payer_name) < 2 then
    raise exception 'Enter the parent or payer’s name.';
  end if;
  if length(regexp_replace(v_phone, '[^0-9]', '', 'g')) < 7 then
    raise exception 'Enter a valid phone number.';
  end if;

  begin
    v_amount := (p_payload->>'amount_paid')::numeric(12, 2);
  exception when others then
    raise exception 'Enter a valid payment amount.';
  end;

  if v_amount is null or v_amount <= 0 then
    raise exception 'Payment amount must be greater than zero.';
  end if;

  if nullif(trim(coalesce(p_payload->>'payment_date', '')), '') is not null then
    begin
      v_date := (p_payload->>'payment_date')::date;
    exception when others then
      v_date := current_date;
    end;
  end if;

  if v_receipt_path = '' or v_receipt_path not like 'receipts/%' or position('..' in v_receipt_path) > 0 then
    raise exception 'Please upload a clear picture or PDF of your payment receipt.';
  end if;

  if v_method = '' then
    v_method := 'Bank Transfer';
  end if;

  for v_i in 1..6 loop
    v_suffix := v_suffix || substr(v_chars, 1 + (get_byte(extensions.gen_random_bytes(1), 0) % length(v_chars)), 1);
  end loop;
  v_ref := 'FZ-FEE-' || to_char(current_date, 'YYYY') || '-' || v_suffix;

  insert into public.fee_payments (
    id, reference, fee_type, fee_title, student_name, admission_number,
    class_level, session, term, payer_name, phone, email,
    amount_paid, payment_method, payment_date, receipt_path, note, status
  ) values (
    v_id, v_ref, v_fee_type, v_fee_title, v_student_name, v_admission_number,
    v_class_level, v_session, v_term, v_payer_name, v_phone, v_email,
    v_amount, v_method, v_date, v_receipt_path, v_note, 'pending'
  );

  return jsonb_build_object('id', v_id, 'reference', v_ref);
end;
$$;

grant execute on function public.submit_fee_payment(jsonb) to anon, authenticated;

-- RPC: safe parent payment status check (requires matching reference AND phone)
create or replace function public.lookup_fee_status(p_reference text, p_phone text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ref text := upper(trim(coalesce(p_reference, '')));
  v_phone_digits text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  v_row public.fee_payments%rowtype;
begin
  if v_ref = '' or length(v_phone_digits) < 7 then
    raise exception 'Enter both your payment reference and phone number.';
  end if;

  select * into v_row
  from public.fee_payments
  where upper(reference) = v_ref
    and right(regexp_replace(phone, '[^0-9]', '', 'g'), 10) = right(v_phone_digits, 10)
  limit 1;

  if not found then
    raise exception 'No payment record matched that reference and phone number.';
  end if;

  return jsonb_build_object(
    'reference', v_row.reference,
    'fee_type', v_row.fee_type,
    'fee_title', v_row.fee_title,
    'student_name', v_row.student_name,
    'class_level', v_row.class_level,
    'session', v_row.session,
    'term', v_row.term,
    'amount_paid', v_row.amount_paid,
    'payment_date', v_row.payment_date,
    'status', v_row.status,
    'admin_note', v_row.admin_note,
    'verified_at', v_row.verified_at,
    'created_at', v_row.created_at
  );
end;
$$;

grant execute on function public.lookup_fee_status(text, text) to anon, authenticated;



-- ============================================================================
-- FAZAD INTERNATIONAL MODEL SCHOOL — Enhancements Migration
-- 1. Sportswear Fee ('sportswear_fee') in fee_items, fee_payments & submit_fee_payment
-- 2. New admission number format: FIMS/<CLASS>/<YEAR>/<NNNN>
-- 3. Student passport access for BOTH Report Cards and ID Cards (private docs stay private)
-- 4. Complaints table + submit_complaint RPC (for WhatsApp + admin tracking)
-- 5. Online Timed Exam (5 core subjects) + server-side grading + seeded Nigerian MCQs
-- 6. Live site_content capitalization & motto update ('...your pride is our comfort.')
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Sportswear Fee ('sportswear_fee')
-- ----------------------------------------------------------------------------

do $$
declare
  r record;
begin
  for r in
    select conname
    from pg_constraint
    where conrelid = 'public.fee_items'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) like '%fee_type%'
  loop
    execute format('alter table public.fee_items drop constraint %I', r.conname);
  end loop;

  for r in
    select conname
    from pg_constraint
    where conrelid = 'public.fee_payments'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) like '%fee_type%'
  loop
    execute format('alter table public.fee_payments drop constraint %I', r.conname);
  end loop;
end $$;

alter table public.fee_items
  add constraint fee_items_fee_type_check
  check (fee_type in ('school_fee', 'report_card_fee', 'software_fee', 'sportswear_fee'));

alter table public.fee_payments
  add constraint fee_payments_fee_type_check
  check (fee_type in ('school_fee', 'report_card_fee', 'software_fee', 'sportswear_fee'));

insert into public.fee_items (id, fee_type, title, description, amount, class_level, is_active, sort_order)
values (
  'fee_sportswear_default',
  'sportswear_fee',
  'Sportswear Fee',
  'School sportswear kit, house jersey, and PE uniform fee. Upload your payment receipt for verification.',
  0,
  '',
  true,
  4
)
on conflict (id) do nothing;

create or replace function public.submit_fee_payment(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_fee_type text := lower(trim(coalesce(p_payload->>'fee_type', '')));
  v_fee_title text := trim(coalesce(p_payload->>'fee_title', ''));
  v_student_name text := trim(coalesce(p_payload->>'student_name', ''));
  v_admission_number text := upper(trim(coalesce(p_payload->>'admission_number', '')));
  v_class_level text := trim(coalesce(p_payload->>'class_level', ''));
  v_session text := trim(coalesce(p_payload->>'session', ''));
  v_term text := trim(coalesce(p_payload->>'term', ''));
  v_payer_name text := trim(coalesce(p_payload->>'payer_name', ''));
  v_phone text := trim(coalesce(p_payload->>'phone', ''));
  v_email text := lower(trim(coalesce(p_payload->>'email', '')));
  v_amount numeric(12, 2);
  v_method text := trim(coalesce(p_payload->>'payment_method', 'Bank Transfer'));
  v_date date := current_date;
  v_receipt_path text := trim(coalesce(p_payload->>'receipt_path', ''));
  v_note text := trim(coalesce(p_payload->>'note', ''));
  v_id text := 'fpay_' || gen_random_uuid()::text;
  v_ref text;
  v_chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_suffix text := '';
  v_i integer;
begin
  if v_fee_type not in ('school_fee', 'report_card_fee', 'software_fee', 'sportswear_fee') then
    raise exception 'Please select a valid fee type (School Fee, Report Card Fee, Software Fee or Sportswear Fee).';
  end if;

  if v_fee_title = '' then
    v_fee_title := case v_fee_type
      when 'school_fee' then 'School Fee'
      when 'report_card_fee' then 'Report Card Fee'
      when 'software_fee' then 'Software Fee'
      else 'Sportswear Fee'
    end;
  end if;

  if length(v_student_name) < 2 then
    raise exception 'Enter the student''s full name.';
  end if;
  if v_class_level = '' then
    raise exception 'Select the student''s class level.';
  end if;
  if v_session = '' or v_term = '' then
    raise exception 'Select the academic session and term.';
  end if;
  if length(v_payer_name) < 2 then
    raise exception 'Enter the parent or payer''s name.';
  end if;
  if length(regexp_replace(v_phone, '[^0-9]', '', 'g')) < 7 then
    raise exception 'Enter a valid phone number.';
  end if;

  begin
    v_amount := (p_payload->>'amount_paid')::numeric(12, 2);
  exception when others then
    raise exception 'Enter a valid payment amount.';
  end;

  if v_amount is null or v_amount <= 0 then
    raise exception 'Payment amount must be greater than zero.';
  end if;

  if nullif(trim(coalesce(p_payload->>'payment_date', '')), '') is not null then
    begin
      v_date := (p_payload->>'payment_date')::date;
    exception when others then
      v_date := current_date;
    end;
  end if;

  if v_receipt_path = '' or v_receipt_path not like 'receipts/%' or position('..' in v_receipt_path) > 0 then
    raise exception 'Please upload a clear picture or PDF of your payment receipt.';
  end if;

  if v_method = '' then
    v_method := 'Bank Transfer';
  end if;

  for v_i in 1..6 loop
    v_suffix := v_suffix || substr(v_chars, 1 + (get_byte(extensions.gen_random_bytes(1), 0) % length(v_chars)), 1);
  end loop;
  v_ref := 'FZ-FEE-' || to_char(current_date, 'YYYY') || '-' || v_suffix;

  insert into public.fee_payments (
    id, reference, fee_type, fee_title, student_name, admission_number,
    class_level, session, term, payer_name, phone, email,
    amount_paid, payment_method, payment_date, receipt_path, note, status
  ) values (
    v_id, v_ref, v_fee_type, v_fee_title, v_student_name, v_admission_number,
    v_class_level, v_session, v_term, v_payer_name, v_phone, v_email,
    v_amount, v_method, v_date, v_receipt_path, v_note, 'pending'
  );

  return jsonb_build_object('id', v_id, 'reference', v_ref);
end;
$$;

grant execute on function public.submit_fee_payment(jsonb) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 2. New admission number format: FIMS/<CLASS>/<YEAR>/<NNNN>
-- ----------------------------------------------------------------------------

drop function if exists public._next_admission_number();

create or replace function public._next_admission_number(p_class_level text default '')
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_year text := extract(year from current_date)::text;
  v_raw_class text := upper(trim(coalesce(p_class_level, '')));
  v_class_code text;
  v_seq integer;
  v_candidate text;
begin
  -- Compact readable class code (e.g., JSS 1A -> JSS1A, Primary 3 -> PRY3, Nursery 1 -> NUR1)
  if v_raw_class = '' then
    v_class_code := 'GEN';
  elsif v_raw_class like 'PRE%NUR%' or v_raw_class like 'CRECHE%' then
    v_class_code := 'PRENUR';
  elsif v_raw_class like 'NURSERY%' then
    v_class_code := 'NUR' || coalesce(nullif(regexp_replace(v_raw_class, '[^0-9A-Z]+', '', 'g'), ''), '');
    v_class_code := replace(v_class_code, 'NURSERY', '');
    if v_class_code = 'NUR' then v_class_code := 'NUR1'; end if;
  elsif v_raw_class like 'PRIMARY%' then
    v_class_code := 'PRY' || regexp_replace(substring(v_raw_class from 8), '[^0-9A-Z]+', '', 'g');
  else
    v_class_code := regexp_replace(v_raw_class, '[^0-9A-Z]+', '', 'g');
  end if;

  v_class_code := left(coalesce(nullif(v_class_code, ''), 'GEN'), 10);

  perform pg_advisory_xact_lock(hashtext('fims_admission_seq_' || v_year));

  select coalesce(max(
    case
      when split_part(admission_number, '/', 4) ~ '^[0-9]+$'
      then split_part(admission_number, '/', 4)::integer
      else 0
    end
  ), 0) + 1
  into v_seq
  from (
    select admission_number from public.students where admission_number like 'FIMS/%/' || v_year || '/%'
    union all
    select admission_number from public.admissions where admission_number like 'FIMS/%/' || v_year || '/%'
    union all
    select admission_number from public.profiles where admission_number like 'FIMS/%/' || v_year || '/%'
    union all
    select admission_number from public.results where admission_number like 'FIMS/%/' || v_year || '/%'
  ) existing;

  loop
    v_candidate := 'FIMS/' || v_class_code || '/' || v_year || '/' || lpad(v_seq::text, 4, '0');
    exit when not exists (select 1 from public.students where upper(admission_number) = upper(v_candidate))
          and not exists (select 1 from public.admissions where upper(admission_number) = upper(v_candidate))
          and not exists (select 1 from public.profiles where upper(admission_number) = upper(v_candidate));
    v_seq := v_seq + 1;
  end loop;

  return v_candidate;
end;
$$;

revoke all on function public._next_admission_number(text) from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. Student passports (Report Cards & ID Cards) — keep admission-documents private
-- ----------------------------------------------------------------------------

alter table public.admissions add column if not exists passport_url text not null default '';
alter table public.students add column if not exists passport_url text not null default '';

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'student-passports',
  'student-passports',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = true,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

-- Allow passport uploads into passports/% with random UUID names.
-- Deliberately NO public SELECT/list policy so nobody can browse or enumerate passports.
drop policy if exists "student_passports_public_upload" on storage.objects;
create policy "student_passports_public_upload"
  on storage.objects for insert
  to anon, authenticated
  with check (
    bucket_id = 'student-passports'
    and name like 'passports/%'
    and position('..' in name) = 0
  );

drop policy if exists "student_passports_admin_update" on storage.objects;
create policy "student_passports_admin_update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'student-passports' and public.is_admin());

drop policy if exists "student_passports_admin_delete" on storage.objects;
create policy "student_passports_admin_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'student-passports' and public.is_admin());

-- Update submit_admission_with_pin to store passport_url (if supplied)
create or replace function public.submit_admission_with_pin(p_pin text, p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pin public.issued_pins%rowtype;
  v_id text;
  v_passport text := coalesce(trim(p_payload ->> 'passport_path'), '');
  v_passport_url text := coalesce(trim(p_payload ->> 'passport_url'), '');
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
  if v_passport = '' or (v_passport not like 'applications/%' and v_passport not like 'passports/%') or position('..' in v_passport) > 0 then
    raise exception 'A passport photograph is required to submit your registration.';
  end if;
  if v_passport_url <> '' and v_passport_url not like 'https://%' then
    v_passport_url := '';
  end if;

  insert into public.admissions (
    student_name, date_of_birth, gender, class_applying, parent_name, phone, email, additional_info,
    passport_path, passport_url, birth_cert_path, prev_report_path, transfer_cert_path, payment_proof_path,
    pin_code, status
  ) values (
    trim(p_payload ->> 'student_name'),
    (p_payload ->> 'date_of_birth')::date,
    p_payload ->> 'gender',
    p_payload ->> 'class_applying',
    trim(p_payload ->> 'parent_name'),
    trim(p_payload ->> 'phone'),
    lower(trim(p_payload ->> 'email')),
    coalesce(trim(p_payload ->> 'additional_info'), ''),
    v_passport,
    v_passport_url,
    coalesce(trim(p_payload ->> 'birth_cert_path'), ''),
    coalesce(trim(p_payload ->> 'prev_report_path'), ''),
    coalesce(trim(p_payload ->> 'transfer_cert_path'), ''),
    coalesce(trim(p_payload ->> 'payment_proof_path'), ''),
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

-- Update admin_approve_admission to use FIMS/<CLASS>/<YEAR>/<NNNN> and copy passport_url
create or replace function public.admin_approve_admission(
  p_admission_id text,
  p_class_level text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_adm public.admissions%rowtype;
  v_adm_no text;
  v_class text;
  v_student public.students%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required.';
  end if;

  select * into v_adm
  from public.admissions
  where id = p_admission_id
  for update;

  if not found then
    raise exception 'Admission application not found.';
  end if;

  v_class := coalesce(nullif(trim(coalesce(p_class_level, '')), ''), v_adm.class_applying);

  if v_adm.admission_number <> '' then
    select * into v_student
    from public.students
    where admission_number = v_adm.admission_number
    limit 1;
    if found then
      return jsonb_build_object('admission_number', v_adm.admission_number, 'student', to_jsonb(v_student), 'already_approved', true);
    end if;
    v_adm_no := v_adm.admission_number;
  else
    v_adm_no := public._next_admission_number(v_class);
  end if;

  insert into public.students (
    admission_number, full_name, date_of_birth, gender, class_level,
    parent_name, phone, email,
    passport_path, passport_url, birth_cert_path, prev_report_path, transfer_cert_path, payment_proof_path,
    admission_id, status
  ) values (
    v_adm_no,
    v_adm.student_name,
    v_adm.date_of_birth,
    v_adm.gender,
    v_class,
    v_adm.parent_name,
    v_adm.phone,
    v_adm.email,
    coalesce(v_adm.passport_path, ''),
    coalesce(v_adm.passport_url, ''),
    coalesce(v_adm.birth_cert_path, ''),
    coalesce(v_adm.prev_report_path, ''),
    coalesce(v_adm.transfer_cert_path, ''),
    coalesce(v_adm.payment_proof_path, ''),
    v_adm.id,
    'active'
  )
  on conflict (admission_number) do update
    set class_level = excluded.class_level,
        passport_url = coalesce(nullif(excluded.passport_url, ''), public.students.passport_url),
        status = 'active'
  returning * into v_student;

  update public.admissions
  set status = 'enrolled',
      admission_number = v_adm_no,
      class_applying = v_class,
      approved_at = coalesce(approved_at, now())
  where id = v_adm.id;

  return jsonb_build_object(
    'admission_number', v_adm_no,
    'student', to_jsonb(v_student),
    'already_approved', false
  );
end;
$$;

revoke all on function public.admin_approve_admission(text, text) from public, anon;
grant execute on function public.admin_approve_admission(text, text) to authenticated;

-- Update admin_create_student to pass p_class_level to _next_admission_number
create or replace function public.admin_create_student(
  p_full_name text,
  p_class_level text,
  p_gender text default '',
  p_date_of_birth date default null,
  p_parent_name text default '',
  p_phone text default '',
  p_email text default '',
  p_admission_number text default ''
)
returns public.students
language plpgsql
security definer
set search_path = public
as $$
declare
  v_adm_no text := upper(trim(coalesce(p_admission_number, '')));
  v_student public.students%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required.';
  end if;
  if char_length(trim(coalesce(p_full_name, ''))) < 2 then
    raise exception 'Enter the student full name.';
  end if;
  if v_adm_no = '' then
    v_adm_no := public._next_admission_number(p_class_level);
  end if;

  insert into public.students (
    admission_number, full_name, class_level, gender, date_of_birth,
    parent_name, phone, email, status
  ) values (
    v_adm_no,
    trim(p_full_name),
    trim(coalesce(p_class_level, '')),
    trim(coalesce(p_gender, '')),
    p_date_of_birth,
    trim(coalesce(p_parent_name, '')),
    trim(coalesce(p_phone, '')),
    lower(trim(coalesce(p_email, ''))),
    'active'
  ) returning * into v_student;

  return v_student;
end;
$$;

revoke all on function public.admin_create_student(text, text, text, date, text, text, text, text) from public, anon;
grant execute on function public.admin_create_student(text, text, text, date, text, text, text, text) to authenticated;

-- Update check_result_with_pin to return passport_url and passport_path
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
  v_passport_url text := '';
  v_passport_path text := '';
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

  select coalesce(s.passport_url, ''), coalesce(s.passport_path, '')
    into v_passport_url, v_passport_path
  from public.students s
  where upper(replace(s.admission_number, ' ', '')) = upper(replace(v_admission, ' ', ''))
  limit 1;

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
      'class_level', v_class,
      'passport_url', coalesce(v_passport_url, ''),
      'passport_path', coalesce(v_passport_path, '')
    ),
    'session', p_session,
    'term', p_term,
    'rows', coalesce(v_rows, '[]'::jsonb),
    'class_rows', coalesce(v_class_rows, '[]'::jsonb)
  );
end;
$$;

grant execute on function public.check_result_with_pin(text, text, text, text) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4. Complaints log (WhatsApp auto-send + admin audit trail)
-- ----------------------------------------------------------------------------

create table if not exists public.complaints (
  id text primary key default ('cmp_' || gen_random_uuid()::text),
  complainant_name text not null,
  phone text not null,
  email text not null default '',
  category text not null default 'General',
  student_name text not null default '',
  class_level text not null default '',
  message text not null,
  status text not null default 'new' check (status in ('new', 'reviewing', 'resolved')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists complaints_touch_updated_at on public.complaints;
create trigger complaints_touch_updated_at
  before update on public.complaints
  for each row execute function public.touch_updated_at();

alter table public.complaints enable row level security;

drop policy if exists "complaints_admin_all" on public.complaints;
create policy "complaints_admin_all"
  on public.complaints for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select, update, delete on public.complaints to authenticated;

create or replace function public.submit_complaint(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text := trim(coalesce(p_payload->>'complainant_name', ''));
  v_phone text := trim(coalesce(p_payload->>'phone', ''));
  v_email text := lower(trim(coalesce(p_payload->>'email', '')));
  v_category text := trim(coalesce(p_payload->>'category', 'General'));
  v_student text := trim(coalesce(p_payload->>'student_name', ''));
  v_class text := trim(coalesce(p_payload->>'class_level', ''));
  v_message text := trim(coalesce(p_payload->>'message', ''));
  v_id text;
begin
  if char_length(v_name) < 2 then
    raise exception 'Enter your full name.';
  end if;
  if char_length(regexp_replace(v_phone, '[^0-9]', '', 'g')) < 7 then
    raise exception 'Enter a valid phone number.';
  end if;
  if char_length(v_message) < 5 then
    raise exception 'Please write a brief description of your complaint.';
  end if;

  insert into public.complaints (
    complainant_name, phone, email, category, student_name, class_level, message, status
  ) values (
    v_name, v_phone, v_email, coalesce(nullif(v_category, ''), 'General'),
    v_student, v_class, v_message, 'new'
  ) returning id into v_id;

  return jsonb_build_object('id', v_id);
end;
$$;

grant execute on function public.submit_complaint(jsonb) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 5. Online Timed Exam (5 Core Subjects + server-side grading + report card)
-- ----------------------------------------------------------------------------

create table if not exists public.exam_questions (
  id text primary key default ('exq_' || gen_random_uuid()::text),
  subject text not null check (subject in (
    'Mathematics', 'English Language', 'Basic Science', 'Civic Education', 'Computer Studies'
  )),
  class_level text not null default '',
  question_text text not null,
  option_a text not null,
  option_b text not null,
  option_c text not null,
  option_d text not null,
  correct_option text not null check (correct_option in ('A', 'B', 'C', 'D')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.exam_attempts (
  id text primary key default ('exa_' || gen_random_uuid()::text),
  student_name text not null,
  admission_number text not null default '',
  class_level text not null,
  session text not null default '2026/2027',
  term text not null default 'First Term',
  duration_seconds integer not null default 1500,
  time_taken_seconds integer not null default 0,
  total_questions integer not null default 0,
  correct_count integer not null default 0,
  average_score numeric(5, 2) not null default 0,
  overall_grade text not null default 'F',
  subject_results jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

drop trigger if exists exam_questions_touch_updated_at on public.exam_questions;
create trigger exam_questions_touch_updated_at
  before update on public.exam_questions
  for each row execute function public.touch_updated_at();

alter table public.exam_questions enable row level security;
alter table public.exam_attempts enable row level security;

-- Strictly restrict direct table read of exam_questions to academic staff
-- so students cannot inspect correct_option directly from the browser.
drop policy if exists "exam_questions_staff_all" on public.exam_questions;
create policy "exam_questions_staff_all"
  on public.exam_questions for all
  to authenticated
  using (public.is_academic_staff())
  with check (public.is_academic_staff());

drop policy if exists "exam_attempts_staff_all" on public.exam_attempts;
create policy "exam_attempts_staff_all"
  on public.exam_attempts for all
  to authenticated
  using (public.is_academic_staff())
  with check (public.is_academic_staff());

revoke all on public.exam_questions from anon;
revoke all on public.exam_attempts from anon;
grant select, insert, update, delete on public.exam_questions to authenticated;
grant select, delete on public.exam_attempts to authenticated;

-- Public RPC: fetch 5 core subjects' randomized questions WITHOUT correct_option
create or replace function public.get_exam_questions(
  p_class_level text default '',
  p_per_subject integer default 5
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_limit integer := greatest(1, least(10, coalesce(p_per_subject, 5)));
  v_subjects text[] := array[
    'Mathematics', 'English Language', 'Basic Science', 'Civic Education', 'Computer Studies'
  ];
  v_questions jsonb := '[]'::jsonb;
  v_subj text;
  v_sub_rows jsonb;
begin
  foreach v_subj in array v_subjects loop
    select coalesce(jsonb_agg(q_obj), '[]'::jsonb)
      into v_sub_rows
    from (
      select jsonb_build_object(
        'id', q.id,
        'subject', q.subject,
        'question_text', q.question_text,
        'option_a', q.option_a,
        'option_b', q.option_b,
        'option_c', q.option_c,
        'option_d', q.option_d
      ) as q_obj
      from (
        select *
        from public.exam_questions
        where is_active = true
          and subject = v_subj
          and (class_level = '' or upper(class_level) = upper(trim(coalesce(p_class_level, ''))))
        order by random()
        limit v_limit
      ) q
    ) sub;

    v_questions := v_questions || coalesce(v_sub_rows, '[]'::jsonb);
  end loop;

  return jsonb_build_object(
    'duration_minutes', 25,
    'subjects', to_jsonb(v_subjects),
    'questions', v_questions
  );
end;
$$;

grant execute on function public.get_exam_questions(text, integer) to anon, authenticated;

-- Public RPC: grade exam server-side across the 5 core subjects & return report-card rows
create or replace function public.submit_exam_attempt(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text := trim(coalesce(p_payload->>'student_name', ''));
  v_adm text := upper(trim(coalesce(p_payload->>'admission_number', '')));
  v_class text := trim(coalesce(p_payload->>'class_level', 'JSS 1A'));
  v_session text := trim(coalesce(p_payload->>'session', '2026/2027'));
  v_term text := trim(coalesce(p_payload->>'term', 'First Term'));
  v_duration integer := greatest(60, coalesce((p_payload->>'duration_seconds')::integer, 1500));
  v_taken integer := greatest(0, least(v_duration + 60, coalesce((p_payload->>'time_taken_seconds')::integer, 0)));
  v_answers jsonb := coalesce(p_payload->'answers', '{}'::jsonb);
  v_question_ids text[];
  v_subjects text[] := array[
    'Mathematics', 'English Language', 'Basic Science', 'Civic Education', 'Computer Studies'
  ];
  v_subj text;
  v_total_q integer := 0;
  v_total_correct integer := 0;
  v_sub_total integer;
  v_sub_correct integer;
  v_pct integer;
  v_ca1 integer;
  v_ca2 integer;
  v_exam integer;
  v_rows jsonb := '[]'::jsonb;
  v_avg numeric(5, 2) := 0;
  v_grade text := 'F';
  v_id text := 'exa_' || gen_random_uuid()::text;
  v_passport_url text := '';
  v_passport_path text := '';
begin
  if char_length(v_name) < 2 then
    raise exception 'Enter the student''s full name.';
  end if;

  if jsonb_typeof(p_payload->'question_ids') = 'array' then
    select coalesce(array_agg(value), array[]::text[])
      into v_question_ids
    from jsonb_array_elements_text(p_payload->'question_ids');
  else
    v_question_ids := array[]::text[];
  end if;

  if array_length(v_question_ids, 1) is null or array_length(v_question_ids, 1) = 0 then
    raise exception 'No exam questions were submitted.';
  end if;

  foreach v_subj in array v_subjects loop
    select
      count(*),
      count(*) filter (where upper(trim(coalesce(v_answers ->> q.id, ''))) = upper(q.correct_option))
    into v_sub_total, v_sub_correct
    from public.exam_questions q
    where q.id = any(v_question_ids)
      and q.subject = v_subj;

    if v_sub_total > 0 then
      v_total_q := v_total_q + v_sub_total;
      v_total_correct := v_total_correct + v_sub_correct;
      v_pct := round((v_sub_correct::numeric / v_sub_total::numeric) * 100)::integer;
      v_ca1 := least(20, round(v_pct * 0.2)::integer);
      v_ca2 := least(20, round(v_pct * 0.2)::integer);
      v_exam := greatest(0, least(60, v_pct - v_ca1 - v_ca2));

      v_rows := v_rows || jsonb_build_array(jsonb_build_object(
        'id', v_id || '_' || lower(regexp_replace(v_subj, '[^a-zA-Z0-9]+', '_', 'g')),
        'admission_number', coalesce(nullif(v_adm, ''), 'CBT-CANDIDATE'),
        'student_name', v_name,
        'class_level', v_class,
        'subject', v_subj,
        'session', v_session,
        'term', v_term,
        'ca1', v_ca1,
        'ca2', v_ca2,
        'exam', v_exam,
        'questions_total', v_sub_total,
        'questions_correct', v_sub_correct
      ));
    end if;
  end loop;

  if v_total_q = 0 then
    raise exception 'Submitted exam questions could not be matched.';
  end if;

  v_avg := round((v_total_correct::numeric / v_total_q::numeric) * 100, 2);
  v_grade := case
    when v_avg >= 80 then 'A'
    when v_avg >= 70 then 'B'
    when v_avg >= 60 then 'C'
    when v_avg >= 50 then 'D'
    when v_avg >= 40 then 'E'
    else 'F'
  end;

  if v_adm <> '' then
    select coalesce(s.passport_url, ''), coalesce(s.passport_path, '')
      into v_passport_url, v_passport_path
    from public.students s
    where upper(replace(s.admission_number, ' ', '')) = upper(replace(v_adm, ' ', ''))
    limit 1;
  end if;

  insert into public.exam_attempts (
    id, student_name, admission_number, class_level, session, term,
    duration_seconds, time_taken_seconds, total_questions, correct_count,
    average_score, overall_grade, subject_results
  ) values (
    v_id, v_name, coalesce(nullif(v_adm, ''), 'CBT-CANDIDATE'), v_class, v_session, v_term,
    v_duration, v_taken, v_total_q, v_total_correct,
    v_avg, v_grade, v_rows
  );

  return jsonb_build_object(
    'id', v_id,
    'student_name', v_name,
    'admission_number', coalesce(nullif(v_adm, ''), 'CBT-CANDIDATE'),
    'class_level', v_class,
    'session', v_session,
    'term', v_term,
    'total_questions', v_total_q,
    'correct_count', v_total_correct,
    'average_score', v_avg,
    'overall_grade', v_grade,
    'time_taken_seconds', v_taken,
    'passport_url', coalesce(v_passport_url, ''),
    'passport_path', coalesce(v_passport_path, ''),
    'rows', v_rows
  );
end;
$$;

grant execute on function public.submit_exam_attempt(jsonb) to anon, authenticated;

-- Seed 25 Nigerian-curriculum MCQs (5 per subject x 5 core subjects)
insert into public.exam_questions (id, subject, class_level, question_text, option_a, option_b, option_c, option_d, correct_option, is_active)
values
  -- Mathematics
  ('exq_m1', 'Mathematics', '', 'What is 15% of 400?', '45', '50', '60', '75', 'C', true),
  ('exq_m2', 'Mathematics', '', 'Solve for x: 3x + 5 = 20.', '3', '5', '6', '7', 'B', true),
  ('exq_m3', 'Mathematics', '', 'What is the area of a rectangle with length 12 cm and width 8 cm?', '20 cm²', '40 cm²', '86 cm²', '96 cm²', 'D', true),
  ('exq_m4', 'Mathematics', '', 'What is the sum of interior angles in a triangle?', '90°', '180°', '270°', '360°', 'B', true),
  ('exq_m5', 'Mathematics', '', 'Convert 3/4 to a decimal number.', '0.25', '0.50', '0.75', '0.80', 'C', true),
  -- English Language
  ('exq_e1', 'English Language', '', 'Choose the correct word: The students _____ studying in the library.', 'is', 'was', 'are', 'has', 'C', true),
  ('exq_e2', 'English Language', '', 'Which of these is a synonym for "generous"?', 'Selfish', 'Kind', 'Angry', 'Strict', 'B', true),
  ('exq_e3', 'English Language', '', 'What is the plural form of the word "child"?', 'Childs', 'Childrens', 'Children', 'Childes', 'C', true),
  ('exq_e4', 'English Language', '', 'Identify the antonym of "ancient".', 'Old', 'Modern', 'Historic', 'Dusty', 'B', true),
  ('exq_e5', 'English Language', '', 'Choose the correctly spelled word.', 'Accomodation', 'Acommodation', 'Accommodation', 'Acomodation', 'C', true),
  -- Basic Science
  ('exq_s1', 'Basic Science', '', 'Which gas do green plants absorb during photosynthesis?', 'Oxygen', 'Nitrogen', 'Carbon dioxide', 'Hydrogen', 'C', true),
  ('exq_s2', 'Basic Science', '', 'What is the chemical symbol for Water?', 'CO₂', 'H₂O', 'O₂', 'NaCl', 'B', true),
  ('exq_s3', 'Basic Science', '', 'Which planet is known as the Red Planet?', 'Venus', 'Jupiter', 'Mars', 'Saturn', 'C', true),
  ('exq_s4', 'Basic Science', '', 'What organ pumps blood throughout the human body?', 'Lungs', 'Liver', 'Brain', 'Heart', 'D', true),
  ('exq_s5', 'Basic Science', '', 'Energy from the Sun is called _____ energy.', 'Solar', 'Thermal', 'Hydro', 'Wind', 'A', true),
  -- Civic Education
  ('exq_c1', 'Civic Education', '', 'How many Local Government Areas are there in Nigeria?', '744', '774', '768', '784', 'B', true),
  ('exq_c2', 'Civic Education', '', 'What are the colours of the Nigerian national flag?', 'Green, Yellow, Green', 'Green, White, Green', 'Blue, White, Blue', 'Green, White, Blue', 'B', true),
  ('exq_c3', 'Civic Education', '', 'Which arm of government is responsible for making laws?', 'Executive', 'Judiciary', 'Legislature', 'Police', 'C', true),
  ('exq_c4', 'Civic Education', '', 'Honesty, integrity and tolerance are examples of good _____.', 'Values', 'Crimes', 'Conflicts', 'Taxes', 'A', true),
  ('exq_c5', 'Civic Education', '', 'The current capital city of Nigeria is _____.', 'Lagos', 'Kano', 'Abuja', 'Port Harcourt', 'C', true),
  -- Computer Studies
  ('exq_t1', 'Computer Studies', '', 'What does CPU stand for?', 'Central Process Unit', 'Central Processing Unit', 'Computer Personal Unit', 'Control Processing Utility', 'B', true),
  ('exq_t2', 'Computer Studies', '', 'Which of the following is an input device?', 'Monitor', 'Printer', 'Keyboard', 'Speaker', 'C', true),
  ('exq_t3', 'Computer Studies', '', 'What is the brain of the computer system?', 'RAM', 'CPU', 'Monitor', 'Hard Disk', 'B', true),
  ('exq_t4', 'Computer Studies', '', 'Which software is used mainly for typing letters and documents?', 'Word Processor', 'Antivirus', 'Spreadsheet', 'Media Player', 'A', true),
  ('exq_t5', 'Computer Studies', '', 'One kilobyte (1 KB) is commonly equal to how many bytes?', '100 bytes', '512 bytes', '1024 bytes', '2048 bytes', 'C', true)
on conflict (id) do nothing;

-- Realtime support for new tables
alter table public.complaints replica identity full;
alter table public.exam_questions replica identity full;
alter table public.exam_attempts replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'complaints'
  ) then
    alter publication supabase_realtime add table public.complaints;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'exam_questions'
  ) then
    alter publication supabase_realtime add table public.exam_questions;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'exam_attempts'
  ) then
    alter publication supabase_realtime add table public.exam_attempts;
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- 6. Update live site_content: Capitalize School Name & Set Motto
-- ----------------------------------------------------------------------------

update public.site_content
set data = (
  replace(
    replace(
      replace(
        data::text,
        'FAZAD International Model School',
        'FAZAD INTERNATIONAL MODEL SCHOOL'
      ),
      'FAZAD Int''l Model School',
      'FAZAD INT''L MODEL SCHOOL'
    ),
    'Excellence Through Quality Education',
    '...your pride is our comfort.'
  )
)::jsonb,
updated_at = now()
where id = 'main';


-- ============================================================================
-- FAZAD INTERNATIONAL MODEL SCHOOL — Student Documents, WAEC/BECE,
-- Staff Employment, Bank Details, Uniform Auto-Payment & 7-Level Career Framework
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Extend public.teachers with Bank Account, Career Framework (7 Levels x 4 Steps),
--    TRCN, Appraisal, Duty-Post Allowance, Uniform Auto-Payment & Workshop status
-- ----------------------------------------------------------------------------

alter table public.teachers
  add column if not exists bank_name text not null default '',
  add column if not exists account_name text not null default '',
  add column if not exists account_number text not null default '',
  add column if not exists employment_date date not null default current_date,
  add column if not exists home_address text not null default '',
  add column if not exists date_of_birth date,
  add column if not exists gender text not null default '',
  add column if not exists next_of_kin text not null default '',
  add column if not exists referee_name text not null default '',
  add column if not exists referee_phone text not null default '',
  add column if not exists career_level integer not null default 2,
  add column if not exists career_step integer not null default 1,
  add column if not exists trcn_number text not null default '',
  add column if not exists trcn_registered boolean not null default false,
  add column if not exists appraisal_score numeric(5, 2) not null default 0,
  add column if not exists duty_post text not null default 'None',
  add column if not exists duty_allowance numeric(12, 2) not null default 0,
  add column if not exists uniform_fee_amount numeric(12, 2) not null default 15000,
  add column if not exists uniform_paid_amount numeric(12, 2) not null default 0,
  add column if not exists uniform_deduction_monthly numeric(12, 2) not null default 5000,
  add column if not exists uniform_status text not null default 'pending',
  add column if not exists workshop_completed boolean not null default false,
  add column if not exists workshop_completed_at timestamptz,
  add column if not exists workshop_score numeric(5, 2) not null default 0,
  add column if not exists last_increment_at timestamptz;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.teachers'::regclass and conname = 'teachers_career_level_check'
  ) then
    alter table public.teachers
      add constraint teachers_career_level_check check (career_level between 1 and 7);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.teachers'::regclass and conname = 'teachers_career_step_check'
  ) then
    alter table public.teachers
      add constraint teachers_career_step_check check (career_step between 1 and 4);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.teachers'::regclass and conname = 'teachers_appraisal_score_check'
  ) then
    alter table public.teachers
      add constraint teachers_appraisal_score_check check (appraisal_score between 0 and 100);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.teachers'::regclass and conname = 'teachers_uniform_status_check'
  ) then
    alter table public.teachers
      add constraint teachers_uniform_status_check check (uniform_status in ('pending', 'partial', 'paid'));
  end if;
end $$;

-- Strictly protect teacher records (especially salary bank accounts):
-- Admins have full access; authenticated teachers can read ONLY their own row.
drop policy if exists "teachers_self_read" on public.teachers;
create policy "teachers_self_read"
  on public.teachers for select
  to authenticated
  using (profile_id = auth.uid());

-- Helper to generate next Staff ID: FIMS/STF/YYYY/NNNN
create or replace function public._next_staff_id()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_year text := extract(year from current_date)::text;
  v_seq integer;
  v_candidate text;
begin
  perform pg_advisory_xact_lock(hashtext('fims_staff_seq_' || v_year));

  select coalesce(max(
    case
      when staff_id ~ ('^FIMS/STF/' || v_year || '/[0-9]+$')
      then split_part(staff_id, '/', 4)::integer
      when staff_id ~ ('^FZ-STF-' || v_year || '-[0-9]+$')
      then split_part(staff_id, '-', 4)::integer
      else 0
    end
  ), 0) + 1
  into v_seq
  from public.teachers;

  loop
    v_candidate := 'FIMS/STF/' || v_year || '/' || lpad(v_seq::text, 4, '0');
    exit when not exists (select 1 from public.teachers where upper(staff_id) = upper(v_candidate));
    v_seq := v_seq + 1;
  end loop;

  return v_candidate;
end;
$$;

revoke all on function public._next_staff_id() from public, anon, authenticated;

-- Safe RPC for a logged-in teacher to fetch their own profile row
create or replace function public.get_my_teacher_profile()
returns public.teachers
language plpgsql
security definer
set search_path = public
as $$
declare
  v_teacher public.teachers%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_teacher
  from public.teachers
  where profile_id = auth.uid()
  limit 1;

  if not found then
    return null;
  end if;

  return v_teacher;
end;
$$;

revoke all on function public.get_my_teacher_profile() from public, anon;
grant execute on function public.get_my_teacher_profile() to authenticated;

-- ----------------------------------------------------------------------------
-- 2. WAEC SSCE & BECE Registration (public.waec_registrations)
-- ----------------------------------------------------------------------------

create table if not exists public.waec_registrations (
  id text primary key default ('waec_' || gen_random_uuid()::text),
  reference text not null unique,
  exam_type text not null check (exam_type in ('SSCE', 'BECE')),
  student_name text not null,
  admission_number text not null default '',
  class_level text not null,
  exam_session text not null default '2026/2027',
  date_of_birth date not null,
  gender text not null check (gender in ('Male', 'Female')),
  phone text not null,
  email text not null default '',
  state_of_origin text not null default '',
  lga text not null default '',
  parent_name text not null,
  parent_phone text not null,
  passport_path text not null default '',
  passport_url text not null default '',
  subjects jsonb not null default '[]'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'approved', 'submitted_to_board', 'rejected')),
  admin_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists waec_registrations_touch_updated_at on public.waec_registrations;
create trigger waec_registrations_touch_updated_at
  before update on public.waec_registrations
  for each row execute function public.touch_updated_at();

alter table public.waec_registrations enable row level security;

drop policy if exists "waec_registrations_admin_all" on public.waec_registrations;
create policy "waec_registrations_admin_all"
  on public.waec_registrations for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

revoke all on public.waec_registrations from anon;
grant select, insert, update, delete on public.waec_registrations to authenticated;

create or replace function public.submit_waec_registration(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_exam_type text := upper(trim(coalesce(p_payload->>'exam_type', '')));
  v_student_name text := trim(coalesce(p_payload->>'student_name', ''));
  v_adm text := upper(trim(coalesce(p_payload->>'admission_number', '')));
  v_class text := trim(coalesce(p_payload->>'class_level', ''));
  v_session text := trim(coalesce(p_payload->>'exam_session', '2026/2027'));
  v_dob date;
  v_gender text := trim(coalesce(p_payload->>'gender', ''));
  v_phone text := trim(coalesce(p_payload->>'phone', ''));
  v_email text := lower(trim(coalesce(p_payload->>'email', '')));
  v_state text := trim(coalesce(p_payload->>'state_of_origin', ''));
  v_lga text := trim(coalesce(p_payload->>'lga', ''));
  v_parent_name text := trim(coalesce(p_payload->>'parent_name', ''));
  v_parent_phone text := trim(coalesce(p_payload->>'parent_phone', ''));
  v_passport_path text := trim(coalesce(p_payload->>'passport_path', ''));
  v_passport_url text := trim(coalesce(p_payload->>'passport_url', ''));
  v_subjects jsonb := coalesce(p_payload->'subjects', '[]'::jsonb);
  v_id text := 'waec_' || gen_random_uuid()::text;
  v_chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_suffix text := '';
  v_ref text;
  v_i integer;
begin
  if v_exam_type not in ('SSCE', 'BECE') then
    raise exception 'Select a valid examination type (SSCE or BECE).';
  end if;
  if char_length(v_student_name) < 2 then
    raise exception 'Enter the candidate''s full name.';
  end if;
  if v_class = '' then
    raise exception 'Select the candidate''s class.';
  end if;
  begin
    v_dob := (p_payload->>'date_of_birth')::date;
  exception when others then
    raise exception 'Enter a valid date of birth.';
  end;
  if v_dob is null then
    raise exception 'Date of birth is required.';
  end if;
  if v_gender not in ('Male', 'Female') then
    raise exception 'Select Male or Female.';
  end if;
  if char_length(regexp_replace(v_phone, '[^0-9]', '', 'g')) < 7 then
    raise exception 'Enter a valid candidate or parent phone number.';
  end if;
  if char_length(v_parent_name) < 2 then
    raise exception 'Enter the parent or guardian''s full name.';
  end if;
  if char_length(regexp_replace(v_parent_phone, '[^0-9]', '', 'g')) < 7 then
    raise exception 'Enter a valid parent/guardian phone number.';
  end if;
  if v_passport_path = '' or (v_passport_path not like 'passports/%' and v_passport_path not like 'applications/%') or position('..' in v_passport_path) > 0 then
    raise exception 'A clear passport photograph is required for WAEC / BECE registration.';
  end if;
  if v_passport_url <> '' and v_passport_url not like 'https://%' then
    v_passport_url := '';
  end if;
  if jsonb_typeof(v_subjects) <> 'array' or jsonb_array_length(v_subjects) < 7 then
    raise exception 'Select at least 7 subjects for your examination registration.';
  end if;

  for v_i in 1..6 loop
    v_suffix := v_suffix || substr(v_chars, 1 + (get_byte(extensions.gen_random_bytes(1), 0) % length(v_chars)), 1);
  end loop;
  v_ref := 'FZ-' || v_exam_type || '-' || to_char(current_date, 'YYYY') || '-' || v_suffix;

  insert into public.waec_registrations (
    id, reference, exam_type, student_name, admission_number, class_level, exam_session,
    date_of_birth, gender, phone, email, state_of_origin, lga,
    parent_name, parent_phone, passport_path, passport_url, subjects, status
  ) values (
    v_id, v_ref, v_exam_type, v_student_name, v_adm, v_class, coalesce(nullif(v_session, ''), '2026/2027'),
    v_dob, v_gender, v_phone, v_email, v_state, v_lga,
    v_parent_name, v_parent_phone, v_passport_path, v_passport_url, v_subjects, 'pending'
  );

  return jsonb_build_object(
    'id', v_id,
    'reference', v_ref,
    'exam_type', v_exam_type,
    'student_name', v_student_name,
    'status', 'pending'
  );
end;
$$;

grant execute on function public.submit_waec_registration(jsonb) to anon, authenticated;

create or replace function public.lookup_waec_status(p_reference text, p_phone text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ref text := upper(trim(coalesce(p_reference, '')));
  v_digits text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  v_rec public.waec_registrations%rowtype;
begin
  if v_ref = '' or length(v_digits) < 7 then
    raise exception 'Enter both your registration reference and phone number.';
  end if;

  select * into v_rec
  from public.waec_registrations
  where upper(reference) = v_ref
    and (
      right(regexp_replace(phone, '[^0-9]', '', 'g'), 7) = right(v_digits, 7)
      or right(regexp_replace(parent_phone, '[^0-9]', '', 'g'), 7) = right(v_digits, 7)
    )
  limit 1;

  if not found then
    raise exception 'No matching WAEC / BECE registration was found for that reference and phone number.';
  end if;

  return jsonb_build_object(
    'reference', v_rec.reference,
    'exam_type', v_rec.exam_type,
    'student_name', v_rec.student_name,
    'admission_number', v_rec.admission_number,
    'class_level', v_rec.class_level,
    'exam_session', v_rec.exam_session,
    'subjects', v_rec.subjects,
    'status', v_rec.status,
    'admin_note', v_rec.admin_note,
    'passport_url', v_rec.passport_url,
    'created_at', v_rec.created_at
  );
end;
$$;

grant execute on function public.lookup_waec_status(text, text) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. Staff Employment Applications with Bank Account Details (ADMIN-ONLY READ)
-- ----------------------------------------------------------------------------

create table if not exists public.staff_applications (
  id text primary key default ('emp_' || gen_random_uuid()::text),
  reference text not null unique,
  full_name text not null,
  email text not null,
  phone text not null,
  home_address text not null default '',
  date_of_birth date,
  gender text not null default '',
  qualification text not null,
  subject_specialty text not null default '',
  preferred_level integer not null default 2 check (preferred_level between 1 and 7),
  years_experience integer not null default 0 check (years_experience >= 0),
  trcn_registered boolean not null default false,
  trcn_number text not null default '',
  bank_name text not null,
  account_name text not null,
  account_number text not null,
  next_of_kin text not null default '',
  referee_name text not null default '',
  referee_phone text not null default '',
  status text not null default 'new' check (status in ('new', 'shortlisted', 'appointed', 'rejected')),
  teacher_id text references public.teachers(id) on delete set null,
  admin_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists staff_applications_touch_updated_at on public.staff_applications;
create trigger staff_applications_touch_updated_at
  before update on public.staff_applications
  for each row execute function public.touch_updated_at();

alter table public.staff_applications enable row level security;

-- Strictly admin-only so staff bank account details are never exposed publicly or to other staff.
drop policy if exists "staff_applications_admin_all" on public.staff_applications;
create policy "staff_applications_admin_all"
  on public.staff_applications for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

revoke all on public.staff_applications from anon;
grant select, insert, update, delete on public.staff_applications to authenticated;

create or replace function public.submit_staff_application(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text := trim(coalesce(p_payload->>'full_name', ''));
  v_email text := lower(trim(coalesce(p_payload->>'email', '')));
  v_phone text := trim(coalesce(p_payload->>'phone', ''));
  v_address text := trim(coalesce(p_payload->>'home_address', ''));
  v_dob date;
  v_gender text := trim(coalesce(p_payload->>'gender', ''));
  v_qual text := trim(coalesce(p_payload->>'qualification', ''));
  v_subject text := trim(coalesce(p_payload->>'subject_specialty', ''));
  v_level integer := greatest(1, least(7, coalesce((p_payload->>'preferred_level')::integer, 2)));
  v_years integer := greatest(0, least(60, coalesce((p_payload->>'years_experience')::integer, 0)));
  v_trcn_reg boolean := coalesce((p_payload->>'trcn_registered')::boolean, false);
  v_trcn_no text := upper(trim(coalesce(p_payload->>'trcn_number', '')));
  v_bank_name text := trim(coalesce(p_payload->>'bank_name', ''));
  v_acct_name text := trim(coalesce(p_payload->>'account_name', ''));
  v_acct_no text := regexp_replace(coalesce(p_payload->>'account_number', ''), '[^0-9]', '', 'g');
  v_nok text := trim(coalesce(p_payload->>'next_of_kin', ''));
  v_ref_name text := trim(coalesce(p_payload->>'referee_name', ''));
  v_ref_phone text := trim(coalesce(p_payload->>'referee_phone', ''));
  v_id text := 'emp_' || gen_random_uuid()::text;
  v_chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_suffix text := '';
  v_ref text;
  v_i integer;
begin
  if char_length(v_name) < 2 then
    raise exception 'Enter your full name.';
  end if;
  if v_email = '' or position('@' in v_email) = 0 then
    raise exception 'Enter a valid email address.';
  end if;
  if char_length(regexp_replace(v_phone, '[^0-9]', '', 'g')) < 7 then
    raise exception 'Enter a valid phone number.';
  end if;
  if char_length(v_qual) < 2 then
    raise exception 'Enter your highest academic qualification (e.g. NCE, B.Ed, B.Sc, M.Ed).';
  end if;
  if char_length(v_bank_name) < 2 then
    raise exception 'Enter your bank name for salary payment.';
  end if;
  if char_length(v_acct_name) < 2 then
    raise exception 'Enter your bank account name for salary payment.';
  end if;
  if char_length(v_acct_no) < 10 then
    raise exception 'Enter a valid 10-digit bank account number.';
  end if;

  if nullif(trim(coalesce(p_payload->>'date_of_birth', '')), '') is not null then
    begin
      v_dob := (p_payload->>'date_of_birth')::date;
    exception when others then
      v_dob := null;
    end;
  end if;

  for v_i in 1..6 loop
    v_suffix := v_suffix || substr(v_chars, 1 + (get_byte(extensions.gen_random_bytes(1), 0) % length(v_chars)), 1);
  end loop;
  v_ref := 'FZ-EMP-' || to_char(current_date, 'YYYY') || '-' || v_suffix;

  insert into public.staff_applications (
    id, reference, full_name, email, phone, home_address, date_of_birth, gender,
    qualification, subject_specialty, preferred_level, years_experience,
    trcn_registered, trcn_number, bank_name, account_name, account_number,
    next_of_kin, referee_name, referee_phone, status
  ) values (
    v_id, v_ref, v_name, v_email, v_phone, v_address, v_dob, v_gender,
    v_qual, v_subject, v_level, v_years,
    v_trcn_reg, v_trcn_no, v_bank_name, v_acct_name, v_acct_no,
    v_nok, v_ref_name, v_ref_phone, 'new'
  );

  return jsonb_build_object('id', v_id, 'reference', v_ref);
end;
$$;

grant execute on function public.submit_staff_application(jsonb) to anon, authenticated;

-- Admin RPC: appoint a submitted staff application into public.teachers
create or replace function public.admin_appoint_staff_application(
  p_application_id text,
  p_career_level integer default 2,
  p_career_step integer default 1,
  p_duty_post text default 'None',
  p_duty_allowance numeric default 0,
  p_uniform_fee numeric default 15000,
  p_class_level text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_app public.staff_applications%rowtype;
  v_staff_id text;
  v_teacher public.teachers%rowtype;
  v_level integer := greatest(1, least(7, coalesce(p_career_level, 2)));
  v_step integer := greatest(1, least(4, coalesce(p_career_step, 1)));
  v_uniform numeric(12, 2) := greatest(0, coalesce(p_uniform_fee, 15000));
begin
  if not public.is_admin() then
    raise exception 'Administrator access required.';
  end if;

  select * into v_app
  from public.staff_applications
  where id = p_application_id
  for update;

  if not found then
    raise exception 'Staff employment application not found.';
  end if;

  if v_app.teacher_id is not null then
    select * into v_teacher from public.teachers where id = v_app.teacher_id limit 1;
    if found then
      return jsonb_build_object('teacher', to_jsonb(v_teacher), 'already_appointed', true);
    end if;
  end if;

  v_staff_id := public._next_staff_id();

  insert into public.teachers (
    id, staff_id, full_name, email, phone, subject, class_level, qualification, status,
    bank_name, account_name, account_number, employment_date, home_address, date_of_birth,
    gender, next_of_kin, referee_name, referee_phone,
    career_level, career_step, trcn_registered, trcn_number,
    duty_post, duty_allowance,
    uniform_fee_amount, uniform_paid_amount, uniform_deduction_monthly, uniform_status,
    workshop_completed, workshop_score
  ) values (
    'tch_' || gen_random_uuid()::text,
    v_staff_id,
    v_app.full_name,
    v_app.email,
    v_app.phone,
    v_app.subject_specialty,
    trim(coalesce(p_class_level, '')),
    v_app.qualification,
    'active',
    v_app.bank_name,
    v_app.account_name,
    v_app.account_number,
    current_date,
    v_app.home_address,
    v_app.date_of_birth,
    v_app.gender,
    v_app.next_of_kin,
    v_app.referee_name,
    v_app.referee_phone,
    v_level,
    v_step,
    v_app.trcn_registered,
    v_app.trcn_number,
    coalesce(nullif(trim(coalesce(p_duty_post, '')), ''), 'None'),
    greatest(0, coalesce(p_duty_allowance, 0)),
    v_uniform,
    0,
    case when v_uniform > 0 then least(v_uniform, 5000) else 0 end,
    case when v_uniform = 0 then 'paid' else 'pending' end,
    false,
    0
  )
  returning * into v_teacher;

  update public.staff_applications
  set status = 'appointed',
      teacher_id = v_teacher.id
  where id = v_app.id;

  return jsonb_build_object(
    'teacher', to_jsonb(v_teacher),
    'already_appointed', false
  );
end;
$$;

revoke all on function public.admin_appoint_staff_application(text, integer, integer, text, numeric, numeric, text) from public, anon;
grant execute on function public.admin_appoint_staff_application(text, integer, integer, text, numeric, numeric, text) to authenticated;

-- ----------------------------------------------------------------------------
-- 4. Automatic Staff Uniform Payment Ledger (public.staff_uniform_payments)
-- ----------------------------------------------------------------------------

create table if not exists public.staff_uniform_payments (
  id text primary key default ('upay_' || gen_random_uuid()::text),
  teacher_id text not null references public.teachers(id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  method text not null default 'auto_salary_deduction' check (method in ('auto_salary_deduction', 'bank_transfer', 'cash')),
  period_label text not null default '',
  note text not null default '',
  created_at timestamptz not null default now()
);

alter table public.staff_uniform_payments enable row level security;

drop policy if exists "staff_uniform_payments_admin_all" on public.staff_uniform_payments;
create policy "staff_uniform_payments_admin_all"
  on public.staff_uniform_payments for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "staff_uniform_payments_self_read" on public.staff_uniform_payments;
create policy "staff_uniform_payments_self_read"
  on public.staff_uniform_payments for select
  to authenticated
  using (
    exists (
      select 1 from public.teachers t
      where t.id = teacher_id and t.profile_id = auth.uid()
    )
  );

revoke all on public.staff_uniform_payments from anon;
grant select, insert, update, delete on public.staff_uniform_payments to authenticated;

create or replace function public.admin_record_uniform_deduction(
  p_teacher_id text,
  p_amount numeric default null,
  p_method text default 'auto_salary_deduction',
  p_period_label text default '',
  p_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_teacher public.teachers%rowtype;
  v_remaining numeric(12, 2);
  v_amount numeric(12, 2);
  v_paid numeric(12, 2);
  v_status text;
  v_method text := lower(trim(coalesce(p_method, 'auto_salary_deduction')));
  v_payment public.staff_uniform_payments%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required.';
  end if;

  if v_method not in ('auto_salary_deduction', 'bank_transfer', 'cash') then
    v_method := 'auto_salary_deduction';
  end if;

  select * into v_teacher
  from public.teachers
  where id = p_teacher_id
  for update;

  if not found then
    raise exception 'Teacher record not found.';
  end if;

  v_remaining := greatest(0, v_teacher.uniform_fee_amount - v_teacher.uniform_paid_amount);
  if p_amount is null or p_amount <= 0 then
    v_amount := least(v_remaining, greatest(1, coalesce(nullif(v_teacher.uniform_deduction_monthly, 0), v_remaining)));
  else
    v_amount := p_amount;
  end if;

  if v_amount <= 0 then
    raise exception 'This staff member''s uniform fee is already fully paid.';
  end if;

  insert into public.staff_uniform_payments (teacher_id, amount, method, period_label, note)
  values (
    v_teacher.id,
    v_amount,
    v_method,
    coalesce(nullif(trim(coalesce(p_period_label, '')), ''), to_char(current_date, 'Mon YYYY')),
    trim(coalesce(p_note, ''))
  )
  returning * into v_payment;

  select coalesce(sum(amount), 0) into v_paid
  from public.staff_uniform_payments
  where teacher_id = v_teacher.id;

  v_status := case
    when v_paid >= v_teacher.uniform_fee_amount then 'paid'
    when v_paid > 0 then 'partial'
    else 'pending'
  end;

  update public.teachers
  set uniform_paid_amount = v_paid,
      uniform_status = v_status
  where id = v_teacher.id
  returning * into v_teacher;

  return jsonb_build_object(
    'payment', to_jsonb(v_payment),
    'teacher', to_jsonb(v_teacher)
  );
end;
$$;

revoke all on function public.admin_record_uniform_deduction(text, numeric, text, text, text) from public, anon;
grant execute on function public.admin_record_uniform_deduction(text, numeric, text, text, text) to authenticated;

-- ----------------------------------------------------------------------------
-- 5. Interactive Staff Workshop Completions & Step Increment Gate
-- ----------------------------------------------------------------------------

create table if not exists public.staff_workshop_completions (
  id text primary key default ('ws_' || gen_random_uuid()::text),
  teacher_id text not null references public.teachers(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete set null,
  score numeric(5, 2) not null check (score between 0 and 100),
  passed boolean not null default false,
  modules_completed integer not null default 0,
  completed_at timestamptz not null default now()
);

alter table public.staff_workshop_completions enable row level security;

drop policy if exists "staff_workshop_completions_admin_all" on public.staff_workshop_completions;
create policy "staff_workshop_completions_admin_all"
  on public.staff_workshop_completions for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "staff_workshop_completions_self_read" on public.staff_workshop_completions;
create policy "staff_workshop_completions_self_read"
  on public.staff_workshop_completions for select
  to authenticated
  using (profile_id = auth.uid());

revoke all on public.staff_workshop_completions from anon;
grant select, insert on public.staff_workshop_completions to authenticated;

create or replace function public.complete_staff_workshop(
  p_score numeric,
  p_modules_completed integer default 6
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_teacher public.teachers%rowtype;
  v_score numeric(5, 2) := greatest(0, least(100, coalesce(p_score, 0)));
  v_passed boolean := v_score >= 70;
  v_rec public.staff_workshop_completions%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Sign in to record your staff workshop completion.';
  end if;

  select * into v_teacher
  from public.teachers
  where profile_id = auth.uid()
  limit 1
  for update;

  if not found then
    raise exception 'No teacher record is linked to your portal account. Ask the school administrator to link your account in Teachers Directory.';
  end if;

  insert into public.staff_workshop_completions (
    teacher_id, profile_id, score, passed, modules_completed, completed_at
  ) values (
    v_teacher.id, auth.uid(), v_score, v_passed, greatest(0, least(6, coalesce(p_modules_completed, 6))), now()
  )
  returning * into v_rec;

  if v_passed then
    update public.teachers
    set workshop_completed = true,
        workshop_completed_at = now(),
        workshop_score = v_score
    where id = v_teacher.id
    returning * into v_teacher;
  end if;

  return jsonb_build_object(
    'completion', to_jsonb(v_rec),
    'teacher', to_jsonb(v_teacher),
    'passed', v_passed
  );
end;
$$;

revoke all on function public.complete_staff_workshop(numeric, integer) from public, anon;
grant execute on function public.complete_staff_workshop(numeric, integer) to authenticated;

-- Admin RPC: Grant Annual Step Increment / Level Promotion
-- STRICTLY ENFORCES workshop_completed = true before incrementing!
create or replace function public.admin_promote_teacher_step(p_teacher_id text)
returns public.teachers
language plpgsql
security definer
set search_path = public
as $$
declare
  v_teacher public.teachers%rowtype;
  v_new_level integer;
  v_new_step integer;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required.';
  end if;

  select * into v_teacher
  from public.teachers
  where id = p_teacher_id
  for update;

  if not found then
    raise exception 'Teacher record not found.';
  end if;

  if not v_teacher.workshop_completed then
    raise exception 'Staff Workshop Course must be completed (score >= 70%%) before granting an annual step increment.';
  end if;

  if v_teacher.career_level >= 7 and v_teacher.career_step >= 4 then
    raise exception 'This staff member is already at the highest grade (Level 7: Principal, Step 4).';
  end if;

  if v_teacher.career_step < 4 then
    v_new_level := v_teacher.career_level;
    v_new_step := v_teacher.career_step + 1;
  else
    -- Promoting to next Career Level requires at least 60% appraisal score
    if v_teacher.appraisal_score < 60 then
      raise exception 'Promoting from Step 4 to Level % requires an appraisal score of at least 60%%.', (v_teacher.career_level + 1);
    end if;
    v_new_level := v_teacher.career_level + 1;
    v_new_step := 1;
  end if;

  update public.teachers
  set career_level = v_new_level,
      career_step = v_new_step,
      last_increment_at = now(),
      workshop_completed = false
  where id = v_teacher.id
  returning * into v_teacher;

  return v_teacher;
end;
$$;

revoke all on function public.admin_promote_teacher_step(text) from public, anon;
grant execute on function public.admin_promote_teacher_step(text) to authenticated;

-- ----------------------------------------------------------------------------
-- 6. Enable Realtime on New Tables
-- ----------------------------------------------------------------------------

alter table public.waec_registrations replica identity full;
alter table public.staff_applications replica identity full;
alter table public.staff_uniform_payments replica identity full;
alter table public.staff_workshop_completions replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'waec_registrations'
  ) then
    alter publication supabase_realtime add table public.waec_registrations;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'staff_applications'
  ) then
    alter publication supabase_realtime add table public.staff_applications;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'staff_uniform_payments'
  ) then
    alter publication supabase_realtime add table public.staff_uniform_payments;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'staff_workshop_completions'
  ) then
    alter publication supabase_realtime add table public.staff_workshop_completions;
  end if;
end $$;
