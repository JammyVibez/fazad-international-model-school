import seedSchool from '../data/seedSchool.json';
import type {
  Admission,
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
import { DEMO_KEYS, demoId, getDemoProfiles, getDemoSession, initDemoStore, readDemo, writeDemo } from './demoStore';
import { mapRole } from './roles';
import { isSupabaseConfigured, supabase } from './supabase';

const seed = seedSchool as unknown as {
  notices: Notice[];
  resources: LearningResource[];
  assignments: Assignment[];
  results: ResultRow[];
  pins: IssuedPin[];
  pinOrders: PinOrder[];
  products: Product[];
  orders: StoreOrder[];
  attendance: AttendanceRecord[];
  directMessages: DirectMessage[];
};

function requireDb() {
  if (!supabase) throw new Error('Supabase is not configured.');
  return supabase;
}

function demo<T>(key: string, fallback: T): T {
  initDemoStore();
  return readDemo<T>(key, fallback);
}

function requireDemoAdmin(): void {
  const session = getDemoSession();
  if (session?.role !== 'admin') {
    throw new Error('Only an administrator can generate or manage PIN codes.');
  }
}

// ---------------------------------------------------------------------------
// Noticeboard
// ---------------------------------------------------------------------------

export type NoticeInput = Omit<Notice, 'id' | 'created_at'> & { id?: string };

export async function fetchNotices(includeUnpublished = false): Promise<Notice[]> {
  if (!isSupabaseConfigured || !supabase) {
    const rows = demo<Notice[]>(DEMO_KEYS.notices, seed.notices);
    return [...rows].sort((a, b) => b.published_at.localeCompare(a.published_at));
  }
  let query = supabase.from('notices').select('*').order('published_at', { ascending: false });
  if (!includeUnpublished) query = query.eq('is_published', true);
  const { data, error } = await query;
  if (error) throw new Error(`Could not load notices: ${error.message}`);
  return (data ?? []) as Notice[];
}

export async function saveNotice(input: NoticeInput): Promise<Notice> {
  if (!isSupabaseConfigured || !supabase) {
    const rows = demo<Notice[]>(DEMO_KEYS.notices, seed.notices);
    if (input.id) {
      const index = rows.findIndex((row) => row.id === input.id);
      if (index === -1) throw new Error('Notice not found.');
      rows[index] = { ...rows[index], ...input, id: input.id };
      writeDemo(DEMO_KEYS.notices, rows);
      return rows[index];
    }
    const created: Notice = { ...input, id: demoId('n'), created_at: new Date().toISOString() };
    writeDemo(DEMO_KEYS.notices, [created, ...rows]);
    return created;
  }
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
  if (!isSupabaseConfigured || !supabase) {
    const rows = demo<Notice[]>(DEMO_KEYS.notices, seed.notices);
    writeDemo(
      DEMO_KEYS.notices,
      rows.filter((row) => row.id !== id),
    );
    return;
  }
  const { error } = await requireDb().from('notices').delete().eq('id', id);
  if (error) throw new Error(`Could not delete notice: ${error.message}`);
}

// ---------------------------------------------------------------------------
// E-learning
// ---------------------------------------------------------------------------

export type ResourceInput = Omit<LearningResource, 'id' | 'created_at'> & { id?: string };
export type AssignmentInput = Omit<Assignment, 'id' | 'created_at'> & { id?: string };

export async function fetchResources(): Promise<LearningResource[]> {
  if (!isSupabaseConfigured || !supabase) return demo<LearningResource[]>(DEMO_KEYS.resources, seed.resources);
  const { data, error } = await supabase
    .from('learning_resources')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Could not load learning resources: ${error.message}`);
  return (data ?? []) as LearningResource[];
}

export async function saveResource(input: ResourceInput): Promise<LearningResource> {
  if (!isSupabaseConfigured || !supabase) {
    const rows = demo<LearningResource[]>(DEMO_KEYS.resources, seed.resources);
    if (input.id) {
      const index = rows.findIndex((row) => row.id === input.id);
      if (index === -1) throw new Error('Resource not found.');
      rows[index] = { ...rows[index], ...input, id: input.id };
      writeDemo(DEMO_KEYS.resources, rows);
      return rows[index];
    }
    const created: LearningResource = { ...input, id: demoId('r'), created_at: new Date().toISOString() };
    writeDemo(DEMO_KEYS.resources, [created, ...rows]);
    return created;
  }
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
  if (!isSupabaseConfigured || !supabase) {
    const rows = demo<LearningResource[]>(DEMO_KEYS.resources, seed.resources);
    writeDemo(
      DEMO_KEYS.resources,
      rows.filter((row) => row.id !== id),
    );
    return;
  }
  const { error } = await requireDb().from('learning_resources').delete().eq('id', id);
  if (error) throw new Error(`Could not delete resource: ${error.message}`);
}

export async function fetchAssignments(): Promise<Assignment[]> {
  if (!isSupabaseConfigured || !supabase) return demo<Assignment[]>(DEMO_KEYS.assignments, seed.assignments);
  const { data, error } = await supabase
    .from('assignments')
    .select('*')
    .order('due_date', { ascending: true });
  if (error) throw new Error(`Could not load assignments: ${error.message}`);
  return (data ?? []) as Assignment[];
}

export async function saveAssignment(input: AssignmentInput): Promise<Assignment> {
  if (!isSupabaseConfigured || !supabase) {
    const rows = demo<Assignment[]>(DEMO_KEYS.assignments, seed.assignments);
    if (input.id) {
      const index = rows.findIndex((row) => row.id === input.id);
      if (index === -1) throw new Error('Assignment not found.');
      rows[index] = { ...rows[index], ...input, id: input.id };
      writeDemo(DEMO_KEYS.assignments, rows);
      return rows[index];
    }
    const created: Assignment = { ...input, id: demoId('a'), created_at: new Date().toISOString() };
    writeDemo(DEMO_KEYS.assignments, [created, ...rows]);
    return created;
  }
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
  if (!isSupabaseConfigured || !supabase) {
    const rows = demo<Assignment[]>(DEMO_KEYS.assignments, seed.assignments);
    writeDemo(
      DEMO_KEYS.assignments,
      rows.filter((row) => row.id !== id),
    );
    return;
  }
  const { error } = await requireDb().from('assignments').delete().eq('id', id);
  if (error) throw new Error(`Could not delete assignment: ${error.message}`);
}

// ---------------------------------------------------------------------------
// Results and result checker
// ---------------------------------------------------------------------------

export async function fetchResults(): Promise<ResultRow[]> {
  if (!isSupabaseConfigured || !supabase) return demo<ResultRow[]>(DEMO_KEYS.results, seed.results);
  const { data, error } = await supabase
    .from('results')
    .select('*')
    .order('class_level', { ascending: true })
    .order('student_name', { ascending: true });
  if (error) throw new Error(`Could not load results: ${error.message}`);
  return (data ?? []) as ResultRow[];
}

export async function saveResult(input: ResultInput): Promise<ResultRow> {
  if (!isSupabaseConfigured || !supabase) {
    const rows = demo<ResultRow[]>(DEMO_KEYS.results, seed.results);
    if (input.id) {
      const index = rows.findIndex((row) => row.id === input.id);
      if (index === -1) throw new Error('Result row not found.');
      rows[index] = { ...rows[index], ...input, id: input.id };
      writeDemo(DEMO_KEYS.results, rows);
      return rows[index];
    }
    const duplicate = rows.find(
      (row) =>
        row.admission_number === input.admission_number &&
        row.session === input.session &&
        row.term === input.term &&
        row.subject.toLowerCase() === input.subject.toLowerCase(),
    );
    if (duplicate) throw new Error('A result already exists for this student, subject, session and term.');
    const created: ResultRow = { ...input, id: demoId('res'), created_at: new Date().toISOString() };
    writeDemo(DEMO_KEYS.results, [...rows, created]);
    return created;
  }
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
  if (!isSupabaseConfigured || !supabase) {
    const rows = demo<ResultRow[]>(DEMO_KEYS.results, seed.results);
    writeDemo(
      DEMO_KEYS.results,
      rows.filter((row) => row.id !== id),
    );
    return;
  }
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
  if (!isSupabaseConfigured || !supabase) {
    const pins = demo<IssuedPin[]>(DEMO_KEYS.pins, seed.pins);
    const found = pins.find((item) => item.code.toUpperCase() === code && item.type === 'result');
    if (!found) throw new Error('This result PIN is not valid. Check the code and try again.');
    if (found.status === 'used') throw new Error('This result PIN has already been used.');
    if (found.status === 'revoked') throw new Error('This result PIN has been revoked. Contact the school office.');
    if (found.status === 'expired' || new Date(`${found.expires_at}T23:59:59`).getTime() < Date.now()) {
      throw new Error('This result PIN has expired. Contact the school office.');
    }
    return { code: found.code, expires_at: found.expires_at };
  }
  const { data, error } = await supabase.rpc('validate_result_pin', { p_pin: code });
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

  if (!isSupabaseConfigured || !supabase) {
    const pins = demo<IssuedPin[]>(DEMO_KEYS.pins, seed.pins);
    const index = pins.findIndex((item) => item.code.toUpperCase() === code && item.type === 'result');
    if (index === -1) throw new Error('This result PIN is not valid. Check the code and try again.');
    const found = pins[index];
    const expired = new Date(`${found.expires_at}T23:59:59`).getTime() < Date.now();
    if (found.status === 'used') throw new Error('This result PIN has already been used.');
    if (found.status === 'revoked') throw new Error('This result PIN has been revoked. Contact the school office.');
    if (found.status === 'expired' || expired) throw new Error('This result PIN has expired. Contact the school office.');

    const results = demo<ResultRow[]>(DEMO_KEYS.results, seed.results);
    const studentRows = results
      .filter(
        (row) =>
          row.admission_number.toUpperCase().replace(/\s+/g, '') === admission &&
          row.session === session &&
          row.term === term,
      )
      .sort((a, b) => a.subject.localeCompare(b.subject));
    if (studentRows.length === 0) {
      throw new Error('No results were found for these details. Check the admission number, session and term.');
    }
    const classRows = results.filter(
      (row) => row.class_level === studentRows[0].class_level && row.session === session && row.term === term,
    );
    pins[index] = { ...found, status: 'used', used_at: new Date().toISOString() };
    writeDemo(DEMO_KEYS.pins, pins);
    return {
      student: {
        admission_number: studentRows[0].admission_number,
        student_name: studentRows[0].student_name,
        class_level: studentRows[0].class_level,
      },
      session,
      term,
      rows: studentRows,
      class_rows: classRows,
    };
  }

  const { data, error } = await supabase.rpc('check_result_with_pin', {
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
  if (!isSupabaseConfigured || !supabase) {
    requireDemoAdmin();
    return demo<IssuedPin[]>(DEMO_KEYS.pins, seed.pins);
  }
  const { data, error } = await supabase.from('issued_pins').select('*').order('created_at', { ascending: false });
  if (error) throw new Error(`Could not load PIN codes: ${error.message}`);
  return (data ?? []) as IssuedPin[];
}

export async function fetchPinOrders(): Promise<PinOrder[]> {
  if (!isSupabaseConfigured || !supabase) {
    requireDemoAdmin();
    return demo<PinOrder[]>(DEMO_KEYS.pinOrders, seed.pinOrders);
  }
  const { data, error } = await supabase.from('pin_orders').select('*').order('created_at', { ascending: false });
  if (error) throw new Error(`Could not load PIN orders: ${error.message}`);
  return (data ?? []) as PinOrder[];
}

const PIN_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomBlock(length: number): string {
  let result = '';
  for (let i = 0; i < length; i += 1) result += PIN_CHARS[Math.floor(Math.random() * PIN_CHARS.length)];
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
  if (!isSupabaseConfigured || !supabase) requireDemoAdmin();
  const quantity = Math.max(1, Math.min(20, Math.floor(params.quantity)));
  const existing = await fetchPins();
  const codes = existing.map((pin) => pin.code.toUpperCase());
  const created: IssuedPin[] = [];
  for (let i = 0; i < quantity; i += 1) {
    const code = makePinCode(params.type, codes);
    codes.push(code);
    created.push({
      id: demoId('pin'),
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
  if (!isSupabaseConfigured || !supabase) {
    const rows = demo<IssuedPin[]>(DEMO_KEYS.pins, seed.pins);
    writeDemo(DEMO_KEYS.pins, [...created, ...rows]);
    return created;
  }
  const db = requireDb();
  const { data, error } = await db.from('issued_pins').insert(created).select();
  if (error) throw new Error(`Could not generate PIN codes: ${error.message}`);
  return (data ?? []) as IssuedPin[];
}

export async function revokePin(id: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    requireDemoAdmin();
    const rows = demo<IssuedPin[]>(DEMO_KEYS.pins, seed.pins);
    writeDemo(
      DEMO_KEYS.pins,
      rows.map((row) => (row.id === id ? { ...row, status: 'revoked' } : row)),
    );
    return;
  }
  const { error } = await requireDb().from('issued_pins').update({ status: 'revoked' }).eq('id', id);
  if (error) throw new Error(`Could not revoke PIN: ${error.message}`);
}

export async function createPinOrder(params: {
  fullName: string;
  email: string;
  phone: string;
  pinType: PinType;
}): Promise<PinOrder> {
  const order: PinOrder = {
    id: demoId('po'),
    reference: `FZ-PIN-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
    full_name: params.fullName.trim(),
    email: params.email.trim().toLowerCase(),
    phone: params.phone.trim(),
    pin_type: params.pinType,
    amount: 0,
    status: 'pending',
    pin_code: null,
    created_at: new Date().toISOString(),
    paid_at: null,
  };
  if (!isSupabaseConfigured || !supabase) {
    const rows = demo<PinOrder[]>(DEMO_KEYS.pinOrders, seed.pinOrders);
    writeDemo(DEMO_KEYS.pinOrders, [order, ...rows]);
    return order;
  }
  const db = requireDb();
  const { data, error } = await db
    .from('pin_orders')
    .insert({
      id: order.id,
      reference: order.reference,
      full_name: order.full_name,
      email: order.email,
      phone: order.phone,
      pin_type: order.pin_type,
      amount: 0,
      status: 'pending',
    })
    .select()
    .single();
  if (error) throw new Error(`Could not submit your PIN request: ${error.message}`);
  return data as PinOrder;
}

export async function confirmPinOrder(orderId: string): Promise<IssuedPin> {
  if (!isSupabaseConfigured || !supabase) requireDemoAdmin();
  const orders = await fetchPinOrders();
  const order = orders.find((item) => item.id === orderId);
  if (!order) throw new Error('PIN order not found.');
  if (order.status === 'paid' && order.pin_code) throw new Error('This order has already been confirmed.');
  const existing = await fetchPins();
  const pin: IssuedPin = {
    id: demoId('pin'),
    code: makePinCode(
      order.pin_type,
      existing.map((item) => item.code),
    ),
    type: order.pin_type,
    status: 'active',
    expires_at: `${new Date().getFullYear() + 1}-12-31`,
    student_email: order.email,
    order_id: order.id,
    used_at: null,
    created_at: new Date().toISOString(),
  };
  if (!isSupabaseConfigured || !supabase) {
    const pins = demo<IssuedPin[]>(DEMO_KEYS.pins, seed.pins);
    writeDemo(DEMO_KEYS.pins, [pin, ...pins]);
    const storedOrders = demo<PinOrder[]>(DEMO_KEYS.pinOrders, seed.pinOrders);
    writeDemo(
      DEMO_KEYS.pinOrders,
      storedOrders.map((row) =>
        row.id === orderId
          ? { ...row, status: 'paid', pin_code: pin.code, paid_at: new Date().toISOString() }
          : row,
      ),
    );
    return pin;
  }
  const db = requireDb();
  const { error: pinError } = await db.from('issued_pins').insert({
    id: pin.id,
    code: pin.code,
    type: pin.type,
    status: 'active',
    expires_at: pin.expires_at,
    student_email: pin.student_email,
    order_id: order.id,
  });
  if (pinError) throw new Error(`Could not generate the PIN: ${pinError.message}`);
  const { error: orderError } = await db
    .from('pin_orders')
    .update({ status: 'paid', pin_code: pin.code, paid_at: new Date().toISOString() })
    .eq('id', orderId);
  if (orderError) throw new Error(`Could not update the order: ${orderError.message}`);
  return pin;
}

export async function cancelPinOrder(orderId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    requireDemoAdmin();
    const rows = demo<PinOrder[]>(DEMO_KEYS.pinOrders, seed.pinOrders);
    writeDemo(
      DEMO_KEYS.pinOrders,
      rows.map((row) => (row.id === orderId ? { ...row, status: 'cancelled' } : row)),
    );
    return;
  }
  const { error } = await requireDb().from('pin_orders').update({ status: 'cancelled' }).eq('id', orderId);
  if (error) throw new Error(`Could not cancel the order: ${error.message}`);
}

// ---------------------------------------------------------------------------
// Marketplace
// ---------------------------------------------------------------------------

export type ProductInput = Omit<Product, 'id'> & { id?: string };

export async function fetchProducts(includeInactive = false): Promise<Product[]> {
  if (!isSupabaseConfigured || !supabase) {
    const rows = demo<Product[]>(DEMO_KEYS.products, seed.products);
    return includeInactive ? rows : rows.filter((row) => row.is_active);
  }
  let query = supabase.from('products').select('*').order('name', { ascending: true });
  if (!includeInactive) query = query.eq('is_active', true);
  const { data, error } = await query;
  if (error) throw new Error(`Could not load the school store: ${error.message}`);
  return (data ?? []) as Product[];
}

export async function saveProduct(input: ProductInput): Promise<Product> {
  if (!isSupabaseConfigured || !supabase) {
    const rows = demo<Product[]>(DEMO_KEYS.products, seed.products);
    if (input.id) {
      const index = rows.findIndex((row) => row.id === input.id);
      if (index === -1) throw new Error('Product not found.');
      rows[index] = { ...rows[index], ...input, id: input.id };
      writeDemo(DEMO_KEYS.products, rows);
      return rows[index];
    }
    const created: Product = { ...input, id: demoId('prod') };
    writeDemo(DEMO_KEYS.products, [...rows, created]);
    return created;
  }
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
  if (!isSupabaseConfigured || !supabase) {
    const rows = demo<Product[]>(DEMO_KEYS.products, seed.products);
    writeDemo(
      DEMO_KEYS.products,
      rows.filter((row) => row.id !== id),
    );
    return;
  }
  const { error } = await requireDb().from('products').delete().eq('id', id);
  if (error) throw new Error(`Could not delete product: ${error.message}`);
}

export async function fetchStoreOrders(): Promise<StoreOrder[]> {
  if (!isSupabaseConfigured || !supabase) return demo<StoreOrder[]>(DEMO_KEYS.orders, seed.orders);
  const { data, error } = await supabase.from('store_orders').select('*').order('created_at', { ascending: false });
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
  const order: StoreOrder = {
    id: demoId('ord'),
    reference: `FZ-STORE-${Math.floor(1000 + Math.random() * 9000)}`,
    customer_name: params.customerName.trim(),
    phone: params.phone.trim(),
    email: params.email.trim().toLowerCase(),
    items: params.items,
    total,
    note: params.note.trim(),
    status: 'pending',
    created_at: new Date().toISOString(),
  };
  if (!isSupabaseConfigured || !supabase) {
    const rows = demo<StoreOrder[]>(DEMO_KEYS.orders, seed.orders);
    writeDemo(DEMO_KEYS.orders, [order, ...rows]);
    return order;
  }
  const { data, error } = await requireDb()
    .from('store_orders')
    .insert({
      id: order.id,
      reference: order.reference,
      customer_name: order.customer_name,
      phone: order.phone,
      email: order.email,
      items: order.items,
      total: order.total,
      note: order.note,
      status: 'pending',
    })
    .select()
    .single();
  if (error) throw new Error(`Could not submit your reservation: ${error.message}`);
  return data as StoreOrder;
}

export async function updateStoreOrderStatus(id: string, status: StoreOrderStatus): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const rows = demo<StoreOrder[]>(DEMO_KEYS.orders, seed.orders);
    writeDemo(
      DEMO_KEYS.orders,
      rows.map((row) => (row.id === id ? { ...row, status } : row)),
    );
    return;
  }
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
  if (!isSupabaseConfigured || !supabase) {
    return demo<AttendanceRecord[]>(DEMO_KEYS.attendance, seed.attendance);
  }
  const { data, error } = await supabase
    .from('attendance')
    .select('*')
    .order('date', { ascending: false })
    .order('student_name', { ascending: true });
  if (error) throw new Error(`Could not load attendance: ${error.message}`);
  return (data ?? []) as AttendanceRecord[];
}

export async function saveAttendance(inputs: AttendanceInput[]): Promise<void> {
  if (inputs.length === 0) return;
  if (!isSupabaseConfigured || !supabase) {
    const rows = demo<AttendanceRecord[]>(DEMO_KEYS.attendance, seed.attendance);
    const next = [...rows];
    for (const input of inputs) {
      const index = next.findIndex(
        (row) =>
          row.admission_number.toUpperCase().replace(/\s+/g, '') ===
            input.admission_number.toUpperCase().replace(/\s+/g, '') && row.date === input.date,
      );
      if (index >= 0) {
        next[index] = { ...next[index], ...input, id: next[index].id };
      } else {
        next.push({ ...input, id: input.id ?? demoId('att'), created_at: new Date().toISOString() });
      }
    }
    writeDemo(DEMO_KEYS.attendance, next);
    return;
  }
  const db = requireDb();
  const rows = inputs.map((input) => ({
    admission_number: input.admission_number,
    student_name: input.student_name,
    class_level: input.class_level,
    date: input.date,
    status: input.status,
    marked_by: input.marked_by,
  }));
  const { error } = await db.from('attendance').upsert(rows, { onConflict: 'admission_number,date' });
  if (error) throw new Error(`Could not save attendance: ${error.message}`);
}

export async function fetchDirectory(): Promise<Profile[]> {
  if (!isSupabaseConfigured || !supabase) {
    initDemoStore();
    return getDemoProfiles();
  }
  const { data, error } = await supabase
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
  if (!isSupabaseConfigured || !supabase) {
    const rows = demo<DirectMessage[]>(DEMO_KEYS.directMessages, seed.directMessages);
    return rows
      .filter((row) => row.sender_id === userId || row.recipient_id === userId)
      .sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''));
  }
  const { data, error } = await supabase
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
  const message: DirectMessage = {
    id: demoId('dm'),
    sender_id: params.senderId,
    sender_name: params.senderName,
    sender_role: params.senderRole,
    recipient_id: params.recipientId,
    recipient_name: params.recipientName,
    subject: params.subject.trim(),
    body: params.body.trim(),
    is_read: false,
    created_at: new Date().toISOString(),
  };
  if (!isSupabaseConfigured || !supabase) {
    const rows = demo<DirectMessage[]>(DEMO_KEYS.directMessages, seed.directMessages);
    writeDemo(DEMO_KEYS.directMessages, [message, ...rows]);
    return message;
  }
  const { data, error } = await requireDb()
    .from('direct_messages')
    .insert({
      id: message.id,
      sender_id: message.sender_id,
      sender_name: message.sender_name,
      sender_role: message.sender_role,
      recipient_id: message.recipient_id,
      recipient_name: message.recipient_name,
      subject: message.subject,
      body: message.body,
      is_read: false,
    })
    .select()
    .single();
  if (error) throw new Error(`Could not send message: ${error.message}`);
  return data as DirectMessage;
}

export async function markDirectMessageRead(id: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const rows = demo<DirectMessage[]>(DEMO_KEYS.directMessages, seed.directMessages);
    writeDemo(
      DEMO_KEYS.directMessages,
      rows.map((row) => (row.id === id ? { ...row, is_read: true } : row)),
    );
    return;
  }
  const { error } = await requireDb().from('direct_messages').update({ is_read: true }).eq('id', id);
  if (error) throw new Error(`Could not update message: ${error.message}`);
}

export async function validateAdmissionPin(pin: string): Promise<{ code: string; expires_at: string }> {
  const code = pin.trim().toUpperCase();
  if (!code) throw new Error('Enter your admission PIN.');
  if (!isSupabaseConfigured || !supabase) {
    const pins = demo<IssuedPin[]>(DEMO_KEYS.pins, seed.pins);
    const found = pins.find((item) => item.code.toUpperCase() === code && item.type === 'admission');
    if (!found) throw new Error('This admission PIN is not valid. Check the code and try again.');
    if (found.status === 'used') throw new Error('This admission PIN has already been used.');
    if (found.status === 'revoked') throw new Error('This admission PIN has been revoked. Contact the school office.');
    if (found.status === 'expired' || new Date(`${found.expires_at}T23:59:59`).getTime() < Date.now()) {
      throw new Error('This admission PIN has expired. Contact the school office.');
    }
    return { code: found.code, expires_at: found.expires_at };
  }
  const { data, error } = await supabase.rpc('validate_admission_pin', { p_pin: code });
  if (error) throw new Error(error.message || 'This admission PIN is not valid.');
  const payload = data as { code: string; expires_at: string } | null;
  if (!payload?.code) throw new Error('This admission PIN is not valid.');
  return payload;
}

export async function submitAdmissionWithPin(payload: AdmissionPayload, pin: string): Promise<{ id: string }> {
  const code = pin.trim().toUpperCase();
  if (!code) throw new Error('An admission PIN is required.');
  if (!isSupabaseConfigured || !supabase) {
    await validateAdmissionPin(code);
    const pins = demo<IssuedPin[]>(DEMO_KEYS.pins, seed.pins);
    const index = pins.findIndex((item) => item.code.toUpperCase() === code && item.type === 'admission');
    const rows = demo<Admission[]>(DEMO_KEYS.admissions, []);
    const id = `FZ-${Date.now().toString(36).toUpperCase()}`;
    const created: Admission = {
      ...payload,
      id,
      pin_code: pins[index].code,
      status: 'new',
      created_at: new Date().toISOString(),
    };
    pins[index] = { ...pins[index], status: 'used', used_at: new Date().toISOString() };
    writeDemo(DEMO_KEYS.pins, pins);
    writeDemo(DEMO_KEYS.admissions, [created, ...rows]);
    return { id };
  }
  const { data, error } = await supabase.rpc('submit_admission_with_pin', {
    p_pin: code,
    p_payload: payload,
  });
  if (error) throw new Error(error.message || 'Could not submit your admission enquiry.');
  const result = data as { id?: string } | null;
  if (!result?.id) throw new Error('Could not submit your admission enquiry.');
  return { id: String(result.id) };
}
