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
