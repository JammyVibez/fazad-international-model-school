import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X } from 'lucide-react';
import { useSiteData } from '../context/DataContext';
import { computeCompensation, formatNaira } from '../lib/careerFramework';
import { generateResumptionPack } from '../lib/resumptionItems';
import { getAdmissionDocumentUrl } from '../lib/schoolApi';
import { formatDate, initials, todayISO } from '../lib/utils';
import {
  CURRENT_SESSION,
  type StaffApplication,
  type StudentRecord,
  type TeacherRecord,
  type WaecRegistration,
} from '../types';

function DocShell({
  label,
  title,
  refCode,
  children,
}: {
  label: string;
  title: string;
  refCode?: string;
  children: ReactNode;
}) {
  const { content } = useSiteData();
  const logo = content.school.logoUrl || '/logo.png';
  const printedDate = formatDate(todayISO());

  return (
    <article className="sheet doc-sheet" aria-label={label}>
      <span className="sheet__frame sheet__frame--gold" aria-hidden="true" />
      <span className="sheet__frame sheet__frame--navy" aria-hidden="true" />
      <div className="sheet__watermark-wrap" aria-hidden="true">
        <img className="sheet__watermark" src={logo} alt="" />
      </div>
      <div className="sheet__content">
        <header className="report-masthead">
          <div className="report-masthead__crest">
            <img src={logo} alt={`${content.school.name} crest`} />
          </div>
          <div className="report-masthead__school">
            <h2>{content.school.name}</h2>
            <span className="report-rule" aria-hidden="true" />
            <p className="report-masthead__address">{content.contact.address}</p>
            <p className="report-masthead__phones">TEL: {content.contact.phones.join(' · ')}</p>
            <p className="report-masthead__motto">{content.school.motto}</p>
          </div>
          <div className="report-term-card">
            <div>
              <span>Session</span>
              <strong>{CURRENT_SESSION}</strong>
            </div>
            <div>
              <span>{refCode ? 'Reference' : 'Date'}</span>
              <strong style={{ fontSize: refCode ? '0.68rem' : undefined }}>{refCode || printedDate}</strong>
            </div>
          </div>
        </header>

        <div className="report-banner">
          <span aria-hidden="true" />
          <strong>{title}</strong>
          <span aria-hidden="true" />
        </div>

        {children}

        <footer className="report-foot">
          <p className="report-footer-line">
            Official Document · {content.school.name} · Generated {printedDate} · Valid without unauthorized alteration
          </p>
        </footer>
      </div>
    </article>
  );
}

function SignatureRow({ leftLabel, rightLabel = 'Principal — Signed' }: { leftLabel: string; rightLabel?: string }) {
  const { content } = useSiteData();
  const stampName = content.school.shortName || content.school.name;
  const printedDate = formatDate(todayISO());

  return (
    <div className="report-signatures doc-signatures">
      <div className="report-signature-col"><span>{leftLabel}</span></div>
      <div className="report-stamp" aria-hidden="true">
        <strong>{stampName}</strong>
        <span>Official</span>
        <em>{printedDate}</em>
      </div>
      <div className="report-signature-col"><span>{rightLabel}</span></div>
    </div>
  );
}

function usePassportSrc(passportUrl?: string, passportPath?: string) {
  const [src, setSrc] = useState<string | null>(passportUrl || null);
  useEffect(() => {
    let active = true;
    if (passportUrl) {
      setSrc(passportUrl);
      return;
    }
    if (!passportPath) {
      setSrc(null);
      return;
    }
    void getAdmissionDocumentUrl(passportPath, 3600).then((url) => {
      if (active) setSrc(url);
    });
    return () => {
      active = false;
    };
  }, [passportUrl, passportPath]);
  return src;
}

// ---------------------------------------------------------------------------
// 1. Official Admission Form (Pre-filled or Blank Printable)
// ---------------------------------------------------------------------------

export function AdmissionFormDoc({ student }: { student?: Partial<StudentRecord> | null }) {
  const photo = usePassportSrc(student?.passport_url, student?.passport_path);
  const name = student?.full_name || '';

  return (
    <DocShell
      label={`Admission form${name ? ` for ${name}` : ''}`}
      title="Student Admission Registration Form"
      refCode={student?.admission_number || 'NEW APPLICATION'}
    >
      <section className="doc-identity-row">
        <div className="doc-field-grid">
          <div className="doc-field"><span>Student’s Full Name</span><strong>{name || '____________________________'}</strong></div>
          <div className="doc-field"><span>Admission Number</span><strong>{student?.admission_number || 'To be assigned on approval'}</strong></div>
          <div className="doc-field"><span>Class Applying / Admitted</span><strong>{student?.class_level || '__________________'}</strong></div>
          <div className="doc-field"><span>Gender</span><strong>{student?.gender || 'Male / Female'}</strong></div>
          <div className="doc-field"><span>Date of Birth</span><strong>{student?.date_of_birth ? formatDate(student.date_of_birth) : '____ / ____ / ______'}</strong></div>
          <div className="doc-field"><span>Admission Status</span><strong>{(student?.status || 'Applicant').toUpperCase()}</strong></div>
        </div>
        <div className="report-photo doc-passport">
          {photo ? (
            <img src={photo} alt={name || 'Student passport'} />
          ) : (
            <span className="report-photo__fallback">
              {name ? <strong>{initials(name)}</strong> : null}
              <small>Affix Passport</small>
            </span>
          )}
        </div>
      </section>

      <div className="doc-section">
        <h3 className="doc-section__title">Parent / Guardian Information</h3>
        <div className="doc-field-grid doc-field-grid--2">
          <div className="doc-field"><span>Parent / Guardian Full Name</span><strong>{student?.parent_name || '____________________________'}</strong></div>
          <div className="doc-field"><span>Phone Number</span><strong>{student?.phone || '____________________________'}</strong></div>
          <div className="doc-field"><span>Email Address</span><strong>{student?.email || '____________________________'}</strong></div>
          <div className="doc-field"><span>Residential Address</span><strong>____________________________</strong></div>
        </div>
      </div>

      <div className="doc-section">
        <h3 className="doc-section__title">Supporting Documents Checklist</h3>
        <ul className="doc-check-grid">
          <li><span className="doc-checkbox">{photo ? '✓' : ''}</span> Passport Photograph (Compulsory)</li>
          <li><span className="doc-checkbox">{student?.birth_cert_path ? '✓' : ''}</span> Birth Certificate (Optional)</li>
          <li><span className="doc-checkbox">{student?.prev_report_path ? '✓' : ''}</span> Previous School Report Card (Optional)</li>
          <li><span className="doc-checkbox">{student?.transfer_cert_path ? '✓' : ''}</span> Transfer Certificate (Optional)</li>
          <li><span className="doc-checkbox">{student?.payment_proof_path ? '✓' : ''}</span> Proof of Payment (Optional)</li>
          <li><span className="doc-checkbox" /> Medical / Immunization Card (Optional)</li>
        </ul>
      </div>

      <div className="doc-section">
        <h3 className="doc-section__title">Declaration & Undertaking</h3>
        <p className="doc-paragraph">
          I hereby certify that the information supplied above is true and accurate. I agree that my ward will abide by the
          academic, behavioural, uniform, and attendance standards of the school. I understand that admission numbers follow
          the official format <strong>FIMS/CLASS/YEAR/ADM_NO</strong> and are issued upon administrative approval.
        </p>
      </div>

      <SignatureRow leftLabel="Parent / Guardian Signature & Date" rightLabel="Registrar / Principal" />
    </DocShell>
  );
}

// ---------------------------------------------------------------------------
// 2. Official Admission Offer Letter
// ---------------------------------------------------------------------------

export function AdmissionLetterDoc({ student }: { student: StudentRecord }) {
  const { content } = useSiteData();
  const photo = usePassportSrc(student.passport_url, student.passport_path);
  const pack = generateResumptionPack(student.class_level);
  const issueDate = formatDate(student.created_at || todayISO());

  return (
    <DocShell
      label={`Admission letter for ${student.full_name}`}
      title="Provisional Offer of Admission Letter"
      refCode={student.admission_number}
    >
      <div className="doc-letter-head">
        <div>
          <p className="doc-letter-meta"><strong>Date:</strong> {issueDate}</p>
          <p className="doc-letter-meta"><strong>Admission No:</strong> {student.admission_number}</p>
          <p className="doc-letter-meta"><strong>To:</strong> {student.parent_name || 'Parent / Guardian'}</p>
          <p className="doc-letter-meta"><strong>Student:</strong> {student.full_name}</p>
          <p className="doc-letter-meta"><strong>Class Admitted:</strong> {student.class_level} ({pack.stage})</p>
        </div>
        <div className="report-photo doc-passport">
          {photo ? (
            <img src={photo} alt={student.full_name} />
          ) : (
            <span className="report-photo__fallback">
              <strong>{initials(student.full_name)}</strong>
              <small>Passport</small>
            </span>
          )}
        </div>
      </div>

      <p className="doc-salutation">Dear {student.parent_name || 'Parent / Guardian'},</p>

      <h3 className="doc-letter-subject">
        OFFER OF ADMISSION INTO {student.class_level.toUpperCase()} — {CURRENT_SESSION} ACADEMIC SESSION
      </h3>

      <p className="doc-paragraph">
        We are delighted to congratulate you and inform you that <strong>{student.full_name}</strong> has been offered
        admission into <strong>{student.class_level}</strong> at <strong>{content.school.name}</strong> for the{' '}
        <strong>{CURRENT_SESSION}</strong> academic session. Your official student admission number is{' '}
        <strong>{student.admission_number}</strong>. Please quote this number on all fee receipts, portal logins,
        report cards, and official correspondence.
      </p>

      <div className="doc-section">
        <h3 className="doc-section__title">Next Steps Before Resumption</h3>
        <ol className="doc-numbered-list">
          <li>Complete payment of applicable fees (School Fee, Report Card Fee, Software Fee & Sportswear Fee) and upload your payment receipt via the school Fees Portal.</li>
          <li>Download the automatically generated <strong>Items to Resume With & Learning Materials Checklist</strong> for {student.class_level}.</li>
          <li>Report with complete uniform, sportswear, labelled learning materials, and your child’s admission letter on resumption day ({pack.reportingNote}).</li>
          <li>Keep your child’s student portal account active to view results, attendance, assignments, and official ID card.</li>
        </ol>
      </div>

      <p className="doc-paragraph">
        At {content.school.name}, we live by our motto: <em>“{content.school.motto}”</em>. We welcome{' '}
        <strong>{student.full_name}</strong> warmly into our learning community and wish them a joyful, disciplined, and
        high-achieving academic journey.
      </p>

      <SignatureRow leftLabel="Parent Acceptance Signature" rightLabel="Principal — Signed" />
    </DocShell>
  );
}

// ---------------------------------------------------------------------------
// 3. Automatic Resumption Items & Learning Materials Checklist
// ---------------------------------------------------------------------------

export function ResumptionChecklistDoc({ classLevel, studentName }: { classLevel: string; studentName?: string }) {
  const pack = generateResumptionPack(classLevel);

  return (
    <DocShell
      label={`Resumption checklist for ${pack.classLabel}`}
      title="Resumption Items & Learning Materials Checklist"
      refCode={pack.classLabel}
    >
      <div className="doc-highlight-strip">
        <div><span>Class</span><strong>{pack.classLabel}</strong></div>
        <div><span>Section</span><strong>{pack.stage}</strong></div>
        {studentName ? <div><span>Student</span><strong>{studentName}</strong></div> : <div><span>Session</span><strong>{CURRENT_SESSION}</strong></div>}
      </div>

      <p className="doc-paragraph" style={{ marginTop: 12 }}>
        <strong>Resumption Note:</strong> {pack.sessionNote} {pack.reportingNote}
      </p>

      {pack.categories.map((cat) => (
        <div className="doc-section" key={cat.title}>
          <h3 className="doc-section__title">{cat.title}</h3>
          <table className="report-table doc-table">
            <thead>
              <tr>
                <th style={{ width: 42 }}>Done</th>
                <th style={{ textAlign: 'left' }}>Item / Material</th>
                <th style={{ width: 120 }}>Quantity</th>
                <th style={{ width: 110 }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {cat.items.map((item) => (
                <tr key={item.name}>
                  <td><span className="doc-checkbox doc-checkbox--inline" /></td>
                  <td style={{ textAlign: 'left' }}>
                    <strong>{item.name}</strong>
                    {item.note && <div className="doc-subnote">{item.note}</div>}
                  </td>
                  <td>{item.quantity}</td>
                  <td>
                    <span className={`doc-tag ${item.required ? 'doc-tag--required' : 'doc-tag--optional'}`}>
                      {item.required ? 'Required' : 'Optional'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}

      <p className="doc-paragraph">
        <strong>School Uniforms & Books Reminder:</strong> Official school uniforms, sportswear, textbooks, and stationery
        may be reserved online through the School Store page before resumption day.
      </p>
    </DocShell>
  );
}

// ---------------------------------------------------------------------------
// 4. Staff Employment Form (with Bank Account Details for Salary Payment)
// ---------------------------------------------------------------------------

export function EmploymentFormDoc({
  teacher,
  application,
}: {
  teacher?: Partial<TeacherRecord> | null;
  application?: Partial<StaffApplication> | null;
}) {
  const fullName = teacher?.full_name || application?.full_name || '';
  const email = teacher?.email || application?.email || '';
  const phone = teacher?.phone || application?.phone || '';
  const qual = teacher?.qualification || application?.qualification || '';
  const subject = teacher?.subject || application?.subject_specialty || '';
  const homeAddress = teacher?.home_address || application?.home_address || '';
  const dob = teacher?.date_of_birth || application?.date_of_birth || '';
  const gender = teacher?.gender || application?.gender || '';
  const trcnReg = teacher?.trcn_registered ?? application?.trcn_registered ?? false;
  const trcnNo = teacher?.trcn_number || application?.trcn_number || '';
  const bankName = teacher?.bank_name || application?.bank_name || '';
  const acctName = teacher?.account_name || application?.account_name || '';
  const acctNo = teacher?.account_number || application?.account_number || '';
  const nok = teacher?.next_of_kin || application?.next_of_kin || '';
  const refName = teacher?.referee_name || application?.referee_name || '';
  const refPhone = teacher?.referee_phone || application?.referee_phone || '';
  const refCode = teacher?.staff_id || application?.reference || 'STAFF FORM';

  return (
    <DocShell label={`Employment form${fullName ? ` for ${fullName}` : ''}`} title="Staff Employment & Payroll Form" refCode={refCode}>
      <div className="doc-section">
        <h3 className="doc-section__title">Personal & Professional Details</h3>
        <div className="doc-field-grid doc-field-grid--2">
          <div className="doc-field"><span>Full Name</span><strong>{fullName || '__________________________'}</strong></div>
          <div className="doc-field"><span>Staff / Application Ref</span><strong>{refCode}</strong></div>
          <div className="doc-field"><span>Email Address</span><strong>{email || '__________________________'}</strong></div>
          <div className="doc-field"><span>Phone Number</span><strong>{phone || '__________________________'}</strong></div>
          <div className="doc-field"><span>Gender</span><strong>{gender || 'Male / Female'}</strong></div>
          <div className="doc-field"><span>Date of Birth</span><strong>{dob ? formatDate(dob) : '____ / ____ / ______'}</strong></div>
          <div className="doc-field"><span>Highest Qualification</span><strong>{qual || '__________________________'}</strong></div>
          <div className="doc-field"><span>Subject / Specialty</span><strong>{subject || '__________________________'}</strong></div>
          <div className="doc-field"><span>TRCN Registered</span><strong>{fullName ? (trcnReg ? 'Yes' : 'No') : 'Yes / No'}</strong></div>
          <div className="doc-field"><span>TRCN Certificate No</span><strong>{trcnNo || '__________________________'}</strong></div>
          <div className="doc-field" style={{ gridColumn: '1 / -1' }}><span>Residential Address</span><strong>{homeAddress || '______________________________________________________'}</strong></div>
        </div>
      </div>

      <div className="doc-section doc-section--accent">
        <h3 className="doc-section__title">Bank Account Details for Staff Salary Payment (Confidential)</h3>
        <div className="doc-field-grid doc-field-grid--3">
          <div className="doc-field"><span>Bank Name</span><strong>{bankName || '____________________'}</strong></div>
          <div className="doc-field"><span>Account Name</span><strong>{acctName || '____________________'}</strong></div>
          <div className="doc-field"><span>Account Number (10 Digits)</span><strong>{acctNo || '____________________'}</strong></div>
        </div>
        <p className="doc-subnote" style={{ marginTop: 8 }}>
          Confidential HR record: Salary bank details are restricted strictly to School Administration and the individual staff member.
        </p>
      </div>

      <div className="doc-section">
        <h3 className="doc-section__title">Next of Kin & Referee</h3>
        <div className="doc-field-grid doc-field-grid--2">
          <div className="doc-field"><span>Next of Kin (Name & Phone)</span><strong>{nok || '__________________________'}</strong></div>
          <div className="doc-field"><span>Referee Name</span><strong>{refName || '__________________________'}</strong></div>
          <div className="doc-field"><span>Referee Phone</span><strong>{refPhone || '__________________________'}</strong></div>
          <div className="doc-field"><span>Uniform Auto-Deduction Consent</span><strong>Agreed (Monthly Salary Schedule)</strong></div>
        </div>
      </div>

      <SignatureRow leftLabel="Applicant / Staff Signature" rightLabel="Admin / Principal" />
    </DocShell>
  );
}

// ---------------------------------------------------------------------------
// 5. Official Staff Appointment Letter
// ---------------------------------------------------------------------------

export function AppointmentLetterDoc({ teacher }: { teacher: TeacherRecord }) {
  const { content } = useSiteData();
  const comp = computeCompensation(teacher.career_level, teacher.career_step, teacher.duty_allowance);
  const balance = Math.max(0, teacher.uniform_fee_amount - teacher.uniform_paid_amount);

  return (
    <DocShell
      label={`Appointment letter for ${teacher.full_name}`}
      title="Official Letter of Appointment"
      refCode={teacher.staff_id}
    >
      <div className="doc-letter-head">
        <div>
          <p className="doc-letter-meta"><strong>Date:</strong> {formatDate(teacher.employment_date || todayISO())}</p>
          <p className="doc-letter-meta"><strong>Staff ID:</strong> {teacher.staff_id}</p>
          <p className="doc-letter-meta"><strong>To:</strong> {teacher.full_name}</p>
          <p className="doc-letter-meta"><strong>Email / Phone:</strong> {teacher.email || '—'} · {teacher.phone || '—'}</p>
        </div>
      </div>

      <p className="doc-salutation">Dear {teacher.full_name},</p>

      <h3 className="doc-letter-subject">
        OFFER OF APPOINTMENT AS {comp.spec.title.toUpperCase()} (LEVEL {comp.level}, STEP {comp.step})
      </h3>

      <p className="doc-paragraph">
        Following your application and review by Management, <strong>{content.school.name}</strong> is pleased to offer you
        appointment as <strong>{comp.spec.title}</strong> ({teacher.subject || 'Academic Department'}) effective{' '}
        <strong>{formatDate(teacher.employment_date || todayISO())}</strong>. You are assigned to{' '}
        <strong>{teacher.class_level || 'School Academic Team'}</strong> with Staff ID <strong>{teacher.staff_id}</strong>.
      </p>

      <div className="doc-section">
        <h3 className="doc-section__title">Remuneration, Grading & Payroll Account</h3>
        <div className="doc-field-grid doc-field-grid--2">
          <div className="doc-field"><span>Career Grade</span><strong>Level {comp.level}: {comp.spec.title} · Step {comp.step} of 4</strong></div>
          <div className="doc-field"><span>Duty Post</span><strong>{teacher.duty_post || 'None'}</strong></div>
          <div className="doc-field"><span>Monthly Basic Salary</span><strong>{formatNaira(comp.basicSalary)}</strong></div>
          <div className="doc-field"><span>Duty-Post Allowance</span><strong>{formatNaira(comp.allowance)} / month</strong></div>
          <div className="doc-field"><span>Gross Monthly Pay</span><strong>{formatNaira(comp.grossMonthly)}</strong></div>
          <div className="doc-field"><span>TRCN Status</span><strong>{teacher.trcn_registered ? `Registered (${teacher.trcn_number || 'Verified'})` : 'Pending Registration'}</strong></div>
          <div className="doc-field" style={{ gridColumn: '1 / -1' }}>
            <span>Payroll Bank Account (Confidential)</span>
            <strong>{teacher.bank_name || '—'} · {teacher.account_name || '—'} · {teacher.account_number || '—'}</strong>
          </div>
        </div>
      </div>

      <div className="doc-section">
        <h3 className="doc-section__title">Key Terms of Service</h3>
        <ol className="doc-numbered-list">
          <li>
            <strong>Automatic Staff Uniform Payment:</strong> Official staff uniform package fee of{' '}
            <strong>{formatNaira(teacher.uniform_fee_amount)}</strong> is settled automatically via monthly salary deductions of{' '}
            <strong>{formatNaira(teacher.uniform_deduction_monthly)}</strong> until cleared (current balance:{' '}
            <strong>{balance === 0 ? 'PAID IN FULL' : formatNaira(balance)}</strong>).
          </li>
          <li>
            <strong>Mandatory Staff Workshop Before Increment:</strong> Every annual step increment (Steps 1→4) and level
            promotion (Levels 1→7) strictly requires completion of the interactive <strong>Staff Workshop Course</strong> on
            your Teacher Portal with a minimum score of <strong>70%</strong>, alongside satisfactory appraisal scores.
          </li>
          <li>
            <strong>Professional Conduct:</strong> Uphold punctuality, lesson preparation, student safeguarding, and
            confidentiality of student and school records at all times.
          </li>
        </ol>
      </div>

      <p className="doc-paragraph">
        Please sign below to indicate your acceptance of this appointment and its terms. Welcome to {content.school.name}.
      </p>

      <SignatureRow leftLabel="Staff Acceptance Signature & Date" rightLabel="Principal — Signed" />
    </DocShell>
  );
}

// ---------------------------------------------------------------------------
// 6. Staff Workshop Completion Certificate
// ---------------------------------------------------------------------------

export function WorkshopCertificateDoc({
  teacherName,
  staffId,
  levelTitle,
  score,
  completedAt,
}: {
  teacherName: string;
  staffId: string;
  levelTitle: string;
  score: number;
  completedAt?: string | null;
}) {
  return (
    <DocShell
      label={`Workshop certificate for ${teacherName}`}
      title="Certificate of Staff Workshop Completion"
      refCode={staffId}
    >
      <div className="doc-certificate-body">
        <p className="doc-cert-eyebrow">This is to proudly certify that</p>
        <h2 className="doc-cert-name">{teacherName}</h2>
        <p className="doc-cert-id">Staff ID: {staffId} · {levelTitle}</p>
        <p className="doc-paragraph" style={{ textAlign: 'center', maxWidth: 560, margin: '14px auto' }}>
          has successfully completed all 6 interactive modules of the{' '}
          <strong>Teacher Career Progression & Grading Framework Workshop</strong> (Levels 1–7, Annual Steps 1–4, TRCN,
          Appraisal Standards, Duty-Post Allowances, and Uniform Payroll Policy) with an assessment score of:
        </p>
        <div className="doc-cert-score">{Math.round(score)}% — PASSED</div>
        <p className="doc-cert-note">
          Completed on {formatDate(completedAt || todayISO())}. This certificate satisfies the mandatory workshop prerequisite
          for consideration of the next annual step increment.
        </p>
      </div>
      <SignatureRow leftLabel="Staff Development Coordinator" rightLabel="Principal — Signed" />
    </DocShell>
  );
}

// ---------------------------------------------------------------------------
// 7. WAEC SSCE / BECE Candidate Registration Slip
// ---------------------------------------------------------------------------

export function WaecSlipDoc({ reg }: { reg: WaecRegistration }) {
  const photo = usePassportSrc(reg.passport_url, reg.passport_path);

  return (
    <DocShell
      label={`${reg.exam_type} registration slip for ${reg.student_name}`}
      title={`${reg.exam_type === 'SSCE' ? 'WAEC SSCE' : 'BECE (Junior WAEC)'} Candidate Registration Slip`}
      refCode={reg.reference}
    >
      <section className="doc-identity-row">
        <div className="doc-field-grid">
          <div className="doc-field"><span>Candidate Full Name</span><strong>{reg.student_name}</strong></div>
          <div className="doc-field"><span>Examination</span><strong>{reg.exam_type === 'SSCE' ? 'WAEC SSCE (Senior)' : 'BECE (Junior)'}</strong></div>
          <div className="doc-field"><span>Admission Number</span><strong>{reg.admission_number || '—'}</strong></div>
          <div className="doc-field"><span>Class / Session</span><strong>{reg.class_level} · {reg.exam_session}</strong></div>
          <div className="doc-field"><span>Date of Birth / Gender</span><strong>{formatDate(reg.date_of_birth)} · {reg.gender}</strong></div>
          <div className="doc-field"><span>State / LGA</span><strong>{[reg.state_of_origin, reg.lga].filter(Boolean).join(' · ') || '—'}</strong></div>
          <div className="doc-field"><span>Parent / Guardian</span><strong>{reg.parent_name} ({reg.parent_phone})</strong></div>
          <div className="doc-field"><span>Registration Status</span><strong>{reg.status.replace(/_/g, ' ').toUpperCase()}</strong></div>
        </div>
        <div className="report-photo doc-passport">
          {photo ? (
            <img src={photo} alt={reg.student_name} />
          ) : (
            <span className="report-photo__fallback">
              <strong>{initials(reg.student_name)}</strong>
              <small>Passport</small>
            </span>
          )}
        </div>
      </section>

      <div className="doc-section">
        <h3 className="doc-section__title">Registered Examination Subjects ({reg.subjects.length})</h3>
        <div className="doc-subjects-grid">
          {reg.subjects.map((sub, i) => (
            <div className="doc-subject-chip" key={sub}>
              <span>{i + 1}.</span> {sub}
            </div>
          ))}
        </div>
      </div>

      <SignatureRow leftLabel="Candidate Signature" rightLabel="Exam Officer / Principal" />
    </DocShell>
  );
}

// ---------------------------------------------------------------------------
// Portal Print Modal Wrapper
// ---------------------------------------------------------------------------

export function DocumentPrintModal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.classList.add('no-scroll');
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.classList.remove('no-scroll');
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return createPortal(
    <div className="admin-modal-backdrop doc-modal-backdrop" role="dialog" aria-modal="true" aria-label={title}>
      <div className="doc-modal-bar no-print">
        <strong>{title}</strong>
        <div className="doc-modal-bar__actions">
          <button type="button" className="btn btn--gold btn--sm" onClick={() => window.print()}>
            <Printer size={16} aria-hidden="true" /> Print / Save PDF
          </button>
          <button type="button" className="btn btn--outline-light btn--sm" onClick={onClose}>
            <X size={16} aria-hidden="true" /> Close
          </button>
        </div>
      </div>
      <div className="doc-modal-scroll">{children}</div>
    </div>,
    document.body,
  );
}
