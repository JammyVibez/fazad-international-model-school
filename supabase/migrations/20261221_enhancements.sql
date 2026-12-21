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
