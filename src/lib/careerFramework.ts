import type { TeacherRecord } from '../types';

export interface CareerLevelSpec {
  level: number;
  title: string;
  code: string;
  summary: string;
  baseSalary: number; // Monthly base salary at Step 1 (NGN)
  stepIncrement: number; // Monthly increment per annual step (NGN)
  minQualification: string;
  trcnRequired: boolean;
  minAppraisalScore: number; // Out of 100
  minYearsExperience: number;
  coreResponsibilities: string[];
  promotionCriteria: string[];
}

export interface DutyPostSpec {
  post: string;
  defaultAllowance: number; // Monthly allowance (NGN)
  description: string;
}

/**
 * 7-Level Teacher Career & Grading Framework
 * 4 Annual Steps (Steps 1–4) per Level.
 * Annual step increment strictly requires completing the interactive Staff Workshop (score ≥ 70%).
 */
export const CAREER_LEVELS: CareerLevelSpec[] = [
  {
    level: 1,
    title: 'Teaching Assistant',
    code: 'L1',
    summary: 'Supports classroom instruction, learner care, and lesson preparation under senior teacher supervision.',
    baseSalary: 65000,
    stepIncrement: 4000,
    minQualification: 'SSCE / Diploma in Education (in progress)',
    trcnRequired: false,
    minAppraisalScore: 55,
    minYearsExperience: 0,
    coreResponsibilities: [
      'Assist lead teachers with classroom setup and learner supervision',
      'Prepare teaching aids and distribute worksheets',
      'Track daily attendance and support struggling learners',
    ],
    promotionCriteria: [
      'NCE or Diploma admission/completion',
      'Annual appraisal score ≥ 55%',
      'Mandatory annual Staff Workshop (score ≥ 70%)',
    ],
  },
  {
    level: 2,
    title: 'Graduate Teacher',
    code: 'L2',
    summary: 'Entry-level qualified educator delivering curriculum lessons and continuous assessments.',
    baseSalary: 95000,
    stepIncrement: 6000,
    minQualification: 'NCE / B.Sc / B.A (working toward PGDE/TRCN)',
    trcnRequired: false,
    minAppraisalScore: 60,
    minYearsExperience: 1,
    coreResponsibilities: [
      'Prepare weekly lesson notes and deliver subject classes',
      'Set and mark continuous assessments (CA1, CA2) and term exams',
      'Communicate student progress clearly with parents',
    ],
    promotionCriteria: [
      'B.Ed / B.Sc(Ed) / B.A(Ed) or PGDE',
      'Active TRCN registration encouraged (required for L3+)',
      'Annual appraisal score ≥ 60% & Workshop passed',
    ],
  },
  {
    level: 3,
    title: 'Classroom Teacher',
    code: 'L3',
    summary: 'Fully licensed classroom professional driving academic outcomes and pastoral care.',
    baseSalary: 125000,
    stepIncrement: 8000,
    minQualification: 'B.Ed / B.Sc(Ed) / PGDE + TRCN',
    trcnRequired: true,
    minAppraisalScore: 65,
    minYearsExperience: 3,
    coreResponsibilities: [
      'Serve effectively as class/form teacher and maintain class register',
      'Use differentiated teaching strategies and digital learning tools',
      'Mentor Level 1–2 teaching staff and participate in co-curricular clubs',
    ],
    promotionCriteria: [
      'Valid TRCN certification',
      'Minimum 3 years satisfactory classroom teaching',
      'Annual appraisal score ≥ 65% & Workshop passed',
    ],
  },
  {
    level: 4,
    title: 'Senior Teacher',
    code: 'L4',
    summary: 'Experienced subject specialist who mentors colleagues and leads scheme-of-work quality.',
    baseSalary: 160000,
    stepIncrement: 10000,
    minQualification: 'B.Ed / B.Sc(Ed) + TRCN (M.Ed advantageous)',
    trcnRequired: true,
    minAppraisalScore: 70,
    minYearsExperience: 6,
    coreResponsibilities: [
      'Coordinate subject schemes of work and moderate exam papers',
      'Conduct peer classroom observations and coaching sessions',
      'Lead WAEC/BECE exam preparation and remedial programmes',
    ],
    promotionCriteria: [
      'Valid TRCN certification + strong subject pass rates',
      'Annual appraisal score ≥ 70%',
      'Documented mentoring & Workshop passed',
    ],
  },
  {
    level: 5,
    title: 'Head of Department (HOD)',
    code: 'L5',
    summary: 'Departmental leader overseeing curriculum delivery, staff appraisals, and academic standards.',
    baseSalary: 205000,
    stepIncrement: 12500,
    minQualification: 'B.Ed / M.Ed + TRCN',
    trcnRequired: true,
    minAppraisalScore: 75,
    minYearsExperience: 9,
    coreResponsibilities: [
      'Supervise lesson notes, assessment moderation, and syllabus coverage',
      'Conduct termly appraisals for teachers in the department',
      'Plan departmental resources, labs, and textbook recommendations',
    ],
    promotionCriteria: [
      'Valid TRCN certification + leadership portfolio',
      'Annual appraisal score ≥ 75%',
      'Departmental growth record & Workshop passed',
    ],
  },
  {
    level: 6,
    title: 'Vice Principal',
    code: 'L6',
    summary: 'Executive school leader directing either Academics or Administration across all sections.',
    baseSalary: 265000,
    stepIncrement: 16000,
    minQualification: 'M.Ed / Post-Grad Diploma in Educ. Admin + TRCN',
    trcnRequired: true,
    minAppraisalScore: 80,
    minYearsExperience: 12,
    coreResponsibilities: [
      'Coordinate academic timetable, exams, and HOD performance reviews',
      'Oversee staff welfare, discipline, and parent escalation resolution',
      'Deputise for the Principal on operational and quality-assurance matters',
    ],
    promotionCriteria: [
      'M.Ed or equivalent leadership qualification + valid TRCN',
      'Annual appraisal score ≥ 80%',
      'Executive governance review & Workshop passed',
    ],
  },
  {
    level: 7,
    title: 'Principal',
    code: 'L7',
    summary: 'Chief academic and administrative officer steering school vision, culture, and excellence.',
    baseSalary: 340000,
    stepIncrement: 20000,
    minQualification: 'M.Ed / Ph.D in Education + TRCN',
    trcnRequired: true,
    minAppraisalScore: 85,
    minYearsExperience: 15,
    coreResponsibilities: [
      'Lead strategic planning, accreditation, and regulatory compliance',
      'Approve admissions, staff appointments, promotions, and school policies',
      'Champion parent partnership, student outcomes, and institutional pride',
    ],
    promotionCriteria: [
      'M.Ed / Ph.D + TRCN + Governing Board appointment',
      'Annual appraisal score ≥ 85%',
      'Continuous executive workshop participation',
    ],
  },
];

export const DUTY_POSTS: DutyPostSpec[] = [
  { post: 'None', defaultAllowance: 0, description: 'Standard classroom teaching assignment' },
  { post: 'Form Teacher', defaultAllowance: 10000, description: 'Daily register, pastoral care, and class reports' },
  { post: 'Sport Master', defaultAllowance: 12000, description: 'PE coordination, inter-house sports & athletics' },
  { post: 'Time-Table Officer', defaultAllowance: 15000, description: 'Termly teaching & examination timetable management' },
  { post: 'Lab Coordinator', defaultAllowance: 15000, description: 'Science/ICT laboratory maintenance & safety' },
  { post: 'Exam Officer', defaultAllowance: 20000, description: 'Internal tests, CBT, WAEC & BECE coordination' },
  { post: 'Head of Department', defaultAllowance: 25000, description: 'Departmental leadership & syllabus supervision' },
  { post: 'Vice Principal (Academics)', defaultAllowance: 40000, description: 'Curriculum oversight & academic quality assurance' },
  { post: 'Vice Principal (Admin)', defaultAllowance: 40000, description: 'Operations, welfare, discipline & staff coordination' },
  { post: 'Principal', defaultAllowance: 60000, description: 'Executive school leadership & board liaison' },
];

export function getLevelSpec(level: number): CareerLevelSpec {
  const clamped = Math.max(1, Math.min(7, Math.floor(level || 1)));
  return CAREER_LEVELS[clamped - 1];
}

export function getDutyPostAllowance(post: string): number {
  const found = DUTY_POSTS.find((d) => d.post.toLowerCase() === (post || 'None').toLowerCase());
  return found ? found.defaultAllowance : 0;
}

export function formatNaira(amount: number): string {
  return `₦${Math.round(amount || 0).toLocaleString('en-NG')}`;
}

export function computeCompensation(level: number, step: number, dutyAllowance = 0) {
  const spec = getLevelSpec(level);
  const safeStep = Math.max(1, Math.min(4, Math.floor(step || 1)));
  const basicSalary = spec.baseSalary + (safeStep - 1) * spec.stepIncrement;
  const allowance = Math.max(0, Number(dutyAllowance || 0));
  const grossMonthly = basicSalary + allowance;
  const grossAnnual = grossMonthly * 12;
  return {
    spec,
    level: spec.level,
    step: safeStep,
    basicSalary,
    allowance,
    grossMonthly,
    grossAnnual,
  };
}

export function evaluatePromotionReadiness(teacher: Pick<
  TeacherRecord,
  'career_level' | 'career_step' | 'trcn_registered' | 'appraisal_score' | 'workshop_completed' | 'qualification'
>) {
  const current = getLevelSpec(teacher.career_level);
  const isMaxed = teacher.career_level >= 7 && teacher.career_step >= 4;
  const isLevelPromotion = teacher.career_step >= 4 && teacher.career_level < 7;
  const nextLevel = isLevelPromotion ? getLevelSpec(teacher.career_level + 1) : current;
  const nextStep = isMaxed ? 4 : isLevelPromotion ? 1 : teacher.career_step + 1;

  const workshopMet = Boolean(teacher.workshop_completed);
  const appraisalTarget = isLevelPromotion ? Math.max(60, nextLevel.minAppraisalScore) : current.minAppraisalScore;
  const appraisalMet = Number(teacher.appraisal_score || 0) >= appraisalTarget;
  const trcnMet = isLevelPromotion ? (!nextLevel.trcnRequired || teacher.trcn_registered) : (!current.trcnRequired || teacher.trcn_registered);

  return {
    current,
    nextLevel,
    nextStep,
    isMaxed,
    isLevelPromotion,
    workshopMet,
    appraisalTarget,
    appraisalMet,
    trcnMet,
    // Server RPC enforces workshopMet for every step increment, and appraisal >= 60 for Level+1
    canPromoteNow: !isMaxed && workshopMet && (!isLevelPromotion || Number(teacher.appraisal_score || 0) >= 60),
    label: isMaxed
      ? 'Top Grade Reached (Level 7 · Step 4)'
      : `Level ${nextLevel.level} (${nextLevel.title}) · Step ${nextStep}`,
  };
}

export interface WorkshopModule {
  id: number;
  title: string;
  duration: string;
  summary: string;
  keyPoints: string[];
  takeaway: string;
}

export const WORKSHOP_MODULES: WorkshopModule[] = [
  {
    id: 1,
    title: 'The 7-Level Career Architecture',
    duration: '6 mins',
    summary:
      'Understand how FAZAD INTERNATIONAL MODEL SCHOOL structures teaching excellence from Level 1 (Teaching Assistant) to Level 7 (Principal).',
    keyPoints: [
      'Levels 1–2 focus on foundational classroom mastery and lesson preparation.',
      'Levels 3–4 reward licensed TRCN professionals who deliver strong outcomes and mentor peers.',
      'Levels 5–7 represent academic and executive leadership: HOD, Vice Principal, and Principal.',
      'Progression is transparent, merit-based, and linked to documented evidence.',
    ],
    takeaway: 'Every teacher has a clear, merit-driven pathway to school leadership.',
  },
  {
    id: 2,
    title: 'Annual Steps (1–4) & Increment Cycle',
    duration: '5 mins',
    summary:
      'Learn how the 4 annual steps inside every level reward steady growth before crossing to the next career level.',
    keyPoints: [
      'Each career level has 4 annual steps (Step 1 → Step 2 → Step 3 → Step 4).',
      'Advancing a step adds a fixed monthly salary increment (₦4,000 at L1 up to ₦20,000 at L7).',
      'Step increments strictly require passing the annual Staff Workshop Course (score ≥ 70%).',
      'After reaching Step 4, completing the workshop plus achieving strong appraisal moves you to the next Level, Step 1.',
    ],
    takeaway: 'Completing the annual workshop unlocks your step increment automatically for admin approval.',
  },
  {
    id: 3,
    title: 'Qualifications & TRCN Licensing',
    duration: '5 mins',
    summary:
      'Why academic qualifications and Teachers Registration Council of Nigeria (TRCN) certification anchor professional progression.',
    keyPoints: [
      'Level 2 welcomes NCE / B.Sc / B.A graduates building pedagogical credentials.',
      'TRCN registration is required from Level 3 (Classroom Teacher) upward.',
      'Postgraduate leadership degrees (M.Ed / Ph.D) accelerate eligibility for HOD, VP, and Principal roles.',
      'Keep your TRCN certificate number updated in your staff profile via the school office.',
    ],
    takeaway: 'Valid TRCN registration protects your eligibility for Levels 3 through 7.',
  },
  {
    id: 4,
    title: 'Appraisal Scoring & Classroom Excellence',
    duration: '6 mins',
    summary:
      'How annual performance appraisals are scored across teaching delivery, student outcomes, punctuality, and teamwork.',
    keyPoints: [
      'Lesson notes, syllabus coverage, and classroom engagement count heavily toward appraisal.',
      'Student CA/Exam performance, accurate mark entry, and timely report cards are evaluated.',
      'Minimum appraisal target rises with your level (55% at L1 up to 85% at L7).',
      'Crossing from Step 4 to the next Level enforces at least a 60% appraisal score on the system.',
    ],
    takeaway: 'Consistent classroom quality and punctual documentation drive strong appraisal scores.',
  },
  {
    id: 5,
    title: 'Duty-Post Allowances & Leadership',
    duration: '5 mins',
    summary:
      'Additional monthly allowances awarded to teachers carrying extra school responsibilities.',
    keyPoints: [
      'Form Teachers, Sport Masters, Lab Coordinators, and Time-Table Officers receive monthly allowances (₦10k–₦15k).',
      'Exam Officers (WAEC/BECE/CBT) and HODs receive ₦20k–₦25k monthly allowances.',
      'Executive roles (Vice Principal and Principal) receive ₦40k–₦60k monthly allowances.',
      'Duty allowances stack directly on top of your Level & Step basic salary.',
    ],
    takeaway: 'Taking ownership of school duties increases both your leadership portfolio and monthly take-home pay.',
  },
  {
    id: 6,
    title: 'Staff Welfare, Uniform Auto-Payment & Payroll',
    duration: '5 mins',
    summary:
      'How salary bank details, automatic staff uniform payments, and appointment terms operate smoothly.',
    keyPoints: [
      'Every teacher supplies a verified bank name, account name, and 10-digit account number on the Employment Form.',
      'Bank details are strictly protected — visible only to School Admin and the individual staff member.',
      'Staff uniform fees (default ₦15,000) can be cleared automatically via monthly salary deductions (e.g. ₦5,000/month).',
      'Once paid in full, your uniform status flips automatically to PAID in both your profile and HR ledger.',
    ],
    takeaway: 'Transparent digital payroll and uniform tracking keep every staff member informed.',
  },
];

export interface WorkshopQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const WORKSHOP_QUIZ: WorkshopQuizQuestion[] = [
  {
    id: 'wq1',
    question: 'How many career levels and annual steps per level make up the FAZAD Teacher Career Framework?',
    options: [
      '5 levels with 3 steps each',
      '7 levels with 4 annual steps each',
      '6 levels with 5 annual steps each',
      '10 levels with 2 annual steps each',
    ],
    correctIndex: 1,
    explanation: 'The framework has 7 levels (Teaching Assistant to Principal), each containing 4 annual steps.',
  },
  {
    id: 'wq2',
    question: 'What is required on the portal before the school admin can grant an annual step increment?',
    options: [
      'Completing the Staff Workshop Course with a score of at least 70%',
      'Buying a new laptop from the school store',
      'Writing a paper letter to parents',
      'No prerequisite is needed',
    ],
    correctIndex: 0,
    explanation: 'The system strictly enforces workshop_completed = true (score ≥ 70%) before any step increment.',
  },
  {
    id: 'wq3',
    question: 'Starting from which career level is TRCN registration required?',
    options: [
      'Level 1 (Teaching Assistant)',
      'Level 3 (Classroom Teacher)',
      'Level 6 (Vice Principal) only',
      'TRCN is never required',
    ],
    correctIndex: 1,
    explanation: 'Valid TRCN registration is required from Level 3 (Classroom Teacher) through Level 7 (Principal).',
  },
  {
    id: 'wq4',
    question: 'Which teacher can view a staff member’s salary bank account details on the portal?',
    options: [
      'Every parent and student',
      'All teachers can see everyone’s bank account',
      'Only the School Admin and that individual staff member',
      'Public website visitors',
    ],
    correctIndex: 2,
    explanation: 'Row-level security restricts bank account details strictly to Admin and the owning teacher.',
  },
  {
    id: 'wq5',
    question: 'How does the automatic staff uniform payment policy work?',
    options: [
      'The uniform fee is tracked in a ledger and automatically flips to PAID once deductions/payments reach the full fee',
      'Staff must pay in cash before their first lesson or they cannot log in',
      'Uniform fees are ignored by the portal',
      'Uniform fees double every term automatically',
    ],
    correctIndex: 0,
    explanation: 'Each recorded salary deduction or payment recalculates the paid total and flips status to PAID when cleared.',
  },
  {
    id: 'wq6',
    question: 'What happens when a teacher at Step 4 completes the workshop and meets the appraisal score for promotion?',
    options: [
      'They stay at Step 4 forever',
      'They drop back to Level 1 Step 1',
      'They advance to the next Career Level at Step 1',
      'Their account is archived',
    ],
    correctIndex: 2,
    explanation: 'Advancing past Step 4 promotes the teacher to Level + 1, Step 1 (up to Level 7: Principal, Step 4).',
  },
];
