import type {
  AdmissionPayload,
  Assignment,
  AttendanceInput,
  AttendanceRecord,
  DirectMessage,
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
  StudentSummary,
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
  student: { admission_number: string; student_name: string; class_level: string };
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

function makePinCode(type: PinType, existing: string[]): string {
  const prefix = type === 'admission' ? 'ADM' : 'RES';
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const code = `FZAD-${prefix}-${randomBlock(4)}-${randomBlock(4)}`;
    if (!existing.includes(code)) return code;
  }
  return `FZAD-${prefix}-${randomBlock(4)}-${randomBlock(4)}-${Date.now().toString(36).slice(-3).toUpperCase()}`;
}

export async function generatePins(params: {
  type: PinType;
  quantity: number;
  expiresAt: string;
  studentEmail?: string;
}): Promise<IssuedPin[]> {
  const quantity = Math.max(1, Math.min(20, Math.floor(params.quantity)));
  const existing = await fetchPins();
  const codes = existing.map((pin) => pin.code.toUpperCase());
  const created: IssuedPin[] = [];
  for (let i = 0; i < quantity; i += 1) {
    const code = makePinCode(params.type, codes);
    codes.push(code);
    created.push({
      id: newId('pin'),
      code,
      type: params.type,
      status: 'active',
      expires_at: params.expiresAt,
      student_email: params.studentEmail?.trim() || '',
      order_id: null,
      used_at: null,
      created_at: new Date().toISOString(),
    });
  }
  const db = requireDb();
  const { data, error } = await db.from('issued_pins').insert(created).select();
  if (error) throw new Error(`Could not generate PIN codes: ${error.message}`);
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

export async function confirmPinOrder(orderId: string): Promise<IssuedPin> {
  const orders = await fetchPinOrders();
  const order = orders.find((item) => item.id === orderId);
  if (!order) throw new Error('PIN order not found.');
  if (order.status === 'paid' && order.pin_code) throw new Error('This order has already been confirmed.');
  const existing = await fetchPins();
  const pinId = newId('pin');
  const code = makePinCode(
    order.pin_type,
    existing.map((item) => item.code),
  );
  const expiresAt = `${new Date().getFullYear() + 1}-12-31`;
  const db = requireDb();
  const { data: pinData, error: pinError } = await db
    .from('issued_pins')
    .insert({
      id: pinId,
      code,
      type: order.pin_type,
      status: 'active',
      expires_at: expiresAt,
      student_email: order.email,
      order_id: order.id,
    })
    .select()
    .single();
  if (pinError) throw new Error(`Could not generate the PIN: ${pinError.message}`);
  const { error: orderError } = await db
    .from('pin_orders')
    .update({ status: 'paid', pin_code: code, paid_at: new Date().toISOString() })
    .eq('id', orderId);
  if (orderError) throw new Error(`Could not update the order: ${orderError.message}`);
  return pinData as IssuedPin;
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
  const results = await fetchResults();
  const seen = new Map<string, StudentSummary>();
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
