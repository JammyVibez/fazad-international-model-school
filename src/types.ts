export type Role = 'admin' | 'editor' | 'teacher' | 'student';
export const STAFF_ROLES: Role[] = ['admin', 'editor'];
export const PORTAL_ROLES: Role[] = ['teacher', 'student'];

export interface Profile {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  admissionNumber?: string;
  classLevel?: string;
  createdAt?: string;
}

export interface WhyItem {
  title: string;
  description: string;
}

export interface AcademicLevel {
  id: string;
  name: string;
  tag: string;
  description: string;
  image: string;
  link: string;
}

export interface AcademicDetail {
  id: string;
  name: string;
  ageRange: string;
  overview: string;
  approach: string;
  objectives: string[];
  benefits: string[];
  subjects: string[];
  image: string;
}

export interface StatItem {
  id: string;
  label: string;
  value: string;
  suffix: string;
  note: string;
}

export interface Faq {
  question: string;
  answer: string;
}

export interface ProcessStep {
  title: string;
  description: string;
}

export interface OpeningHour {
  day: string;
  time: string;
}

export interface CoreValue {
  title: string;
  description: string;
}

export interface Pillar {
  title: string;
  description: string;
}

export interface Facility {
  title: string;
  description: string;
}

export interface SiteContent {
  school: {
    name: string;
    shortName: string;
    motto: string;
    tagline: string;
    locationLine: string;
    footerDescription: string;
    logoUrl: string;
  };
  hero: {
    eyebrow: string;
    titleLine1: string;
    titleLine2: string;
    description: string;
    primaryCta: string;
    secondaryCta: string;
    image: string;
    imageCaption: string;
    highlights: string[];
  };
  welcome: {
    eyebrow: string;
    title: string;
    paragraphs: string[];
    imageMain: string;
    imageSecondary: string;
    badgeTitle: string;
    badgeText: string;
    signatureName: string;
    signatureRole: string;
  };
  why: {
    eyebrow: string;
    title: string;
    intro: string;
    items: WhyItem[];
  };
  levels: {
    eyebrow: string;
    title: string;
    intro: string;
    items: AcademicLevel[];
  };
  stats: {
    eyebrow: string;
    title: string;
    intro: string;
    note: string;
    items: StatItem[];
  };
  management: {
    eyebrow: string;
    title: string;
    quote: string;
    paragraphs: string[];
    name: string;
    role: string;
    photo: string;
    photoNote: string;
  };
  galleryPreview: { eyebrow: string; title: string; intro: string };
  news: { eyebrow: string; title: string; intro: string };
  cta: {
    eyebrow: string;
    title: string;
    description: string;
    buttonLabel: string;
    image: string;
  };
  contact: {
    address: string;
    addressLines: string[];
    phones: string[];
    whatsapp: string;
    hours: OpeningHour[];
    mapQuery: string;
    socials: { facebook: string; instagram: string; x: string; youtube: string };
  };
  admissions: {
    statusText: string;
    intro: string;
    requirements: string[];
    process: ProcessStep[];
    classes: string[];
    faqs: Faq[];
    formNote: string;
  };
  academics: {
    intro: string;
    philosophy: string;
    details: AcademicDetail[];
  };
  about: {
    introTitle: string;
    paragraphs: string[];
    vision: string;
    mission: string;
    coreValues: CoreValue[];
    philosophyTitle: string;
    philosophyIntro: string;
    pillars: Pillar[];
    facilities: Facility[];
    facilitiesImage: string;
    philosophyImage: string;
  };
  banners: {
    about: string;
    academics: string;
    admissions: string;
    gallery: string;
    news: string;
    contact: string;
    noticeboard: string;
    elearning: string;
    results: string;
    pinShop: string;
    marketplace: string;
  };
  footer: { copyright: string };
}

export type GalleryCategory =
  | 'Academic Activities'
  | 'School Events'
  | 'Sports'
  | 'Cultural Activities'
  | 'Celebrations'
  | 'Classroom Activities';

export const GALLERY_CATEGORIES: GalleryCategory[] = [
  'Academic Activities',
  'School Events',
  'Sports',
  'Cultural Activities',
  'Celebrations',
  'Classroom Activities',
];

export interface GalleryItem {
  id: string;
  title: string;
  category: GalleryCategory;
  image_url: string;
  description: string;
  sort_order: number;
  is_published: boolean;
  created_at?: string;
}

export type PostCategory = 'Announcement' | 'Event' | 'Academic' | 'News' | 'Notice';

export const POST_CATEGORIES: PostCategory[] = ['Announcement', 'Event', 'Academic', 'News', 'Notice'];

export interface Post {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: PostCategory;
  image_url: string;
  event_date: string | null;
  is_published: boolean;
  is_featured: boolean;
  created_at?: string;
  updated_at?: string;
}

export type AdmissionStatus = 'new' | 'contacted' | 'enrolled' | 'closed';

export const ADMISSION_STATUSES: AdmissionStatus[] = ['new', 'contacted', 'enrolled', 'closed'];

export interface Admission {
  id: string;
  student_name: string;
  date_of_birth: string;
  gender: string;
  class_applying: string;
  parent_name: string;
  phone: string;
  email: string;
  additional_info: string;
  pin_code?: string | null;
  passport_path?: string;
  passport_url?: string;
  birth_cert_path?: string;
  prev_report_path?: string;
  transfer_cert_path?: string;
  payment_proof_path?: string;
  admission_number?: string;
  approved_at?: string | null;
  status: AdmissionStatus;
  created_at: string;
}

export interface AdmissionPayload {
  student_name: string;
  date_of_birth: string;
  gender: string;
  class_applying: string;
  parent_name: string;
  phone: string;
  email: string;
  additional_info: string;
  passport_path?: string;
  passport_url?: string;
  birth_cert_path?: string;
  prev_report_path?: string;
  transfer_cert_path?: string;
  payment_proof_path?: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface ContactPayload {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}

// ---------------------------------------------------------------------------
// School services
// ---------------------------------------------------------------------------

export type NoticeAudience = 'all' | 'students' | 'teachers' | 'parents';
export type NoticePriority = 'low' | 'medium' | 'high' | 'urgent';
export const NOTICE_AUDIENCES: NoticeAudience[] = ['all', 'students', 'teachers', 'parents'];
export const NOTICE_PRIORITIES: NoticePriority[] = ['low', 'medium', 'high', 'urgent'];

export interface Notice {
  id: string;
  title: string;
  content: string;
  target_audience: NoticeAudience;
  target_class: string;
  priority: NoticePriority;
  is_published: boolean;
  published_at: string;
  expires_at: string | null;
  created_at?: string;
}

export type ResourceType = 'document' | 'video' | 'link' | 'worksheet';
export const RESOURCE_TYPES: ResourceType[] = ['document', 'video', 'link', 'worksheet'];

export interface LearningResource {
  id: string;
  title: string;
  description: string;
  type: ResourceType;
  url: string;
  subject: string;
  class_level: string;
  created_at?: string;
}

export interface Assignment {
  id: string;
  title: string;
  instructions: string;
  subject: string;
  class_level: string;
  due_date: string;
  created_at?: string;
}

export const SCHOOL_CLASSES = [
  'Pre-Nursery',
  'Nursery 1',
  'Nursery 2',
  'Primary 1',
  'Primary 2',
  'Primary 3',
  'Primary 4',
  'Primary 5',
  'Primary 6',
  'JSS 1A',
  'JSS 1B',
  'JSS 2A',
  'JSS 2B',
  'JSS 3A',
  'SS 1A',
  'SS 1B',
  'SS 2A',
  'SS 2B',
  'SS 3A',
  'SS 3B',
];

export interface ResultRow {
  id: string;
  admission_number: string;
  student_name: string;
  class_level: string;
  subject: string;
  session: string;
  term: string;
  ca1: number;
  ca2: number;
  exam: number;
  created_at?: string;
}

export type ResultInput = Omit<ResultRow, 'id' | 'created_at'> & { id?: string };

export type PinType = 'admission' | 'result';
export type PinStatus = 'active' | 'used' | 'expired' | 'revoked';
export type PinOrderStatus = 'pending' | 'paid' | 'cancelled';

export interface IssuedPin {
  id: string;
  code: string;
  type: PinType;
  status: PinStatus;
  expires_at: string;
  student_email: string;
  order_id: string | null;
  used_at: string | null;
  created_at?: string;
}

export interface PinOrder {
  id: string;
  reference: string;
  full_name: string;
  email: string;
  phone: string;
  pin_type: PinType;
  amount: number;
  status: PinOrderStatus;
  pin_code: string | null;
  created_at?: string;
  paid_at?: string | null;
}

export type ProductCategory = 'Uniforms' | 'Books' | 'Stationery' | 'Accessories';
export const PRODUCT_CATEGORIES: ProductCategory[] = ['Uniforms', 'Books', 'Stationery', 'Accessories'];

export interface Product {
  id: string;
  name: string;
  description: string;
  category: ProductCategory;
  price: number;
  stock: number;
  image_url: string;
  is_active: boolean;
}

export interface StoreOrderItem {
  product_id: string;
  name: string;
  quantity: number;
  unit_price: number;
}

export type StoreOrderStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';
export const STORE_ORDER_STATUSES: StoreOrderStatus[] = ['pending', 'confirmed', 'completed', 'cancelled'];

export interface StoreOrder {
  id: string;
  reference: string;
  customer_name: string;
  phone: string;
  email: string;
  items: StoreOrderItem[];
  total: number;
  note: string;
  status: StoreOrderStatus;
  created_at?: string;
}

// ---------------------------------------------------------------------------
// Portals, attendance, direct messages and ID cards
// ---------------------------------------------------------------------------

export type AttendanceStatus = 'present' | 'absent' | 'late';
export const ATTENDANCE_STATUSES: AttendanceStatus[] = ['present', 'absent', 'late'];

export interface AttendanceRecord {
  id: string;
  admission_number: string;
  student_name: string;
  class_level: string;
  date: string;
  status: AttendanceStatus;
  marked_by: string;
  created_at?: string;
}

export type AttendanceInput = Omit<AttendanceRecord, 'id' | 'created_at'> & { id?: string };

export interface StudentSummary {
  admission_number: string;
  student_name: string;
  class_level: string;
  passport_path?: string;
  passport_url?: string;
}

export type StudentStatus = 'active' | 'graduated' | 'withdrawn' | 'suspended';
export const STUDENT_STATUSES: StudentStatus[] = ['active', 'graduated', 'withdrawn', 'suspended'];

export interface StudentRecord {
  id: string;
  admission_number: string;
  full_name: string;
  date_of_birth: string | null;
  gender: string;
  class_level: string;
  parent_name: string;
  phone: string;
  email: string;
  passport_path: string;
  passport_url?: string;
  birth_cert_path: string;
  prev_report_path: string;
  transfer_cert_path: string;
  payment_proof_path: string;
  admission_id: string | null;
  profile_id: string | null;
  status: StudentStatus;
  created_at?: string;
  updated_at?: string;
}

export type TeacherStatus = 'active' | 'on_leave' | 'inactive';
export const TEACHER_STATUSES: TeacherStatus[] = ['active', 'on_leave', 'inactive'];

export type TeacherUniformStatus = 'pending' | 'partial' | 'paid';

export interface TeacherRecord {
  id: string;
  staff_id: string;
  full_name: string;
  email: string;
  phone: string;
  subject: string;
  class_level: string;
  qualification: string;
  profile_id: string | null;
  status: TeacherStatus;
  bank_name?: string;
  account_name?: string;
  account_number?: string;
  employment_date?: string;
  home_address?: string;
  date_of_birth?: string | null;
  gender?: string;
  next_of_kin?: string;
  referee_name?: string;
  referee_phone?: string;
  career_level: number;
  career_step: number;
  trcn_number?: string;
  trcn_registered?: boolean;
  appraisal_score: number;
  duty_post?: string;
  duty_allowance: number;
  uniform_fee_amount: number;
  uniform_paid_amount: number;
  uniform_deduction_monthly: number;
  uniform_status: TeacherUniformStatus;
  workshop_completed: boolean;
  workshop_completed_at?: string | null;
  workshop_score: number;
  last_increment_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface DirectMessage {
  id: string;
  sender_id: string;
  sender_name: string;
  sender_role: Role;
  recipient_id: string;
  recipient_name: string;
  subject: string;
  body: string;
  is_read: boolean;
  created_at?: string;
}

export const TERMS = ['First Term', 'Second Term', 'Third Term'];
export const SESSIONS = ['2026/2027', '2025/2026'];
export const CURRENT_SESSION = SESSIONS[0];

// ---------------------------------------------------------------------------
// Fees & payment receipt uploads
// ---------------------------------------------------------------------------

export type FeeType = 'school_fee' | 'report_card_fee' | 'software_fee' | 'sportswear_fee';
export const FEE_TYPES: FeeType[] = ['school_fee', 'report_card_fee', 'software_fee', 'sportswear_fee'];
export const FEE_TYPE_LABELS: Record<FeeType, string> = {
  school_fee: 'School Fee',
  report_card_fee: 'Report Card Fee',
  software_fee: 'Software Fee',
  sportswear_fee: 'Sportswear Fee',
};

export type FeePaymentStatus = 'pending' | 'verified' | 'rejected';
export const FEE_PAYMENT_STATUSES: FeePaymentStatus[] = ['pending', 'verified', 'rejected'];

export const PAYMENT_METHODS = ['Bank Transfer', 'POS / Card', 'Cash Deposit', 'Online Transfer'];

export interface FeeItem {
  id: string;
  fee_type: FeeType;
  title: string;
  description: string;
  amount: number;
  class_level: string;
  is_active: boolean;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface FeeSettings {
  id: string;
  bank_name: string;
  account_name: string;
  account_number: string;
  payment_instructions: string;
  updated_at?: string;
}

export interface FeePayment {
  id: string;
  reference: string;
  fee_type: FeeType;
  fee_title: string;
  student_name: string;
  admission_number: string;
  class_level: string;
  session: string;
  term: string;
  payer_name: string;
  phone: string;
  email: string;
  amount_paid: number;
  payment_method: string;
  payment_date: string;
  receipt_path: string;
  note: string;
  status: FeePaymentStatus;
  admin_note: string;
  verified_at: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface FeePaymentPayload {
  fee_type: FeeType;
  fee_title: string;
  student_name: string;
  admission_number?: string;
  class_level: string;
  session: string;
  term: string;
  payer_name: string;
  phone: string;
  email?: string;
  amount_paid: number;
  payment_method: string;
  payment_date: string;
  receipt_path: string;
  note?: string;
}

export interface FeeStatusLookup {
  reference: string;
  fee_type: FeeType;
  fee_title: string;
  student_name: string;
  class_level: string;
  session: string;
  term: string;
  amount_paid: number;
  payment_date: string;
  status: FeePaymentStatus;
  admin_note: string;
  verified_at: string | null;
  created_at: string;
}

// ---------------------------------------------------------------------------
// Complaints & WhatsApp escalation
// ---------------------------------------------------------------------------

export type ComplaintStatus = 'new' | 'reviewing' | 'resolved';
export const COMPLAINT_CATEGORIES = [
  'Academics & Results',
  'Fees & Receipts',
  'Staff & Teaching',
  'Discipline & Welfare',
  'Facilities & Transport',
  'Admissions & Portal',
  'General',
];

export interface ComplaintRecord {
  id: string;
  complainant_name: string;
  phone: string;
  email: string;
  category: string;
  student_name: string;
  class_level: string;
  message: string;
  status: ComplaintStatus;
  created_at: string;
}

export interface ComplaintPayload {
  complainant_name: string;
  phone: string;
  email?: string;
  category: string;
  student_name?: string;
  class_level?: string;
  message: string;
}

// ---------------------------------------------------------------------------
// Online timed exam (5 core subjects)
// ---------------------------------------------------------------------------

export const EXAM_CORE_SUBJECTS = [
  'Mathematics',
  'English Language',
  'Basic Science',
  'Civic Education',
  'Computer Studies',
] as const;

export type ExamCoreSubject = (typeof EXAM_CORE_SUBJECTS)[number];
export type ExamOption = 'A' | 'B' | 'C' | 'D';

export interface PublicExamQuestion {
  id: string;
  subject: ExamCoreSubject;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
}

export interface ExamQuestion extends PublicExamQuestion {
  class_level: string;
  correct_option: ExamOption;
  is_active: boolean;
  created_at?: string;
}

export interface ExamSessionData {
  duration_minutes: number;
  subjects: ExamCoreSubject[];
  questions: PublicExamQuestion[];
}

export interface ExamAttemptRow extends ResultRow {
  questions_total?: number;
  questions_correct?: number;
}

export interface ExamAttemptResult {
  id: string;
  student_name: string;
  admission_number: string;
  class_level: string;
  session: string;
  term: string;
  total_questions: number;
  correct_count: number;
  average_score: number;
  overall_grade: string;
  time_taken_seconds: number;
  passport_url?: string;
  passport_path?: string;
  rows: ExamAttemptRow[];
}

export interface ExamAttemptRecord {
  id: string;
  student_name: string;
  admission_number: string;
  class_level: string;
  session: string;
  term: string;
  duration_seconds: number;
  time_taken_seconds: number;
  total_questions: number;
  correct_count: number;
  average_score: number;
  overall_grade: string;
  subject_results: ExamAttemptRow[];
  created_at: string;
}

// ---------------------------------------------------------------------------
// WAEC SSCE & BECE Registration
// ---------------------------------------------------------------------------

export type WaecExamType = 'SSCE' | 'BECE';
export type WaecStatus = 'pending' | 'approved' | 'submitted_to_board' | 'rejected';
export const WAEC_STATUSES: WaecStatus[] = ['pending', 'approved', 'submitted_to_board', 'rejected'];

export interface WaecRegistration {
  id: string;
  reference: string;
  exam_type: WaecExamType;
  student_name: string;
  admission_number: string;
  class_level: string;
  exam_session: string;
  date_of_birth: string;
  gender: string;
  phone: string;
  email: string;
  state_of_origin: string;
  lga: string;
  parent_name: string;
  parent_phone: string;
  passport_path: string;
  passport_url: string;
  subjects: string[];
  status: WaecStatus;
  admin_note: string;
  created_at: string;
  updated_at?: string;
}

export interface WaecRegistrationPayload {
  exam_type: WaecExamType;
  student_name: string;
  admission_number?: string;
  class_level: string;
  exam_session: string;
  date_of_birth: string;
  gender: 'Male' | 'Female';
  phone: string;
  email?: string;
  state_of_origin?: string;
  lga?: string;
  parent_name: string;
  parent_phone: string;
  passport_path: string;
  passport_url?: string;
  subjects: string[];
}

export interface WaecStatusLookup {
  reference: string;
  exam_type: WaecExamType;
  student_name: string;
  admission_number: string;
  class_level: string;
  exam_session: string;
  subjects: string[];
  status: WaecStatus;
  admin_note: string;
  passport_url: string;
  created_at: string;
}

// ---------------------------------------------------------------------------
// Staff Employment Applications, Uniform Payments & Workshop Completions
// ---------------------------------------------------------------------------

export type StaffApplicationStatus = 'new' | 'shortlisted' | 'appointed' | 'rejected';
export const STAFF_APPLICATION_STATUSES: StaffApplicationStatus[] = ['new', 'shortlisted', 'appointed', 'rejected'];

export interface StaffApplication {
  id: string;
  reference: string;
  full_name: string;
  email: string;
  phone: string;
  home_address: string;
  date_of_birth: string | null;
  gender: string;
  qualification: string;
  subject_specialty: string;
  preferred_level: number;
  years_experience: number;
  trcn_registered: boolean;
  trcn_number: string;
  bank_name: string;
  account_name: string;
  account_number: string;
  next_of_kin: string;
  referee_name: string;
  referee_phone: string;
  status: StaffApplicationStatus;
  teacher_id: string | null;
  admin_note: string;
  created_at: string;
  updated_at?: string;
}

export interface StaffApplicationPayload {
  full_name: string;
  email: string;
  phone: string;
  home_address?: string;
  date_of_birth?: string;
  gender?: string;
  qualification: string;
  subject_specialty?: string;
  preferred_level: number;
  years_experience: number;
  trcn_registered: boolean;
  trcn_number?: string;
  bank_name: string;
  account_name: string;
  account_number: string;
  next_of_kin?: string;
  referee_name?: string;
  referee_phone?: string;
}

export type UniformPaymentMethod = 'auto_salary_deduction' | 'bank_transfer' | 'cash';

export interface StaffUniformPayment {
  id: string;
  teacher_id: string;
  amount: number;
  method: UniformPaymentMethod;
  period_label: string;
  note: string;
  created_at: string;
}

export interface StaffWorkshopCompletion {
  id: string;
  teacher_id: string;
  profile_id: string | null;
  score: number;
  passed: boolean;
  modules_completed: number;
  completed_at: string;
}
