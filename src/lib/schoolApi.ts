import type {
  AdmissionPayload,
  Assignment,
  AttendanceInput,
  AttendanceRecord,
  ComplaintPayload,
  ComplaintRecord,
  ComplaintStatus,
  DirectMessage,
  ExamAttemptRecord,
  ExamAttemptResult,
  ExamOption,
  ExamQuestion,
  ExamSessionData,
  FeeItem,
  FeePayment,
  FeePaymentPayload,
  FeePaymentStatus,
  FeeSettings,
  FeeStatusLookup,
  IssuedPin,
  LearningResource,
  Notice,
  PinOrder,
  PinType,
  Product,
  Profile,
  ResultInput,
  ResultRow,
  StoreOrder,
  StoreOrderItem,
  StoreOrderStatus,
  StudentRecord,
  StudentStatus,
  StudentSummary,
  StaffApplication,
  StaffApplicationPayload,
  StaffApplicationStatus,
  StaffUniformPayment,
  StaffWorkshopCompletion,
  TeacherRecord,
  TeacherStatus,
  UniformPaymentMethod,
  WaecRegistration,
  WaecRegistrationPayload,
  WaecStatus,
  WaecStatusLookup,
} from '../types';
import { mapRole } from './roles';
import { supabase } from './supabase';

function requireDb() {
  if (!supabase) throw new Error('Supabase is not configured. Check your environment settings.');
  return supabase;
}

function newId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

// ---------------------------------------------------------------------------
// Noticeboard
// ---------------------------------------------------------------------------

export type NoticeInput = Omit<Notice, 'id' | 'created_at'> & { id?: string };

export async function fetchNotices(includeUnpublished = false): Promise<Notice[]> {
  const db = requireDb();
  let query = db.from('notices').select('*').order('published_at', { ascending: false });
  if (!includeUnpublished) query = query.eq('is_published', true);
  const { data, error } = await query;
  if (error) throw new Error(`Could not load notices: ${error.message}`);
  return (data ?? []) as Notice[];
}

export async function saveNotice(input: NoticeInput): Promise<Notice> {
  const db = requireDb();
  if (input.id) {
    const { id, ...fields } = input;
    const { data, error } = await db.from('notices').update(fields).eq('id', id).select().single();
    if (error) throw new Error(`Could not update notice: ${error.message}`);
    return data as Notice;
  }
  const { data, error } = await db.from('notices').insert(input).select().single();
  if (error) throw new Error(`Could not publish notice: ${error.message}`);
  return data as Notice;
}

export async function deleteNotice(id: string): Promise<void> {
  const { error } = await requireDb().from('notices').delete().eq('id', id);
  if (error) throw new Error(`Could not delete notice: ${error.message}`);
}

// ---------------------------------------------------------------------------
// E-learning
// ---------------------------------------------------------------------------

export type ResourceInput = Omit<LearningResource, 'id' | 'created_at'> & { id?: string };
export type AssignmentInput = Omit<Assignment, 'id' | 'created_at'> & { id?: string };

export async function fetchResources(): Promise<LearningResource[]> {
  const db = requireDb();
  const { data, error } = await db
    .from('learning_resources')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Could not load learning resources: ${error.message}`);
  return (data ?? []) as LearningResource[];
}

export async function saveResource(input: ResourceInput): Promise<LearningResource> {
  const db = requireDb();
  if (input.id) {
    const { id, ...fields } = input;
    const { data, error } = await db.from('learning_resources').update(fields).eq('id', id).select().single();
    if (error) throw new Error(`Could not update resource: ${error.message}`);
    return data as LearningResource;
  }
  const { data, error } = await db.from('learning_resources').insert(input).select().single();
  if (error) throw new Error(`Could not add resource: ${error.message}`);
  return data as LearningResource;
}

export async function deleteResource(id: string): Promise<void> {
  const { error } = await requireDb().from('learning_resources').delete().eq('id', id);
  if (error) throw new Error(`Could not delete resource: ${error.message}`);
}

export async function fetchAssignments(): Promise<Assignment[]> {
  const db = requireDb();
  const { data, error } = await db
    .from('assignments')
    .select('*')
    .order('due_date', { ascending: true });
  if (error) throw new Error(`Could not load assignments: ${error.message}`);
  return (data ?? []) as Assignment[];
}

export async function saveAssignment(input: AssignmentInput): Promise<Assignment> {
  const db = requireDb();
  if (input.id) {
    const { id, ...fields } = input;
    const { data, error } = await db.from('assignments').update(fields).eq('id', id).select().single();
    if (error) throw new Error(`Could not update assignment: ${error.message}`);
    return data as Assignment;
  }
  const { data, error } = await db.from('assignments').insert(input).select().single();
  if (error) throw new Error(`Could not add assignment: ${error.message}`);
  return data as Assignment;
}

export async function deleteAssignment(id: string): Promise<void> {
  const { error } = await requireDb().from('assignments').delete().eq('id', id);
  if (error) throw new Error(`Could not delete assignment: ${error.message}`);
}

// ---------------------------------------------------------------------------
// Results and result checker
// ---------------------------------------------------------------------------

export async function fetchResults(): Promise<ResultRow[]> {
  const db = requireDb();
  const { data, error } = await db
    .from('results')
    .select('*')
    .order('class_level', { ascending: true })
    .order('student_name', { ascending: true });
  if (error) throw new Error(`Could not load results: ${error.message}`);
  return (data ?? []) as ResultRow[];
}

export async function saveResult(input: ResultInput): Promise<ResultRow> {
  const db = requireDb();
  if (input.id) {
    const { id, ...fields } = input;
    const { data, error } = await db.from('results').update(fields).eq('id', id).select().single();
    if (error) throw new Error(`Could not update result: ${error.message}`);
    return data as ResultRow;
  }
  const { data, error } = await db.from('results').insert(input).select().single();
  if (error) throw new Error(`Could not save result: ${error.message}`);
  return data as ResultRow;
}

export async function deleteResult(id: string): Promise<void> {
  const { error } = await requireDb().from('results').delete().eq('id', id);
  if (error) throw new Error(`Could not delete result: ${error.message}`);
}

export interface ResultCheckResponse {
  student: {
    admission_number: string;
    student_name: string;
    class_level: string;
    passport_url?: string;
    passport_path?: string;
  };
  session: string;
  term: string;
  rows: ResultRow[];
  class_rows: ResultRow[];
}

export async function validateResultPin(pin: string): Promise<{ code: string; expires_at: string }> {
  const code = pin.trim().toUpperCase();
  if (!code) throw new Error('Enter your result PIN.');
  const { data, error } = await requireDb().rpc('validate_result_pin', { p_pin: code });
  if (error) throw new Error(error.message || 'This result PIN is not valid.');
  const payload = data as { code: string; expires_at: string } | null;
  if (!payload?.code) throw new Error('This result PIN is not valid.');
  return payload;
}

export async function checkResultWithPin(
  pin: string,
  admissionNumber: string,
  session: string,
  term: string,
): Promise<ResultCheckResponse> {
  const code = pin.trim().toUpperCase();
  const admission = admissionNumber.trim().toUpperCase().replace(/\s+/g, '');
  if (!code) throw new Error('Enter your result PIN.');
  if (!admission) throw new Error('Enter the student admission number.');

  const { data, error } = await requireDb().rpc('check_result_with_pin', {
    p_pin: code,
    p_admission_number: admission,
    p_session: session,
    p_term: term,
  });
  if (error) throw new Error(error.message || 'Could not check the result. Please try again.');
  const payload = data as ResultCheckResponse | null;
  if (!payload || !payload.rows || payload.rows.length === 0) {
    throw new Error('No results were found for these details.');
  }
  return payload;
}

// ---------------------------------------------------------------------------
// PIN codes and PIN orders
// ---------------------------------------------------------------------------

export async function fetchPins(): Promise<IssuedPin[]> {
  const { data, error } = await requireDb().from('issued_pins').select('*').order('created_at', { ascending: false });
  if (error) throw new Error(`Could not load PIN codes: ${error.message}`);
  return (data ?? []) as IssuedPin[];
}

export async function fetchPinOrders(): Promise<PinOrder[]> {
  const { data, error } = await requireDb().from('pin_orders').select('*').order('created_at', { ascending: false });
  if (error) throw new Error(`Could not load PIN orders: ${error.message}`);
  return (data ?? []) as PinOrder[];
}

const PIN_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomBlock(length: number): string {
  const buf = new Uint32Array(length);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(buf);
  } else {
    for (let i = 0; i < length; i += 1) buf[i] = Math.floor(Math.random() * PIN_CHARS.length);
  }
  let result = '';
  for (let i = 0; i < length; i += 1) result += PIN_CHARS[buf[i] % PIN_CHARS.length];
  return result;
}

export async function generatePins(params: {
  type: PinType;
  quantity: number;
  expiresAt: string;
  studentEmail?: string;
  authPassword: string;
}): Promise<IssuedPin[]> {
  const password = params.authPassword;
  if (!password.trim()) {
    throw new Error('Enter the PIN generation password to continue.');
  }
  const quantity = Math.max(1, Math.min(20, Math.floor(params.quantity)));
  const db = requireDb();
  const { data, error } = await db.rpc('admin_generate_pins', {
    p_type: params.type,
    p_quantity: quantity,
    p_expires_at: params.expiresAt,
    p_student_email: params.studentEmail?.trim() || '',
    p_auth_password: password,
  });
  if (error) throw new Error(error.message || 'Could not generate PIN codes.');
  return (data ?? []) as IssuedPin[];
}

export async function revokePin(id: string): Promise<void> {
  const { error } = await requireDb().from('issued_pins').update({ status: 'revoked' }).eq('id', id);
  if (error) throw new Error(`Could not revoke PIN: ${error.message}`);
}

export async function createPinOrder(params: {
  fullName: string;
  email: string;
  phone: string;
  pinType: PinType;
}): Promise<PinOrder> {
  const id = newId('po');
  const reference = `FZ-PIN-${new Date().getFullYear()}-${randomBlock(5)}`;
  const { data, error } = await requireDb()
    .from('pin_orders')
    .insert({
      id,
      reference,
      full_name: params.fullName.trim(),
      email: params.email.trim().toLowerCase(),
      phone: params.phone.trim(),
      pin_type: params.pinType,
      amount: 0,
      status: 'pending',
    })
    .select()
    .single();
  if (error) throw new Error(`Could not submit your PIN request: ${error.message}`);
  return data as PinOrder;
}

export async function confirmPinOrder(orderId: string, authPassword: string): Promise<IssuedPin> {
  if (!authPassword.trim()) {
    throw new Error('Enter the PIN generation password to confirm and issue this PIN.');
  }
  const db = requireDb();
  const { data, error } = await db.rpc('admin_confirm_pin_order', {
    p_order_id: orderId,
    p_auth_password: authPassword,
  });
  if (error) throw new Error(error.message || 'Could not confirm the PIN order.');
  return data as IssuedPin;
}

export async function cancelPinOrder(orderId: string): Promise<void> {
  const { error } = await requireDb().from('pin_orders').update({ status: 'cancelled' }).eq('id', orderId);
  if (error) throw new Error(`Could not cancel the order: ${error.message}`);
}

// ---------------------------------------------------------------------------
// Marketplace
// ---------------------------------------------------------------------------

export type ProductInput = Omit<Product, 'id'> & { id?: string };

export async function fetchProducts(includeInactive = false): Promise<Product[]> {
  const db = requireDb();
  let query = db.from('products').select('*').order('name', { ascending: true });
  if (!includeInactive) query = query.eq('is_active', true);
  const { data, error } = await query;
  if (error) throw new Error(`Could not load the school store: ${error.message}`);
  return (data ?? []) as Product[];
}

export async function saveProduct(input: ProductInput): Promise<Product> {
  const db = requireDb();
  if (input.id) {
    const { id, ...fields } = input;
    const { data, error } = await db.from('products').update(fields).eq('id', id).select().single();
    if (error) throw new Error(`Could not update product: ${error.message}`);
    return data as Product;
  }
  const { data, error } = await db.from('products').insert(input).select().single();
  if (error) throw new Error(`Could not add product: ${error.message}`);
  return data as Product;
}

export async function deleteProduct(id: string): Promise<void> {
  const { error } = await requireDb().from('products').delete().eq('id', id);
  if (error) throw new Error(`Could not delete product: ${error.message}`);
}

export async function fetchStoreOrders(): Promise<StoreOrder[]> {
  const { data, error } = await requireDb().from('store_orders').select('*').order('created_at', { ascending: false });
  if (error) throw new Error(`Could not load store orders: ${error.message}`);
  return (data ?? []) as StoreOrder[];
}

export async function createStoreOrder(params: {
  customerName: string;
  phone: string;
  email: string;
  note: string;
  items: StoreOrderItem[];
}): Promise<StoreOrder> {
  const total = params.items.reduce((sum, item) => sum + item.quantity * item.unit_price, 0);
  const id = newId('ord');
  const reference = `FZ-STORE-${randomBlock(5)}`;
  const { data, error } = await requireDb()
    .from('store_orders')
    .insert({
      id,
      reference,
      customer_name: params.customerName.trim(),
      phone: params.phone.trim(),
      email: params.email.trim().toLowerCase(),
      items: params.items,
      total,
      note: params.note.trim(),
      status: 'pending',
    })
    .select()
    .single();
  if (error) throw new Error(`Could not submit your reservation: ${error.message}`);
  return data as StoreOrder;
}

export async function updateStoreOrderStatus(id: string, status: StoreOrderStatus): Promise<void> {
  const { error } = await requireDb().from('store_orders').update({ status }).eq('id', id);
  if (error) throw new Error(`Could not update order: ${error.message}`);
}

// ---------------------------------------------------------------------------
// Students directory, attendance, direct messages and PIN-gated admission
// ---------------------------------------------------------------------------

export async function fetchStudents(): Promise<StudentSummary[]> {
  const seen = new Map<string, StudentSummary>();
  // Primary source: enrolled students table
  try {
    const enrolled = await fetchStudentRecords();
    for (const s of enrolled) {
      if (s.status === 'withdrawn') continue;
      const key = s.admission_number.toUpperCase().replace(/\s+/g, '');
      seen.set(key, {
        admission_number: s.admission_number,
        student_name: s.full_name,
        class_level: s.class_level,
        passport_path: s.passport_path || undefined,
        passport_url: s.passport_url || undefined,
      });
    }
  } catch {
    // Fall back to results-derived students if table lookup fails.
  }
  // Merge any legacy students present only in results
  try {
    const results = await fetchResults();
    for (const row of results) {
      const key = row.admission_number.toUpperCase().replace(/\s+/g, '');
      if (!seen.has(key)) {
        seen.set(key, {
          admission_number: row.admission_number,
          student_name: row.student_name,
          class_level: row.class_level,
        });
      }
    }
  } catch {
    // Ignore if caller cannot list all results (e.g., student role).
  }
  return [...seen.values()].sort((a, b) =>
    a.class_level.localeCompare(b.class_level) || a.student_name.localeCompare(b.student_name),
  );
}

export async function fetchAttendance(): Promise<AttendanceRecord[]> {
  const { data, error } = await requireDb()
    .from('attendance')
    .select('*')
    .order('date', { ascending: false })
    .order('student_name', { ascending: true });
  if (error) throw new Error(`Could not load attendance: ${error.message}`);
  return (data ?? []) as AttendanceRecord[];
}

export async function saveAttendance(inputs: AttendanceInput[]): Promise<void> {
  if (inputs.length === 0) return;
  const rows = inputs.map((input) => ({
    admission_number: input.admission_number,
    student_name: input.student_name,
    class_level: input.class_level,
    date: input.date,
    status: input.status,
    marked_by: input.marked_by,
  }));
  const { error } = await requireDb().from('attendance').upsert(rows, { onConflict: 'admission_number,date' });
  if (error) throw new Error(`Could not save attendance: ${error.message}`);
}

export async function fetchDirectory(): Promise<Profile[]> {
  const { data, error } = await requireDb()
    .from('profiles')
    .select('id, email, full_name, role, admission_number, class_level, created_at')
    .order('full_name', { ascending: true });
  if (error) throw new Error(`Could not load the school directory: ${error.message}`);
  return (data ?? []).map((row) => ({
    id: String(row.id),
    email: String(row.email ?? ''),
    fullName: String(row.full_name ?? ''),
    role: mapRole(row.role),
    admissionNumber: row.admission_number ? String(row.admission_number) : undefined,
    classLevel: row.class_level ? String(row.class_level) : undefined,
    createdAt: row.created_at ? String(row.created_at) : undefined,
  }));
}

export async function fetchDirectMessages(userId: string): Promise<DirectMessage[]> {
  const { data, error } = await requireDb()
    .from('direct_messages')
    .select('*')
    .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Could not load messages: ${error.message}`);
  return (data ?? []) as DirectMessage[];
}

export async function sendDirectMessage(params: {
  senderId: string;
  senderName: string;
  senderRole: DirectMessage['sender_role'];
  recipientId: string;
  recipientName: string;
  subject: string;
  body: string;
}): Promise<DirectMessage> {
  const { data, error } = await requireDb()
    .from('direct_messages')
    .insert({
      id: newId('dm'),
      sender_id: params.senderId,
      sender_name: params.senderName,
      sender_role: params.senderRole,
      recipient_id: params.recipientId,
      recipient_name: params.recipientName,
      subject: params.subject.trim(),
      body: params.body.trim(),
      is_read: false,
    })
    .select()
    .single();
  if (error) throw new Error(`Could not send message: ${error.message}`);
  return data as DirectMessage;
}

export async function markDirectMessageRead(id: string): Promise<void> {
  const { error } = await requireDb().from('direct_messages').update({ is_read: true }).eq('id', id);
  if (error) throw new Error(`Could not update message: ${error.message}`);
}

export async function validateAdmissionPin(pin: string): Promise<{ code: string; expires_at: string }> {
  const code = pin.trim().toUpperCase();
  if (!code) throw new Error('Enter your admission PIN.');
  const { data, error } = await requireDb().rpc('validate_admission_pin', { p_pin: code });
  if (error) throw new Error(error.message || 'This admission PIN is not valid.');
  const payload = data as { code: string; expires_at: string } | null;
  if (!payload?.code) throw new Error('This admission PIN is not valid.');
  return payload;
}

export async function submitAdmissionWithPin(payload: AdmissionPayload, pin: string): Promise<{ id: string }> {
  const code = pin.trim().toUpperCase();
  if (!code) throw new Error('An admission PIN is required.');
  const { data, error } = await requireDb().rpc('submit_admission_with_pin', {
    p_pin: code,
    p_payload: payload,
  });
  if (error) throw new Error(error.message || 'Could not submit your admission enquiry.');
  const result = data as { id?: string } | null;
  if (!result?.id) throw new Error('Could not submit your admission enquiry.');
  return { id: String(result.id) };
}

// ---------------------------------------------------------------------------
// Admission documents (private bucket: admission-documents)
// ---------------------------------------------------------------------------

const ALLOWED_DOC_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const ALLOWED_PASSPORT_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_DOC_BYTES = 5 * 1024 * 1024;

export async function uploadAdmissionDocument(
  file: File,
  kind: 'passport' | 'birth_cert' | 'prev_report' | 'transfer_cert' | 'payment_proof',
): Promise<string> {
  const allowed = kind === 'passport' ? ALLOWED_PASSPORT_TYPES : ALLOWED_DOC_TYPES;
  if (!allowed.includes(file.type)) {
    throw new Error(
      kind === 'passport'
        ? 'Passport photo must be a JPG, PNG or WebP image.'
        : 'Upload a JPG, PNG, WebP image or PDF document.',
    );
  }
  if (file.size > MAX_DOC_BYTES) {
    throw new Error('File must be smaller than 5 MB.');
  }
  const db = requireDb();
  const rawExt = file.name.split('.').pop()?.toLowerCase() || (file.type === 'application/pdf' ? 'pdf' : 'jpg');
  const safeExt = rawExt.replace(/[^a-z0-9]/g, '').slice(0, 5) || 'jpg';
  const id = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const path = `applications/${kind}-${id}.${safeExt}`;
  const { error } = await db.storage.from('admission-documents').upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  });
  if (error) throw new Error(`Could not upload ${kind.replace('_', ' ')}: ${error.message}`);
  return path;
}

export async function uploadStudentPassport(file: File): Promise<{ path: string; url: string }> {
  if (!ALLOWED_PASSPORT_TYPES.includes(file.type)) {
    throw new Error('Passport photo must be a JPG, PNG or WebP image.');
  }
  if (file.size > MAX_DOC_BYTES) {
    throw new Error('Passport photo must be smaller than 5 MB.');
  }
  const db = requireDb();
  const rawExt = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const safeExt = rawExt.replace(/[^a-z0-9]/g, '').slice(0, 5) || 'jpg';
  const id = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const path = `passports/passport-${id}.${safeExt}`;
  const { error } = await db.storage.from('student-passports').upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  });
  if (error) {
    // Fallback cleanly to private admission-documents bucket if student-passports migration isn't applied yet
    const fallbackPath = await uploadAdmissionDocument(file, 'passport');
    return { path: fallbackPath, url: '' };
  }
  const { data } = db.storage.from('student-passports').getPublicUrl(path);
  return { path, url: data.publicUrl };
}

export async function getAdmissionDocumentUrl(path: string, expiresInSeconds = 3600): Promise<string | null> {
  if (!path) return null;
  const db = requireDb();
  if (path.startsWith('passports/')) {
    const { data } = db.storage.from('student-passports').getPublicUrl(path);
    return data.publicUrl || null;
  }
  const { data, error } = await db.storage.from('admission-documents').createSignedUrl(path, expiresInSeconds);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

export async function approveAdmission(
  admissionId: string,
  classLevel?: string,
): Promise<{ admission_number: string; student: StudentRecord; already_approved: boolean }> {
  const db = requireDb();
  const { data, error } = await db.rpc('admin_approve_admission', {
    p_admission_id: admissionId,
    p_class_level: classLevel?.trim() || null,
  });
  if (error) throw new Error(error.message || 'Could not approve admission.');
  return data as { admission_number: string; student: StudentRecord; already_approved: boolean };
}

// ---------------------------------------------------------------------------
// Students & Teachers directories
// ---------------------------------------------------------------------------

export async function fetchStudentRecords(): Promise<StudentRecord[]> {
  const { data, error } = await requireDb()
    .from('students')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Could not load students: ${error.message}`);
  return (data ?? []) as StudentRecord[];
}

export async function createStudentRecord(params: {
  full_name: string;
  class_level: string;
  gender?: string;
  date_of_birth?: string | null;
  parent_name?: string;
  phone?: string;
  email?: string;
  admission_number?: string;
}): Promise<StudentRecord> {
  const { data, error } = await requireDb().rpc('admin_create_student', {
    p_full_name: params.full_name.trim(),
    p_class_level: params.class_level.trim(),
    p_gender: params.gender ?? '',
    p_date_of_birth: params.date_of_birth || null,
    p_parent_name: params.parent_name?.trim() ?? '',
    p_phone: params.phone?.trim() ?? '',
    p_email: params.email?.trim().toLowerCase() ?? '',
    p_admission_number: params.admission_number?.trim().toUpperCase() ?? '',
  });
  if (error) throw new Error(error.message || 'Could not add student.');
  return data as StudentRecord;
}

export async function updateStudentRecord(
  id: string,
  patch: Partial<{
    full_name: string;
    class_level: string;
    gender: string;
    date_of_birth: string | null;
    parent_name: string;
    phone: string;
    email: string;
    status: StudentStatus;
    profile_id: string | null;
  }>,
): Promise<StudentRecord> {
  const { data, error } = await requireDb()
    .from('students')
    .update(patch)
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(`Could not update student: ${error.message}`);
  return data as StudentRecord;
}

export async function deleteStudentRecord(id: string): Promise<void> {
  const { error } = await requireDb().from('students').delete().eq('id', id);
  if (error) throw new Error(`Could not delete student: ${error.message}`);
}

function normalizeTeacher(row: Record<string, unknown>): TeacherRecord {
  return {
    ...(row as unknown as TeacherRecord),
    career_level: Number(row.career_level ?? 2) || 2,
    career_step: Number(row.career_step ?? 1) || 1,
    appraisal_score: Number(row.appraisal_score ?? 0) || 0,
    duty_allowance: Number(row.duty_allowance ?? 0) || 0,
    uniform_fee_amount: Number(row.uniform_fee_amount ?? 15000),
    uniform_paid_amount: Number(row.uniform_paid_amount ?? 0),
    uniform_deduction_monthly: Number(row.uniform_deduction_monthly ?? 5000),
    uniform_status: (row.uniform_status as TeacherRecord['uniform_status']) || 'pending',
    workshop_completed: Boolean(row.workshop_completed),
    workshop_score: Number(row.workshop_score ?? 0) || 0,
  };
}

export async function fetchTeachers(): Promise<TeacherRecord[]> {
  const { data, error } = await requireDb()
    .from('teachers')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Could not load teachers: ${error.message}`);
  return (data ?? []).map((row) => normalizeTeacher(row as Record<string, unknown>));
}

export async function fetchMyTeacherProfile(): Promise<TeacherRecord | null> {
  const { data, error } = await requireDb().rpc('get_my_teacher_profile');
  if (error) throw new Error(error.message || 'Could not load your staff profile.');
  if (!data || !(data as Record<string, unknown>).id) return null;
  return normalizeTeacher(data as Record<string, unknown>);
}

export async function createTeacherRecord(params: {
  full_name: string;
  email?: string;
  phone?: string;
  subject?: string;
  class_level?: string;
  qualification?: string;
  staff_id?: string;
}): Promise<TeacherRecord> {
  const { data, error } = await requireDb().rpc('admin_create_teacher', {
    p_full_name: params.full_name.trim(),
    p_email: params.email?.trim().toLowerCase() ?? '',
    p_phone: params.phone?.trim() ?? '',
    p_subject: params.subject?.trim() ?? '',
    p_class_level: params.class_level?.trim() ?? '',
    p_qualification: params.qualification?.trim() ?? '',
    p_staff_id: params.staff_id?.trim().toUpperCase() ?? '',
  });
  if (error) throw new Error(error.message || 'Could not add teacher.');
  return normalizeTeacher(data as Record<string, unknown>);
}

export async function updateTeacherRecord(
  id: string,
  patch: Partial<{
    full_name: string;
    email: string;
    phone: string;
    subject: string;
    class_level: string;
    qualification: string;
    status: TeacherStatus;
    profile_id: string | null;
    bank_name: string;
    account_name: string;
    account_number: string;
    employment_date: string;
    home_address: string;
    date_of_birth: string | null;
    gender: string;
    next_of_kin: string;
    referee_name: string;
    referee_phone: string;
    career_level: number;
    career_step: number;
    trcn_number: string;
    trcn_registered: boolean;
    appraisal_score: number;
    duty_post: string;
    duty_allowance: number;
    uniform_fee_amount: number;
    uniform_deduction_monthly: number;
  }>,
): Promise<TeacherRecord> {
  const { data, error } = await requireDb()
    .from('teachers')
    .update(patch)
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(`Could not update teacher: ${error.message}`);
  return normalizeTeacher(data as Record<string, unknown>);
}

export async function deleteTeacherRecord(id: string): Promise<void> {
  const { error } = await requireDb().from('teachers').delete().eq('id', id);
  if (error) throw new Error(`Could not delete teacher: ${error.message}`);
}

// ---------------------------------------------------------------------------
// Fees & payment receipts (private bucket: payment-receipts)
// ---------------------------------------------------------------------------

export async function fetchFeeItems(includeInactive = false): Promise<FeeItem[]> {
  const db = requireDb();
  let query = db.from('fee_items').select('*').order('sort_order', { ascending: true }).order('title', { ascending: true });
  if (!includeInactive) query = query.eq('is_active', true);
  const { data, error } = await query;
  if (error) throw new Error(`Could not load fee schedule: ${error.message}`);
  return (data ?? []).map((row) => ({ ...row, amount: Number(row.amount ?? 0) })) as FeeItem[];
}

export async function saveFeeItem(
  input: Omit<FeeItem, 'id' | 'created_at' | 'updated_at'> & { id?: string },
): Promise<FeeItem> {
  const db = requireDb();
  if (input.id) {
    const { id, ...fields } = input;
    const { data, error } = await db.from('fee_items').update(fields).eq('id', id).select().single();
    if (error) throw new Error(`Could not update fee item: ${error.message}`);
    return { ...data, amount: Number(data.amount ?? 0) } as FeeItem;
  }
  const { data, error } = await db.from('fee_items').insert(input).select().single();
  if (error) throw new Error(`Could not create fee item: ${error.message}`);
  return { ...data, amount: Number(data.amount ?? 0) } as FeeItem;
}

export async function deleteFeeItem(id: string): Promise<void> {
  const { error } = await requireDb().from('fee_items').delete().eq('id', id);
  if (error) throw new Error(`Could not delete fee item: ${error.message}`);
}

export async function fetchFeeSettings(): Promise<FeeSettings> {
  const { data, error } = await requireDb().from('fee_settings').select('*').eq('id', 'main').maybeSingle();
  if (error) throw new Error(`Could not load payment instructions: ${error.message}`);
  if (!data) {
    return { id: 'main', bank_name: '', account_name: '', account_number: '', payment_instructions: '' };
  }
  return data as FeeSettings;
}

export async function saveFeeSettings(settings: Omit<FeeSettings, 'id' | 'updated_at'>): Promise<FeeSettings> {
  const { data, error } = await requireDb()
    .from('fee_settings')
    .upsert({ id: 'main', ...settings }, { onConflict: 'id' })
    .select()
    .single();
  if (error) throw new Error(`Could not save payment settings: ${error.message}`);
  return data as FeeSettings;
}

export async function uploadFeeReceipt(file: File): Promise<string> {
  if (!ALLOWED_DOC_TYPES.includes(file.type)) {
    throw new Error('Please upload a JPG, PNG, WebP image or PDF receipt.');
  }
  if (file.size > MAX_DOC_BYTES) {
    throw new Error('Receipt file must be smaller than 5 MB.');
  }
  const db = requireDb();
  const rawExt = file.name.split('.').pop()?.toLowerCase() || (file.type === 'application/pdf' ? 'pdf' : 'jpg');
  const safeExt = rawExt.replace(/[^a-z0-9]/g, '').slice(0, 5) || 'jpg';
  const id = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const path = `receipts/fee-${id}.${safeExt}`;
  const { error } = await db.storage.from('payment-receipts').upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  });
  if (error) throw new Error(`Could not upload receipt: ${error.message}`);
  return path;
}

export async function getFeeReceiptUrl(path: string, expiresInSeconds = 3600): Promise<string | null> {
  if (!path) return null;
  const { data, error } = await requireDb().storage.from('payment-receipts').createSignedUrl(path, expiresInSeconds);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

export async function submitFeePayment(payload: FeePaymentPayload): Promise<{ id: string; reference: string }> {
  const { data, error } = await requireDb().rpc('submit_fee_payment', { p_payload: payload });
  if (error) throw new Error(error.message || 'Could not submit your fee payment receipt.');
  const res = data as { id?: string; reference?: string } | null;
  if (!res?.id || !res?.reference) throw new Error('Could not submit your fee payment receipt.');
  return { id: String(res.id), reference: String(res.reference) };
}

export async function lookupFeeStatus(reference: string, phone: string): Promise<FeeStatusLookup> {
  const { data, error } = await requireDb().rpc('lookup_fee_status', {
    p_reference: reference.trim().toUpperCase(),
    p_phone: phone.trim(),
  });
  if (error) throw new Error(error.message || 'Could not find a matching payment.');
  const row = data as FeeStatusLookup;
  return { ...row, amount_paid: Number(row.amount_paid ?? 0) };
}

export async function fetchFeePayments(): Promise<FeePayment[]> {
  const { data, error } = await requireDb()
    .from('fee_payments')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Could not load fee payments: ${error.message}`);
  return (data ?? []).map((row) => ({ ...row, amount_paid: Number(row.amount_paid ?? 0) })) as FeePayment[];
}

export async function updateFeePaymentStatus(
  id: string,
  status: FeePaymentStatus,
  adminNote: string,
): Promise<FeePayment> {
  const patch: Record<string, unknown> = {
    status,
    admin_note: adminNote.trim(),
    verified_at: status === 'verified' ? new Date().toISOString() : null,
  };
  const { data, error } = await requireDb()
    .from('fee_payments')
    .update(patch)
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(`Could not update payment status: ${error.message}`);
  return { ...data, amount_paid: Number(data.amount_paid ?? 0) } as FeePayment;
}

export async function deleteFeePayment(id: string): Promise<void> {
  const { error } = await requireDb().from('fee_payments').delete().eq('id', id);
  if (error) throw new Error(`Could not delete payment record: ${error.message}`);
}

// ---------------------------------------------------------------------------
// Complaints & WhatsApp escalation
// ---------------------------------------------------------------------------

export async function submitComplaint(payload: ComplaintPayload): Promise<{ id: string }> {
  const { data, error } = await requireDb().rpc('submit_complaint', { p_payload: payload });
  if (error) throw new Error(error.message || 'Could not log complaint.');
  const res = data as { id?: string } | null;
  if (!res?.id) throw new Error('Could not log complaint.');
  return { id: String(res.id) };
}

export async function fetchComplaints(): Promise<ComplaintRecord[]> {
  const { data, error } = await requireDb()
    .from('complaints')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Could not load complaints: ${error.message}`);
  return (data ?? []) as ComplaintRecord[];
}

export async function updateComplaintStatus(id: string, status: ComplaintStatus): Promise<void> {
  const { error } = await requireDb().from('complaints').update({ status }).eq('id', id);
  if (error) throw new Error(`Could not update complaint: ${error.message}`);
}

export async function deleteComplaint(id: string): Promise<void> {
  const { error } = await requireDb().from('complaints').delete().eq('id', id);
  if (error) throw new Error(`Could not delete complaint: ${error.message}`);
}

// ---------------------------------------------------------------------------
// Online Timed Exam (5 core subjects)
// ---------------------------------------------------------------------------

export async function fetchExamSession(classLevel = '', perSubject = 5): Promise<ExamSessionData> {
  const { data, error } = await requireDb().rpc('get_exam_questions', {
    p_class_level: classLevel.trim(),
    p_per_subject: perSubject,
  });
  if (error) throw new Error(error.message || 'Could not load online exam questions.');
  return data as ExamSessionData;
}

export async function submitExamAttempt(payload: {
  student_name: string;
  admission_number?: string;
  class_level: string;
  session: string;
  term: string;
  duration_seconds: number;
  time_taken_seconds: number;
  question_ids: string[];
  answers: Record<string, ExamOption>;
}): Promise<ExamAttemptResult> {
  const { data, error } = await requireDb().rpc('submit_exam_attempt', { p_payload: payload });
  if (error) throw new Error(error.message || 'Could not grade your examination.');
  return data as ExamAttemptResult;
}

export async function fetchExamQuestions(): Promise<ExamQuestion[]> {
  const { data, error } = await requireDb()
    .from('exam_questions')
    .select('*')
    .order('subject', { ascending: true })
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Could not load exam questions: ${error.message}`);
  return (data ?? []) as ExamQuestion[];
}

export async function saveExamQuestion(
  input: Omit<ExamQuestion, 'id' | 'created_at'> & { id?: string },
): Promise<ExamQuestion> {
  const db = requireDb();
  if (input.id) {
    const { id, ...fields } = input;
    const { data, error } = await db.from('exam_questions').update(fields).eq('id', id).select().single();
    if (error) throw new Error(`Could not update exam question: ${error.message}`);
    return data as ExamQuestion;
  }
  const { data, error } = await db.from('exam_questions').insert(input).select().single();
  if (error) throw new Error(`Could not add exam question: ${error.message}`);
  return data as ExamQuestion;
}

export async function deleteExamQuestion(id: string): Promise<void> {
  const { error } = await requireDb().from('exam_questions').delete().eq('id', id);
  if (error) throw new Error(`Could not delete exam question: ${error.message}`);
}

export async function fetchExamAttempts(): Promise<ExamAttemptRecord[]> {
  const { data, error } = await requireDb()
    .from('exam_attempts')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Could not load exam attempts: ${error.message}`);
  return (data ?? []) as ExamAttemptRecord[];
}

// ---------------------------------------------------------------------------
// WAEC SSCE & BECE Registration
// ---------------------------------------------------------------------------

export async function submitWaecRegistration(
  payload: WaecRegistrationPayload,
): Promise<{ id: string; reference: string; exam_type: string; student_name: string; status: string }> {
  const { data, error } = await requireDb().rpc('submit_waec_registration', { p_payload: payload });
  if (error) throw new Error(error.message || 'Could not submit examination registration.');
  return data as { id: string; reference: string; exam_type: string; student_name: string; status: string };
}

export async function lookupWaecStatus(reference: string, phone: string): Promise<WaecStatusLookup> {
  const { data, error } = await requireDb().rpc('lookup_waec_status', {
    p_reference: reference.trim().toUpperCase(),
    p_phone: phone.trim(),
  });
  if (error) throw new Error(error.message || 'Could not find a matching WAEC / BECE registration.');
  return data as WaecStatusLookup;
}

export async function fetchWaecRegistrations(): Promise<WaecRegistration[]> {
  const { data, error } = await requireDb()
    .from('waec_registrations')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Could not load WAEC/BECE registrations: ${error.message}`);
  return (data ?? []).map((row) => ({
    ...row,
    subjects: Array.isArray(row.subjects) ? row.subjects : [],
  })) as WaecRegistration[];
}

export async function updateWaecRegistrationStatus(
  id: string,
  status: WaecStatus,
  adminNote: string,
): Promise<WaecRegistration> {
  const { data, error } = await requireDb()
    .from('waec_registrations')
    .update({ status, admin_note: adminNote.trim() })
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(`Could not update registration: ${error.message}`);
  return { ...data, subjects: Array.isArray(data.subjects) ? data.subjects : [] } as WaecRegistration;
}

export async function deleteWaecRegistration(id: string): Promise<void> {
  const { error } = await requireDb().from('waec_registrations').delete().eq('id', id);
  if (error) throw new Error(`Could not delete registration: ${error.message}`);
}

// ---------------------------------------------------------------------------
// Staff Employment Applications, Uniform Auto-Payments & Career Workshop
// ---------------------------------------------------------------------------

export async function submitStaffApplication(
  payload: StaffApplicationPayload,
): Promise<{ id: string; reference: string }> {
  const { data, error } = await requireDb().rpc('submit_staff_application', { p_payload: payload });
  if (error) throw new Error(error.message || 'Could not submit employment application.');
  return data as { id: string; reference: string };
}

export async function fetchStaffApplications(): Promise<StaffApplication[]> {
  const { data, error } = await requireDb()
    .from('staff_applications')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Could not load staff applications: ${error.message}`);
  return (data ?? []) as StaffApplication[];
}

export async function updateStaffApplicationStatus(
  id: string,
  status: StaffApplicationStatus,
  adminNote?: string,
): Promise<void> {
  const patch: Record<string, unknown> = { status };
  if (typeof adminNote === 'string') patch.admin_note = adminNote.trim();
  const { error } = await requireDb().from('staff_applications').update(patch).eq('id', id);
  if (error) throw new Error(`Could not update application: ${error.message}`);
}

export async function deleteStaffApplication(id: string): Promise<void> {
  const { error } = await requireDb().from('staff_applications').delete().eq('id', id);
  if (error) throw new Error(`Could not delete application: ${error.message}`);
}

export async function appointStaffApplication(params: {
  applicationId: string;
  careerLevel: number;
  careerStep: number;
  dutyPost: string;
  dutyAllowance: number;
  uniformFee: number;
  classLevel?: string;
}): Promise<{ teacher: TeacherRecord; already_appointed: boolean }> {
  const { data, error } = await requireDb().rpc('admin_appoint_staff_application', {
    p_application_id: params.applicationId,
    p_career_level: params.careerLevel,
    p_career_step: params.careerStep,
    p_duty_post: params.dutyPost,
    p_duty_allowance: params.dutyAllowance,
    p_uniform_fee: params.uniformFee,
    p_class_level: params.classLevel ?? '',
  });
  if (error) throw new Error(error.message || 'Could not appoint staff member.');
  const res = data as { teacher: Record<string, unknown>; already_appointed: boolean };
  return { teacher: normalizeTeacher(res.teacher), already_appointed: Boolean(res.already_appointed) };
}

export async function fetchUniformPayments(teacherId?: string): Promise<StaffUniformPayment[]> {
  const db = requireDb();
  let query = db.from('staff_uniform_payments').select('*').order('created_at', { ascending: false });
  if (teacherId) query = query.eq('teacher_id', teacherId);
  const { data, error } = await query;
  if (error) throw new Error(`Could not load uniform payment ledger: ${error.message}`);
  return (data ?? []).map((row) => ({ ...row, amount: Number(row.amount ?? 0) })) as StaffUniformPayment[];
}

export async function recordUniformDeduction(params: {
  teacherId: string;
  amount?: number;
  method?: UniformPaymentMethod;
  periodLabel?: string;
  note?: string;
}): Promise<{ payment: StaffUniformPayment; teacher: TeacherRecord }> {
  const { data, error } = await requireDb().rpc('admin_record_uniform_deduction', {
    p_teacher_id: params.teacherId,
    p_amount: params.amount && params.amount > 0 ? params.amount : null,
    p_method: params.method ?? 'auto_salary_deduction',
    p_period_label: params.periodLabel ?? '',
    p_note: params.note ?? '',
  });
  if (error) throw new Error(error.message || 'Could not record uniform deduction.');
  const res = data as { payment: Record<string, unknown>; teacher: Record<string, unknown> };
  return {
    payment: { ...(res.payment as unknown as StaffUniformPayment), amount: Number(res.payment.amount ?? 0) },
    teacher: normalizeTeacher(res.teacher),
  };
}

export async function fetchWorkshopCompletions(teacherId?: string): Promise<StaffWorkshopCompletion[]> {
  const db = requireDb();
  let query = db.from('staff_workshop_completions').select('*').order('completed_at', { ascending: false });
  if (teacherId) query = query.eq('teacher_id', teacherId);
  const { data, error } = await query;
  if (error) throw new Error(`Could not load workshop records: ${error.message}`);
  return (data ?? []).map((row) => ({ ...row, score: Number(row.score ?? 0) })) as StaffWorkshopCompletion[];
}

export async function completeStaffWorkshop(
  score: number,
  modulesCompleted = 6,
): Promise<{ completion: StaffWorkshopCompletion; teacher: TeacherRecord; passed: boolean }> {
  const { data, error } = await requireDb().rpc('complete_staff_workshop', {
    p_score: score,
    p_modules_completed: modulesCompleted,
  });
  if (error) throw new Error(error.message || 'Could not save workshop completion.');
  const res = data as { completion: Record<string, unknown>; teacher: Record<string, unknown>; passed: boolean };
  return {
    completion: { ...(res.completion as unknown as StaffWorkshopCompletion), score: Number(res.completion.score ?? 0) },
    teacher: normalizeTeacher(res.teacher),
    passed: Boolean(res.passed),
  };
}

export async function promoteTeacherStep(teacherId: string): Promise<TeacherRecord> {
  const { data, error } = await requireDb().rpc('admin_promote_teacher_step', {
    p_teacher_id: teacherId,
  });
  if (error) throw new Error(error.message || 'Could not grant step increment.');
  return normalizeTeacher(data as Record<string, unknown>);
}
