import defaults from '../data/defaults.json';
import seedGallery from '../data/seedGallery.json';
import seedPosts from '../data/seedPosts.json';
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
import {
  DEMO_KEYS,
  demoId,
  getDemoProfiles,
  initDemoStore,
  readDemo,
  updateDemoProfileRole,
  writeDemo,
} from './demoStore';
import { mapRole } from './roles';
import { isSupabaseConfigured, supabase } from './supabase';
import { getErrorMessage, sortPosts } from './utils';

const defaultContent = defaults as unknown as SiteContent;
const defaultGallery = seedGallery as unknown as GalleryItem[];
const defaultPosts = seedPosts as unknown as Post[];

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
  if (!supabase) throw new Error('Supabase is not configured.');
  return supabase;
}

// ---------------------------------------------------------------------------
// Site content
// ---------------------------------------------------------------------------

export async function fetchContent(): Promise<SiteContent> {
  if (!isSupabaseConfigured || !supabase) {
    initDemoStore();
    return mergeDeep(defaultContent, readDemo<unknown>(DEMO_KEYS.content, defaultContent));
  }
  const { data, error } = await supabase.from('site_content').select('data').eq('id', 'main').maybeSingle();
  if (error) throw new Error(`Could not load website content: ${error.message}`);
  if (!data?.data) return defaultContent;
  return mergeDeep(defaultContent, data.data);
}

export async function saveContent(content: SiteContent): Promise<SiteContent> {
  if (!isSupabaseConfigured || !supabase) {
    initDemoStore();
    writeDemo(DEMO_KEYS.content, content);
    return content;
  }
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
  if (!isSupabaseConfigured || !supabase) {
    initDemoStore();
    const items = readDemo<GalleryItem[]>(DEMO_KEYS.gallery, defaultGallery);
    return includeUnpublished ? items : items.filter((item) => item.is_published);
  }
  const base = supabase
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
  if (!isSupabaseConfigured || !supabase) {
    initDemoStore();
    const items = readDemo<GalleryItem[]>(DEMO_KEYS.gallery, defaultGallery);
    if (input.id) {
      const index = items.findIndex((item) => item.id === input.id);
      if (index === -1) throw new Error('Gallery item not found.');
      items[index] = { ...items[index], ...input, id: input.id };
      writeDemo(DEMO_KEYS.gallery, items);
      return items[index];
    }
    const created: GalleryItem = { ...input, id: demoId('g'), created_at: new Date().toISOString() };
    writeDemo(DEMO_KEYS.gallery, [...items, created]);
    return created;
  }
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
  if (!isSupabaseConfigured || !supabase) {
    initDemoStore();
    const items = readDemo<GalleryItem[]>(DEMO_KEYS.gallery, defaultGallery);
    writeDemo(
      DEMO_KEYS.gallery,
      items.filter((item) => item.id !== id),
    );
    return;
  }
  const db = requireSupabase();
  const { error } = await db.from('gallery_items').delete().eq('id', id);
  if (error) throw new Error(`Could not delete photo: ${error.message}`);
}

// ---------------------------------------------------------------------------
// News & events
// ---------------------------------------------------------------------------

export async function fetchPosts(includeUnpublished = false): Promise<Post[]> {
  if (!isSupabaseConfigured || !supabase) {
    initDemoStore();
    const posts = readDemo<Post[]>(DEMO_KEYS.posts, defaultPosts);
    return sortPosts(includeUnpublished ? posts : posts.filter((post) => post.is_published));
  }
  const base = supabase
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
  if (!isSupabaseConfigured || !supabase) {
    initDemoStore();
    const posts = readDemo<Post[]>(DEMO_KEYS.posts, defaultPosts);
    const now = new Date().toISOString();
    if (input.id) {
      const index = posts.findIndex((post) => post.id === input.id);
      if (index === -1) throw new Error('Post not found.');
      posts[index] = { ...posts[index], ...input, id: input.id, updated_at: now };
      writeDemo(DEMO_KEYS.posts, posts);
      return posts[index];
    }
    const created: Post = { ...input, id: demoId('p'), created_at: now, updated_at: now };
    writeDemo(DEMO_KEYS.posts, [created, ...posts]);
    return created;
  }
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
  if (!isSupabaseConfigured || !supabase) {
    initDemoStore();
    const posts = readDemo<Post[]>(DEMO_KEYS.posts, defaultPosts);
    writeDemo(
      DEMO_KEYS.posts,
      posts.filter((post) => post.id !== id),
    );
    return;
  }
  const db = requireSupabase();
  const { error } = await db.from('posts').delete().eq('id', id);
  if (error) throw new Error(`Could not delete post: ${error.message}`);
}

export async function fetchPostBySlug(slug: string): Promise<Post | null> {
  if (!isSupabaseConfigured || !supabase) {
    initDemoStore();
    const posts = readDemo<Post[]>(DEMO_KEYS.posts, defaultPosts);
    return posts.find((post) => post.slug === slug && post.is_published) ?? null;
  }
  const { data, error } = await supabase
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
  if (!isSupabaseConfigured || !supabase) {
    initDemoStore();
    const rows = readDemo<Admission[]>(DEMO_KEYS.admissions, []);
    const id = `FZ-${Date.now().toString(36).toUpperCase()}`;
    const created: Admission = {
      ...payload,
      id,
      status: 'new',
      created_at: new Date().toISOString(),
    };
    writeDemo(DEMO_KEYS.admissions, [created, ...rows]);
    return { id };
  }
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
  if (!isSupabaseConfigured || !supabase) {
    initDemoStore();
    return readDemo<Admission[]>(DEMO_KEYS.admissions, []);
  }
  const db = requireSupabase();
  const { data, error } = await db.from('admissions').select('*').order('created_at', { ascending: false });
  if (error) throw new Error(`Could not load enquiries: ${error.message}`);
  return (data ?? []) as Admission[];
}

export async function updateAdmissionStatus(id: string, status: AdmissionStatus): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    initDemoStore();
    const rows = readDemo<Admission[]>(DEMO_KEYS.admissions, []);
    writeDemo(
      DEMO_KEYS.admissions,
      rows.map((row) => (row.id === id ? { ...row, status } : row)),
    );
    return;
  }
  const db = requireSupabase();
  const { error } = await db.from('admissions').update({ status }).eq('id', id);
  if (error) throw new Error(`Could not update status: ${error.message}`);
}

export async function deleteAdmission(id: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    initDemoStore();
    const rows = readDemo<Admission[]>(DEMO_KEYS.admissions, []);
    writeDemo(
      DEMO_KEYS.admissions,
      rows.filter((row) => row.id !== id),
    );
    return;
  }
  const db = requireSupabase();
  const { error } = await db.from('admissions').delete().eq('id', id);
  if (error) throw new Error(`Could not delete enquiry: ${error.message}`);
}

// ---------------------------------------------------------------------------
// Contact messages
// ---------------------------------------------------------------------------

export async function submitContactMessage(payload: ContactPayload): Promise<{ id: string }> {
  if (!isSupabaseConfigured || !supabase) {
    initDemoStore();
    const rows = readDemo<ContactMessage[]>(DEMO_KEYS.messages, []);
    const id = demoId('msg');
    const created: ContactMessage = {
      ...payload,
      id,
      is_read: false,
      created_at: new Date().toISOString(),
    };
    writeDemo(DEMO_KEYS.messages, [created, ...rows]);
    return { id };
  }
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
  if (!isSupabaseConfigured || !supabase) {
    initDemoStore();
    return readDemo<ContactMessage[]>(DEMO_KEYS.messages, []);
  }
  const db = requireSupabase();
  const { data, error } = await db.from('contact_messages').select('*').order('created_at', { ascending: false });
  if (error) throw new Error(`Could not load messages: ${error.message}`);
  return (data ?? []) as ContactMessage[];
}

export async function updateMessageRead(id: string, isRead: boolean): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    initDemoStore();
    const rows = readDemo<ContactMessage[]>(DEMO_KEYS.messages, []);
    writeDemo(
      DEMO_KEYS.messages,
      rows.map((row) => (row.id === id ? { ...row, is_read: isRead } : row)),
    );
    return;
  }
  const db = requireSupabase();
  const { error } = await db.from('contact_messages').update({ is_read: isRead }).eq('id', id);
  if (error) throw new Error(`Could not update message: ${error.message}`);
}

export async function deleteContactMessage(id: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    initDemoStore();
    const rows = readDemo<ContactMessage[]>(DEMO_KEYS.messages, []);
    writeDemo(
      DEMO_KEYS.messages,
      rows.filter((row) => row.id !== id),
    );
    return;
  }
  const db = requireSupabase();
  const { error } = await db.from('contact_messages').delete().eq('id', id);
  if (error) throw new Error(`Could not delete message: ${error.message}`);
}

// ---------------------------------------------------------------------------
// Staff profiles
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
  if (!isSupabaseConfigured || !supabase) {
    initDemoStore();
    return getDemoProfiles();
  }
  const db = requireSupabase();
  const { data, error } = await db.from('profiles').select('*').order('created_at', { ascending: true });
  if (error) throw new Error(`Could not load staff: ${error.message}`);
  return (data ?? []).map((row) => mapProfile(row as Record<string, unknown>));
}

export async function updateProfileRole(id: string, role: Role): Promise<Profile> {
  if (!isSupabaseConfigured || !supabase) {
    initDemoStore();
    return updateDemoProfileRole(id, role);
  }
  const db = requireSupabase();
  const { data, error } = await db.from('profiles').update({ role }).eq('id', id).select().single();
  if (error) throw new Error(`Could not update role: ${error.message}`);
  return mapProfile(data as Record<string, unknown>);
}

// ---------------------------------------------------------------------------
// Media uploads
// ---------------------------------------------------------------------------

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

function compressImage(file: File, maxWidth: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('The selected file is not a valid image.'));
      image.onload = () => {
        const scale = Math.min(1, maxWidth / image.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Your browser could not process the image.'));
          return;
        }
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/webp', 0.82));
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadMedia(file: File, folder: string, maxWidth = 1400): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Please choose a JPG, PNG, WebP or GIF image.');
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('The image is larger than 8 MB. Please choose a smaller file.');
  }
  if (!isSupabaseConfigured || !supabase) {
    return compressImage(file, maxWidth);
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
