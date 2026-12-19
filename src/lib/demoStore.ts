import defaults from '../data/defaults.json';
import seedGallery from '../data/seedGallery.json';
import seedPosts from '../data/seedPosts.json';
import seedSchool from '../data/seedSchool.json';
import type {
  Admission,
  ContactMessage,
  GalleryItem,
  Post,
  Profile,
  Role,
  SiteContent,
} from '../types';

const PREFIX = 'fazad_demo_v1_';
export const DEMO_KEYS = {
  content: `${PREFIX}content`,
  gallery: `${PREFIX}gallery`,
  posts: `${PREFIX}posts`,
  admissions: `${PREFIX}admissions`,
  messages: `${PREFIX}messages`,
  profiles: `${PREFIX}profiles`,
  notices: `${PREFIX}notices`,
  resources: `${PREFIX}resources`,
  assignments: `${PREFIX}assignments`,
  results: `${PREFIX}results`,
  pins: `${PREFIX}pins`,
  pinOrders: `${PREFIX}pinOrders`,
  products: `${PREFIX}products`,
  orders: `${PREFIX}orders`,
  attendance: `${PREFIX}attendance`,
  directMessages: `${PREFIX}directMessages`,
  session: `${PREFIX}session`,
};

export const DEMO_ACCOUNTS: Array<{ email: string; password: string; profile: Profile }> = [
  {
    email: 'admin@fazadschool.ng',
    password: 'Fazad@2026',
    profile: {
      id: 'demo-admin',
      email: 'admin@fazadschool.ng',
      fullName: 'Adaeze Okonkwo',
      role: 'admin',
    },
  },
  {
    email: 'editor@fazadschool.ng',
    password: 'Editor@2026',
    profile: {
      id: 'demo-editor',
      email: 'editor@fazadschool.ng',
      fullName: 'Tunde Balogun',
      role: 'editor',
    },
  },
  {
    email: 'teacher@fazadschool.ng',
    password: 'Teacher@2026',
    profile: {
      id: 'demo-teacher',
      email: 'teacher@fazadschool.ng',
      fullName: 'Ngozi Eze',
      role: 'teacher',
      classLevel: 'JSS 2A',
    },
  },
  {
    email: 'student@fazadschool.ng',
    password: 'Student@2026',
    profile: {
      id: 'demo-student',
      email: 'student@fazadschool.ng',
      fullName: 'Chinedu Okafor',
      role: 'student',
      admissionNumber: 'FZ/2026/001',
      classLevel: 'JSS 2A',
    },
  },
];

export function readDemo<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeDemo<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn('Demo storage is full or unavailable.', error);
    throw new Error('Local demo storage is full. Try a smaller image or connect Supabase.');
  }
}

export function initDemoStore(): void {
  if (!localStorage.getItem(DEMO_KEYS.content)) {
    writeDemo(DEMO_KEYS.content, defaults as unknown as SiteContent);
  }
  if (!localStorage.getItem(DEMO_KEYS.gallery)) {
    writeDemo(DEMO_KEYS.gallery, seedGallery as unknown as GalleryItem[]);
  }
  if (!localStorage.getItem(DEMO_KEYS.posts)) {
    writeDemo(DEMO_KEYS.posts, seedPosts as unknown as Post[]);
  }
  if (!localStorage.getItem(DEMO_KEYS.admissions)) {
    writeDemo(DEMO_KEYS.admissions, [] as Admission[]);
  }
  if (!localStorage.getItem(DEMO_KEYS.messages)) {
    writeDemo(DEMO_KEYS.messages, [] as ContactMessage[]);
  }
  const existingProfiles = readDemo<Profile[]>(DEMO_KEYS.profiles, []);
  const missingProfiles = DEMO_ACCOUNTS.map((account) => account.profile).filter(
    (profile) => !existingProfiles.some((item) => item.id === profile.id),
  );
  if (missingProfiles.length > 0 || !localStorage.getItem(DEMO_KEYS.profiles)) {
    writeDemo(DEMO_KEYS.profiles, [...existingProfiles, ...missingProfiles]);
  }
  const schoolSeed: Record<string, unknown> = {
    notices: seedSchool.notices,
    resources: seedSchool.resources,
    assignments: seedSchool.assignments,
    results: seedSchool.results,
    pins: seedSchool.pins,
    pinOrders: seedSchool.pinOrders,
    products: seedSchool.products,
    orders: seedSchool.orders,
    attendance: seedSchool.attendance,
    directMessages: seedSchool.directMessages,
  };
  for (const [name, seed] of Object.entries(schoolSeed)) {
    const key = DEMO_KEYS[name as keyof typeof DEMO_KEYS];
    if (!localStorage.getItem(key)) writeDemo(key, seed);
  }
}

export function getDemoSession(): Profile | null {
  const id = readDemo<string | null>(DEMO_KEYS.session, null);
  if (!id) return null;
  const profiles = readDemo<Profile[]>(DEMO_KEYS.profiles, []);
  return profiles.find((profile) => profile.id === id) ?? null;
}

export function setDemoSession(id: string | null): void {
  if (id) writeDemo(DEMO_KEYS.session, id);
  else localStorage.removeItem(DEMO_KEYS.session);
}

export function demoId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function getDemoProfiles(): Profile[] {
  return readDemo<Profile[]>(DEMO_KEYS.profiles, []);
}

export function setDemoProfiles(profiles: Profile[]): void {
  writeDemo(DEMO_KEYS.profiles, profiles);
}

export function updateDemoProfileRole(id: string, role: Role): Profile {
  const profiles = getDemoProfiles();
  const index = profiles.findIndex((profile) => profile.id === id);
  if (index === -1) throw new Error('Staff member not found.');
  profiles[index] = { ...profiles[index], role };
  setDemoProfiles(profiles);
  return profiles[index];
}
