import defaults from '../data/defaults.json';
import type {
  Admission,
  AdmissionPayload,
  AdmissionStatus,
  ContactMessage,
  ContactPayload,
  GalleryItem,
  Post,
  Profile,
  Role,
  SiteContent,
} from '../types';
import { mapRole } from './roles';
import { supabase } from './supabase';
import { getErrorMessage } from './utils';

const defaultContent = defaults as unknown as SiteContent;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function mergeDeep<T>(base: T, override: unknown): T {
  if (override === undefined || override === null) return base;
  if (Array.isArray(base) || Array.isArray(override)) return override as T;
  if (isPlainObject(base) && isPlainObject(override)) {
    const result: Record<string, unknown> = { ...base };
    for (const key of Object.keys(override)) {
      result[key] = mergeDeep((base as Record<string, unknown>)[key], override[key]);
    }
    return result as T;
  }
  return override as T;
}

function requireSupabase() {
  if (!supabase) throw new Error('Supabase is not configured. Check your environment settings.');
  return supabase;
}

// ---------------------------------------------------------------------------
// Site content
// ---------------------------------------------------------------------------

export async function fetchContent(): Promise<SiteContent> {
  const db = requireSupabase();
  const { data, error } = await db.from('site_content').select('data').eq('id', 'main').maybeSingle();
  if (error) throw new Error(`Could not load website content: ${error.message}`);
  if (!data?.data) return defaultContent;
  return mergeDeep(defaultContent, data.data);
}

export async function saveContent(content: SiteContent): Promise<SiteContent> {
  const db = requireSupabase();
  const { error } = await db
    .from('site_content')
    .upsert({ id: 'main', data: content, updated_at: new Date().toISOString() }, { onConflict: 'id' });
  if (error) throw new Error(`Could not save content: ${error.message}`);
  return content;
}

// ---------------------------------------------------------------------------
// Gallery
// ---------------------------------------------------------------------------

export async function fetchGallery(includeUnpublished = false): Promise<GalleryItem[]> {
  const db = requireSupabase();
  const base = db
    .from('gallery_items')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });
  const { data, error } = includeUnpublished ? await base : await base.eq('is_published', true);
  if (error) throw new Error(`Could not load gallery: ${error.message}`);
  return (data ?? []) as GalleryItem[];
}

export type GalleryInput = Omit<GalleryItem, 'id' | 'created_at'> & { id?: string };

export async function saveGalleryItem(input: GalleryInput): Promise<GalleryItem> {
  const db = requireSupabase();
  if (input.id) {
    const { id, ...fields } = input;
    const { data, error } = await db.from('gallery_items').update(fields).eq('id', id).select().single();
    if (error) throw new Error(`Could not update photo: ${error.message}`);
    return data as GalleryItem;
  }
  const { data, error } = await db.from('gallery_items').insert(input).select().single();
  if (error) throw new Error(`Could not add photo: ${error.message}`);
  return data as GalleryItem;
}

export async function deleteGalleryItem(id: string): Promise<void> {
  const db = requireSupabase();
  const { error } = await db.from('gallery_items').delete().eq('id', id);
  if (error) throw new Error(`Could not delete photo: ${error.message}`);
}

// ---------------------------------------------------------------------------
// News & events
// ---------------------------------------------------------------------------

export async function fetchPosts(includeUnpublished = false): Promise<Post[]> {
  const db = requireSupabase();
  const base = db
    .from('posts')
    .select('*')
    .order('is_featured', { ascending: false })
    .order('created_at', { ascending: false });
  const { data, error } = includeUnpublished ? await base : await base.eq('is_published', true);
  if (error) throw new Error(`Could not load news: ${error.message}`);
  return (data ?? []) as Post[];
}

export type PostInput = Omit<Post, 'id' | 'created_at' | 'updated_at'> & { id?: string };

export async function savePost(input: PostInput): Promise<Post> {
  const db = requireSupabase();
  if (input.id) {
    const { id, ...fields } = input;
    const { data, error } = await db.from('posts').update(fields).eq('id', id).select().single();
    if (error) throw new Error(`Could not update post: ${error.message}`);
    return data as Post;
  }
  const { data, error } = await db.from('posts').insert(input).select().single();
  if (error) throw new Error(`Could not publish post: ${error.message}`);
  return data as Post;
}

export async function deletePost(id: string): Promise<void> {
  const db = requireSupabase();
  const { error } = await db.from('posts').delete().eq('id', id);
  if (error) throw new Error(`Could not delete post: ${error.message}`);
}

export async function fetchPostBySlug(slug: string): Promise<Post | null> {
  const db = requireSupabase();
  const { data, error } = await db
    .from('posts')
    .select('*')
    .eq('slug', slug)
    .eq('is_published', true)
    .maybeSingle();
  if (error) throw new Error(`Could not load article: ${error.message}`);
  return (data as Post | null) ?? null;
}

// ---------------------------------------------------------------------------
// Admissions
// ---------------------------------------------------------------------------

export async function submitAdmission(payload: AdmissionPayload): Promise<{ id: string }> {
  const db = requireSupabase();
  const { data, error } = await db
    .from('admissions')
    .insert({ ...payload, status: 'new' })
    .select('id')
    .single();
  if (error) throw new Error(`Could not submit your enquiry: ${error.message}`);
  return { id: String(data.id) };
}

export async function fetchAdmissions(): Promise<Admission[]> {
  const db = requireSupabase();
  const { data, error } = await db.from('admissions').select('*').order('created_at', { ascending: false });
  if (error) throw new Error(`Could not load enquiries: ${error.message}`);
  return (data ?? []) as Admission[];
}

export async function updateAdmissionStatus(id: string, status: AdmissionStatus): Promise<void> {
  const db = requireSupabase();
  const { error } = await db.from('admissions').update({ status }).eq('id', id);
  if (error) throw new Error(`Could not update status: ${error.message}`);
}

export async function deleteAdmission(id: string): Promise<void> {
  const db = requireSupabase();
  const { error } = await db.from('admissions').delete().eq('id', id);
  if (error) throw new Error(`Could not delete enquiry: ${error.message}`);
}

// ---------------------------------------------------------------------------
// Contact messages
// ---------------------------------------------------------------------------

export async function submitContactMessage(payload: ContactPayload): Promise<{ id: string }> {
  const db = requireSupabase();
  const { data, error } = await db
    .from('contact_messages')
    .insert({ ...payload, is_read: false })
    .select('id')
    .single();
  if (error) throw new Error(`Could not send your message: ${error.message}`);
  return { id: String(data.id) };
}

export async function fetchContactMessages(): Promise<ContactMessage[]> {
  const db = requireSupabase();
  const { data, error } = await db.from('contact_messages').select('*').order('created_at', { ascending: false });
  if (error) throw new Error(`Could not load messages: ${error.message}`);
  return (data ?? []) as ContactMessage[];
}

export async function updateMessageRead(id: string, isRead: boolean): Promise<void> {
  const db = requireSupabase();
  const { error } = await db.from('contact_messages').update({ is_read: isRead }).eq('id', id);
  if (error) throw new Error(`Could not update message: ${error.message}`);
}

export async function deleteContactMessage(id: string): Promise<void> {
  const db = requireSupabase();
  const { error } = await db.from('contact_messages').delete().eq('id', id);
  if (error) throw new Error(`Could not delete message: ${error.message}`);
}

// ---------------------------------------------------------------------------
// Profiles (Admins, Editors, Teachers, Students)
// ---------------------------------------------------------------------------

function mapProfile(row: Record<string, unknown>): Profile {
  return {
    id: String(row.id),
    email: String(row.email ?? ''),
    fullName: String(row.full_name ?? ''),
    role: mapRole(row.role),
    admissionNumber: row.admission_number ? String(row.admission_number) : undefined,
    classLevel: row.class_level ? String(row.class_level) : undefined,
    createdAt: row.created_at ? String(row.created_at) : undefined,
  };
}

export async function fetchProfiles(): Promise<Profile[]> {
  const db = requireSupabase();
  const { data, error } = await db.from('profiles').select('*').order('created_at', { ascending: true });
  if (error) throw new Error(`Could not load accounts: ${error.message}`);
  return (data ?? []).map((row) => mapProfile(row as Record<string, unknown>));
}

export async function updateProfileRole(id: string, role: Role): Promise<Profile> {
  const db = requireSupabase();
  const { data, error } = await db.from('profiles').update({ role }).eq('id', id).select().single();
  if (error) throw new Error(`Could not update role: ${error.message}`);
  return mapProfile(data as Record<string, unknown>);
}

export async function updateProfile(
  id: string,
  patch: { role?: Role; fullName?: string; classLevel?: string; admissionNumber?: string },
): Promise<Profile> {
  const db = requireSupabase();
  const fields: Record<string, unknown> = {};
  if (patch.role !== undefined) fields.role = patch.role;
  if (patch.fullName !== undefined) fields.full_name = patch.fullName.trim();
  if (patch.classLevel !== undefined) fields.class_level = patch.classLevel.trim();
  if (patch.admissionNumber !== undefined) fields.admission_number = patch.admissionNumber.trim().toUpperCase();
  const { data, error } = await db.from('profiles').update(fields).eq('id', id).select().single();
  if (error) throw new Error(`Could not update account: ${error.message}`);
  return mapProfile(data as Record<string, unknown>);
}

const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const LOWER = 'abcdefghijkmnpqrstuvwxyz';
const DIGITS = '23456789';
const SYMBOLS = '@#$%&*!';
const ALL_CHARS = UPPER + LOWER + DIGITS + SYMBOLS;

function pickChar(charset: string, value: number): string {
  return charset[value % charset.length];
}

export function generatePortalPassword(length = 12): string {
  const safeLength = Math.max(10, Math.min(24, length));
  const buf = new Uint32Array(safeLength + 4);
  crypto.getRandomValues(buf);
  const chars = [
    pickChar(UPPER, buf[0]),
    pickChar(LOWER, buf[1]),
    pickChar(DIGITS, buf[2]),
    pickChar(SYMBOLS, buf[3]),
  ];
  for (let i = 4; i < safeLength; i += 1) {
    chars.push(pickChar(ALL_CHARS, buf[i]));
  }
  // Fisher-Yates shuffle using crypto random values
  const shuffleBuf = new Uint32Array(chars.length);
  crypto.getRandomValues(shuffleBuf);
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = shuffleBuf[i] % (i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }
  return chars.join('');
}

export function formatAdmissionClassCode(classLevel?: string): string {
  const raw = (classLevel ?? '').trim().toUpperCase();
  if (!raw) return 'GEN';
  if (/^PRE.*NUR|^CRECHE/.test(raw)) return 'PRENUR';
  if (raw.startsWith('NURSERY')) {
    const rest = raw.slice('NURSERY'.length).replace(/[^0-9A-Z]+/g, '');
    return (`NUR${rest || '1'}`).slice(0, 10);
  }
  if (raw.startsWith('PRIMARY')) {
    const rest = raw.slice('PRIMARY'.length).replace(/[^0-9A-Z]+/g, '');
    return (`PRY${rest || '1'}`).slice(0, 10);
  }
  return raw.replace(/[^0-9A-Z]+/g, '').slice(0, 10) || 'GEN';
}

export function generateAdmissionNumber(classLevel?: string): string {
  const year = new Date().getFullYear();
  const classCode = formatAdmissionClassCode(classLevel);
  const buf = new Uint32Array(4);
  crypto.getRandomValues(buf);
  const num = String((buf[0] % 9000) + 1000).padStart(4, '0');
  return `FIMS/${classCode}/${year}/${num}`;
}

export async function createAccount(params: {
  email: string;
  password: string;
  fullName: string;
  role: Role;
  classLevel?: string;
  admissionNumber?: string;
}): Promise<Profile> {
  const db = requireSupabase();
  const { data, error } = await db.rpc('admin_create_account', {
    p_email: params.email.trim().toLowerCase(),
    p_password: params.password,
    p_full_name: params.fullName.trim(),
    p_role: params.role,
    p_class_level: (params.classLevel ?? '').trim(),
    p_admission_number: (params.admissionNumber ?? '').trim().toUpperCase(),
  });
  if (error) throw new Error(error.message || 'Could not create account.');
  return mapProfile(data as Record<string, unknown>);
}

export async function resetAccountPassword(userId: string, newPassword: string): Promise<void> {
  const db = requireSupabase();
  const { error } = await db.rpc('admin_reset_account_password', {
    p_user_id: userId,
    p_password: newPassword,
  });
  if (error) throw new Error(error.message || 'Could not reset password.');
}

export async function deleteAccount(userId: string): Promise<void> {
  const db = requireSupabase();
  const { error } = await db.rpc('admin_delete_account', {
    p_user_id: userId,
  });
  if (error) throw new Error(error.message || 'Could not delete account.');
}

// ---------------------------------------------------------------------------
// Media uploads
// ---------------------------------------------------------------------------

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

export async function uploadMedia(file: File, folder: string, _maxWidth = 1400): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Please choose a JPG, PNG, WebP or GIF image.');
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('The image is larger than 8 MB. Please choose a smaller file.');
  }
  const db = requireSupabase();
  const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const safeFolder = folder.replace(/[^a-z0-9-]/gi, '').toLowerCase() || 'media';
  const path = `${safeFolder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
  const { error } = await db.storage.from('school-media').upload(path, file, {
    cacheControl: '31536000',
    upsert: false,
    contentType: file.type,
  });
  if (error) throw new Error(`Upload failed: ${getErrorMessage(error)}`);
  return db.storage.from('school-media').getPublicUrl(path).data.publicUrl;
}
