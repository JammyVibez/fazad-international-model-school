import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Banknote,
  CheckCircle2,
  FileText,
  GraduationCap,
  Printer,
  ShieldCheck,
  Shirt,
  XCircle,
} from 'lucide-react';
import { Alert } from '../components/Alert';
import {
  AppointmentLetterDoc,
  DocumentPrintModal,
  EmploymentFormDoc,
} from '../components/SchoolDocuments';
import {
  CAREER_LEVELS,
  computeCompensation,
  evaluatePromotionReadiness,
  formatNaira,
} from '../lib/careerFramework';
import {
  fetchMyTeacherProfile,
  fetchUniformPayments,
} from '../lib/schoolApi';
import { useRealtimeTables } from '../lib/useRealtime';
import { formatDate, getErrorMessage } from '../lib/utils';
import type { StaffUniformPayment, TeacherRecord } from '../types';
import { AdminLoading, AdminPageHeader } from '../admin/AdminUi';

export function PortalCareerPage() {
  const [teacher, setTeacher] = useState<TeacherRecord | null>(null);
  const [payments, setPayments] = useState<StaffUniformPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [printMode, setPrintMode] = useState<'appointment' | 'employment' | null>(null);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const profile = await fetchMyTeacherProfile();
      setTeacher(profile);
      if (profile) {
        const ledger = await fetchUniformPayments(profile.id);
        setPayments(ledger);
      } else {
        setPayments([]);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeTables(['teachers', 'staff_uniform_payments', 'staff_workshop_completions'], () => {
    void load(true);
  });

  if (loading) return <AdminLoading label="Loading your career profile…" />;

  if (!teacher) {
    return (
      <>
        <AdminPageHeader
          title="My Career Profile"
          description="View your Level, Step, promotion criteria, duty-post allowance, salary bank account, and uniform status."
        />
        {error && <Alert tone="error" title="Could not load profile">{error}</Alert>}
        <Alert tone="info" title="Staff record not yet linked">
          Your portal account is not yet linked to a staff record in the Teachers Directory. Please ask the school administrator to link your account so your Level, Step, Appointment Letter, and Staff Workshop progress appear here.
        </Alert>
      </>
    );
  }

  const comp = computeCompensation(teacher.career_level, teacher.career_step, teacher.duty_allowance);
  const readiness = evaluatePromotionReadiness(teacher);
  const uniformBalance = Math.max(0, teacher.uniform_fee_amount - teacher.uniform_paid_amount);
  const uniformPct = teacher.uniform_fee_amount > 0
    ? Math.min(100, Math.round((teacher.uniform_paid_amount / teacher.uniform_fee_amount) * 100))
    : 100;

  return (
    <>
      <AdminPageHeader
        title="My Career & Grading Profile"
        description={`Staff ID: ${teacher.staff_id} · Level ${comp.level}: ${comp.spec.title} (Step ${comp.step} of 4)`}
        actions={
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn--navy btn--sm" onClick={() => setPrintMode('appointment')}>
              <Printer size={15} /> Appointment Letter
            </button>
            <button type="button" className="btn btn--outline-navy btn--sm" onClick={() => setPrintMode('employment')}>
              <FileText size={15} /> Employment Form
            </button>
          </div>
        }
      />
      {error && <Alert tone="error" title="Error">{error}</Alert>}

      <div className="admin-stats-grid">
        <div className="admin-stat admin-stat--navy">
          <span className="admin-stat__icon" aria-hidden="true"><GraduationCap size={20} /></span>
          <strong className="admin-stat__value">L{comp.level} · S{comp.step}</strong>
          <span className="admin-stat__label">{comp.spec.title}</span>
        </div>
        <div className="admin-stat admin-stat--blue">
          <span className="admin-stat__icon" aria-hidden="true"><Banknote size={20} /></span>
          <strong className="admin-stat__value">{formatNaira(comp.grossMonthly)}</strong>
          <span className="admin-stat__label">Gross Monthly Pay</span>
        </div>
        <div className="admin-stat admin-stat--gold">
          <span className="admin-stat__icon" aria-hidden="true"><Award size={20} /></span>
          <strong className="admin-stat__value">{teacher.appraisal_score}%</strong>
          <span className="admin-stat__label">Appraisal Score</span>
        </div>
        <div className="admin-stat admin-stat--green">
          <span className="admin-stat__icon" aria-hidden="true"><Shirt size={20} /></span>
          <strong className="admin-stat__value" style={{ textTransform: 'uppercase' }}>{teacher.uniform_status}</strong>
          <span className="admin-stat__label">Staff Uniform Status</span>
        </div>
      </div>

      {/* Career Track Progress Bar */}
      <div className="admin-card" style={{ marginTop: 20 }}>
        <div className="admin-card__head">
          <div>
            <h2>7-Level Progression Ladder</h2>
            <p>Next target: <strong>{readiness.label}</strong></p>
          </div>
          <Link to="/portal/workshop" className="btn btn--gold btn--sm">
            {teacher.workshop_completed ? 'View Workshop & Certificate' : 'Take Mandatory Workshop'}
            <ArrowRight size={15} />
          </Link>
        </div>
        <div className="admin-card__body">
          <div className="ladder-track">
            {CAREER_LEVELS.map((lvl) => {
              const isCurrent = lvl.level === teacher.career_level;
              const isDone = lvl.level < teacher.career_level;
              return (
                <div
                  key={lvl.level}
                  className={`ladder-step ${isCurrent ? 'is-current' : ''} ${isDone ? 'is-done' : ''}`}
                >
                  <span className="ladder-step__badge">L{lvl.level}</span>
                  <strong>{lvl.title}</strong>
                  {isCurrent && (
                    <div className="ladder-substeps">
                      {[1, 2, 3, 4].map((s) => (
                        <span key={s} className={s <= teacher.career_step ? 'is-active' : ''}>S{s}</span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="admin-two-col" style={{ marginTop: 20 }}>
        {/* Promotion Criteria Checklist */}
        <div className="admin-card">
          <div className="admin-card__head">
            <div>
              <h2>Promotion Criteria</h2>
              <p>Requirements for advancing from Level {comp.level} Step {comp.step}</p>
            </div>
          </div>
          <div className="admin-card__body">
            <ul className="criteria-checklist">
              <li className={readiness.workshopMet ? 'is-met' : ''}>
                {readiness.workshopMet ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                <div>
                  <strong>Staff Workshop Course (≥ 70%)</strong>
                  <small>
                    {readiness.workshopMet
                      ? `Completed (${Math.round(teacher.workshop_score)}%) on ${formatDate(teacher.workshop_completed_at || '')}`
                      : 'Required before any annual step increment can be granted'}
                  </small>
                </div>
              </li>
              <li className={readiness.appraisalMet ? 'is-met' : ''}>
                {readiness.appraisalMet ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                <div>
                  <strong>Appraisal Score (Target ≥ {readiness.appraisalTarget}%)</strong>
                  <small>Current recorded appraisal score: {teacher.appraisal_score}%</small>
                </div>
              </li>
              <li className={readiness.trcnMet ? 'is-met' : ''}>
                {readiness.trcnMet ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                <div>
                  <strong>TRCN Registration {comp.spec.trcnRequired ? '(Required)' : '(Optional at this level)'}</strong>
                  <small>{teacher.trcn_registered ? `Registered · ${teacher.trcn_number || 'Verified'}` : 'Not yet registered'}</small>
                </div>
              </li>
              <li className="is-met">
                <CheckCircle2 size={18} />
                <div>
                  <strong>Qualification Benchmark</strong>
                  <small>Yours: {teacher.qualification || '—'} · Recommended: {comp.spec.minQualification}</small>
                </div>
              </li>
            </ul>
          </div>
        </div>

        {/* Duty-Post Allowances & Compensation Breakdown */}
        <div className="admin-card">
          <div className="admin-card__head">
            <div>
              <h2>Compensation & Duty Allowance</h2>
              <p>Confidential monthly payroll breakdown</p>
            </div>
          </div>
          <div className="admin-card__body">
            <div className="enquiry-detail-grid">
              <div><span>Basic Salary (L{comp.level}·S{comp.step})</span><strong>{formatNaira(comp.basicSalary)}</strong></div>
              <div><span>Duty Post</span><strong>{teacher.duty_post || 'None'}</strong></div>
              <div><span>Duty-Post Allowance</span><strong>{formatNaira(comp.allowance)}</strong></div>
              <div><span>Gross Monthly Total</span><strong style={{ color: '#0ea5e9' }}>{formatNaira(comp.grossMonthly)}</strong></div>
              <div><span>Annual Gross Equivalent</span><strong>{formatNaira(comp.grossAnnual)}</strong></div>
              <div><span>Employment Date</span><strong>{formatDate(teacher.employment_date || '')}</strong></div>
            </div>

            <div className="bank-private-note">
              <ShieldCheck size={17} aria-hidden="true" />
              <div>
                <strong>Salary Bank Account (Private to You & Admin)</strong>
                <p>
                  {teacher.bank_name ? `${teacher.bank_name} · ${teacher.account_name} · ${teacher.account_number}` : 'Not on file yet — ask Admin to update your Employment Form.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Automatic Staff Uniform Payment Card */}
      <div className="admin-card" style={{ marginTop: 20 }}>
        <div className="admin-card__head">
          <div>
            <h2>Staff Uniform Auto-Payment Tracker</h2>
            <p>Monthly auto-deduction: {formatNaira(teacher.uniform_deduction_monthly)} until cleared</p>
          </div>
          <span className={`status-badge status-badge--${teacher.uniform_status === 'paid' ? 'published' : teacher.uniform_status === 'partial' ? 'info' : 'pending'}`}>
            {teacher.uniform_status.toUpperCase()}
          </span>
        </div>
        <div className="admin-card__body">
          <div className="enquiry-detail-grid" style={{ marginBottom: 14 }}>
            <div><span>Total Uniform Fee</span><strong>{formatNaira(teacher.uniform_fee_amount)}</strong></div>
            <div><span>Total Paid / Deducted</span><strong style={{ color: '#0284c7' }}>{formatNaira(teacher.uniform_paid_amount)}</strong></div>
            <div><span>Outstanding Balance</span><strong style={{ color: uniformBalance > 0 ? '#ea580c' : '#15803d' }}>{formatNaira(uniformBalance)}</strong></div>
            <div><span>Progress</span><strong>{uniformPct}% cleared</strong></div>
          </div>
          <div className="progress-bar-track">
            <div className="progress-bar-fill" style={{ width: `${uniformPct}%` }} />
          </div>
          {payments.length > 0 && (
            <div className="table-wrap" style={{ marginTop: 16 }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Period</th>
                    <th>Method</th>
                    <th>Amount</th>
                    <th>Note</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td><strong>{p.period_label || '—'}</strong></td>
                      <td style={{ textTransform: 'capitalize' }}>{p.method.replace(/_/g, ' ')}</td>
                      <td><strong>{formatNaira(p.amount)}</strong></td>
                      <td>{p.note || '—'}</td>
                      <td>{formatDate(p.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {printMode === 'appointment' && (
        <DocumentPrintModal title={`Appointment Letter — ${teacher.full_name}`} onClose={() => setPrintMode(null)}>
          <AppointmentLetterDoc teacher={teacher} />
        </DocumentPrintModal>
      )}
      {printMode === 'employment' && (
        <DocumentPrintModal title={`Employment Form — ${teacher.full_name}`} onClose={() => setPrintMode(null)}>
          <EmploymentFormDoc teacher={teacher} />
        </DocumentPrintModal>
      )}
    </>
  );
}
