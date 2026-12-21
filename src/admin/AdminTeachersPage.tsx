import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUpCircle,
  BookOpen,
  Briefcase,
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  KeyRound,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Shirt,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { Alert } from '../components/Alert';
import {
  AppointmentLetterDoc,
  DocumentPrintModal,
  EmploymentFormDoc,
} from '../components/SchoolDocuments';
import { Spinner } from '../components/Spinner';
import { createAccount, generatePortalPassword } from '../lib/api';
import {
  CAREER_LEVELS,
  DUTY_POSTS,
  computeCompensation,
  evaluatePromotionReadiness,
  formatNaira,
  getDutyPostAllowance,
  getLevelSpec,
} from '../lib/careerFramework';
import {
  appointStaffApplication,
  createTeacherRecord,
  deleteStaffApplication,
  deleteTeacherRecord,
  fetchStaffApplications,
  fetchTeachers,
  fetchUniformPayments,
  promoteTeacherStep,
  recordUniformDeduction,
  updateTeacherRecord,
} from '../lib/schoolApi';
import { useRealtimeTables } from '../lib/useRealtime';
import { formatDate, getErrorMessage, initials, phoneToTel } from '../lib/utils';
import {
  SCHOOL_CLASSES,
  TEACHER_STATUSES,
  type StaffApplication,
  type StaffUniformPayment,
  type TeacherRecord,
  type TeacherStatus,
  type UniformPaymentMethod,
} from '../types';
import {
  AdminEmpty,
  AdminField,
  AdminLoading,
  AdminPageHeader,
  ConfirmDialog,
} from './AdminUi';

interface TeacherFormState {
  full_name: string;
  email: string;
  phone: string;
  subject: string;
  class_level: string;
  qualification: string;
  staff_id: string;
  status: TeacherStatus;
  bank_name: string;
  account_name: string;
  account_number: string;
  career_level: number;
  career_step: number;
  trcn_registered: boolean;
  trcn_number: string;
  appraisal_score: number;
  duty_post: string;
  duty_allowance: number;
  uniform_fee_amount: number;
  uniform_deduction_monthly: number;
  home_address: string;
  next_of_kin: string;
}

const EMPTY_FORM: TeacherFormState = {
  full_name: '',
  email: '',
  phone: '',
  subject: '',
  class_level: '',
  qualification: '',
  staff_id: '',
  status: 'active',
  bank_name: '',
  account_name: '',
  account_number: '',
  career_level: 2,
  career_step: 1,
  trcn_registered: false,
  trcn_number: '',
  appraisal_score: 0,
  duty_post: 'None',
  duty_allowance: 0,
  uniform_fee_amount: 15000,
  uniform_deduction_monthly: 5000,
  home_address: '',
  next_of_kin: '',
};

interface CreatedCredentials {
  fullName: string;
  email: string;
  staffId: string;
  classLevel: string;
  password: string;
}

function statusLabel(status: TeacherStatus): string {
  if (status === 'on_leave') return 'On Leave';
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export function AdminTeachersPage() {
  const [tab, setTab] = useState<'directory' | 'applications' | 'framework'>('directory');
  const [rows, setRows] = useState<TeacherRecord[]>([]);
  const [apps, setApps] = useState<StaffApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | TeacherStatus>('all');
  const [classFilter, setClassFilter] = useState('all');

  // Add / Edit modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<TeacherRecord | null>(null);
  const [form, setForm] = useState<TeacherFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Uniform auto-payment modal
  const [uniformTarget, setUniformTarget] = useState<TeacherRecord | null>(null);
  const [uniformLedger, setUniformLedger] = useState<StaffUniformPayment[]>([]);
  const [uniformAmount, setUniformAmount] = useState('');
  const [uniformMethod, setUniformMethod] = useState<UniformPaymentMethod>('auto_salary_deduction');
  const [uniformPeriod, setUniformPeriod] = useState('');
  const [uniformNote, setUniformNote] = useState('');
  const [recordingUniform, setRecordingUniform] = useState(false);

  // Appoint staff application modal
  const [appointTarget, setAppointTarget] = useState<StaffApplication | null>(null);
  const [appointLevel, setAppointLevel] = useState(2);
  const [appointStep, setAppointStep] = useState(1);
  const [appointPost, setAppointPost] = useState('None');
  const [appointAllowance, setAppointAllowance] = useState(0);
  const [appointUniformFee, setAppointUniformFee] = useState(15000);
  const [appointClass, setAppointClass] = useState('');
  const [appointing, setAppointing] = useState(false);

  // Printable documents
  const [docPrint, setDocPrint] = useState<
    | { mode: 'appointment' | 'employment'; teacher: TeacherRecord }
    | { mode: 'app_form'; application: StaffApplication }
    | null
  >(null);

  // Portal login modal
  const [portalTarget, setPortalTarget] = useState<TeacherRecord | null>(null);
  const [portalEmail, setPortalEmail] = useState('');
  const [portalPassword, setPortalPassword] = useState('');
  const [showPortalPassword, setShowPortalPassword] = useState(true);
  const [creatingPortal, setCreatingPortal] = useState(false);
  const [portalError, setPortalError] = useState<string | null>(null);
  const [credentials, setCredentials] = useState<CreatedCredentials | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<TeacherRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const [teacherRows, appRows] = await Promise.all([
        fetchTeachers(),
        fetchStaffApplications(),
      ]);
      setRows(teacherRows);
      setApps(appRows);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeTables(['teachers', 'staff_applications', 'staff_uniform_payments', 'staff_workshop_completions'], () => {
    void load(true);
  });

  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => setSuccess(null), 5500);
    return () => window.clearTimeout(timer);
  }, [success]);

  const classList = useMemo(() => {
    const merged = new Set<string>(SCHOOL_CLASSES);
    for (const r of rows) if (r.class_level) merged.add(r.class_level);
    return [...merged];
  }, [rows]);

  const counts = useMemo(
    () => ({
      all: rows.length,
      active: rows.filter((r) => r.status === 'active').length,
      on_leave: rows.filter((r) => r.status === 'on_leave').length,
      inactive: rows.filter((r) => r.status === 'inactive').length,
      pendingApps: apps.filter((a) => a.status === 'new' || a.status === 'shortlisted').length,
    }),
    [rows, apps],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return rows.filter((row) => {
      const matchStatus = statusFilter === 'all' || row.status === statusFilter;
      const matchClass = classFilter === 'all' || row.class_level === classFilter;
      const matchQuery =
        !query ||
        [row.full_name, row.staff_id, row.subject, row.class_level, row.email, row.phone, row.qualification, row.duty_post]
          .join(' ')
          .toLowerCase()
          .includes(query);
      return matchStatus && matchClass && matchQuery;
    });
  }, [rows, search, statusFilter, classFilter]);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setEditorOpen(true);
  };

  const openEdit = (row: TeacherRecord) => {
    setEditing(row);
    setForm({
      full_name: row.full_name,
      email: row.email || '',
      phone: row.phone || '',
      subject: row.subject || '',
      class_level: row.class_level || '',
      qualification: row.qualification || '',
      staff_id: row.staff_id,
      status: row.status,
      bank_name: row.bank_name || '',
      account_name: row.account_name || '',
      account_number: row.account_number || '',
      career_level: row.career_level || 2,
      career_step: row.career_step || 1,
      trcn_registered: Boolean(row.trcn_registered),
      trcn_number: row.trcn_number || '',
      appraisal_score: Number(row.appraisal_score || 0),
      duty_post: row.duty_post || 'None',
      duty_allowance: Number(row.duty_allowance || 0),
      uniform_fee_amount: Number(row.uniform_fee_amount ?? 15000),
      uniform_deduction_monthly: Number(row.uniform_deduction_monthly ?? 5000),
      home_address: row.home_address || '',
      next_of_kin: row.next_of_kin || '',
    });
    setFormError(null);
    setEditorOpen(true);
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    if (form.full_name.trim().length < 2) {
      setFormError('Enter the teacher’s full name.');
      return;
    }
    setSaving(true);
    try {
      const hrPatch = {
        bank_name: form.bank_name.trim(),
        account_name: form.account_name.trim(),
        account_number: form.account_number.replace(/\D/g, '').slice(0, 10),
        career_level: form.career_level,
        career_step: form.career_step,
        trcn_registered: form.trcn_registered,
        trcn_number: form.trcn_number.trim().toUpperCase(),
        appraisal_score: Math.max(0, Math.min(100, Number(form.appraisal_score || 0))),
        duty_post: form.duty_post,
        duty_allowance: Math.max(0, Number(form.duty_allowance || 0)),
        uniform_fee_amount: Math.max(0, Number(form.uniform_fee_amount || 0)),
        uniform_deduction_monthly: Math.max(0, Number(form.uniform_deduction_monthly || 0)),
        home_address: form.home_address.trim(),
        next_of_kin: form.next_of_kin.trim(),
      };

      if (editing) {
        const updated = await updateTeacherRecord(editing.id, {
          full_name: form.full_name.trim(),
          email: form.email.trim().toLowerCase(),
          phone: form.phone.trim(),
          subject: form.subject.trim(),
          class_level: form.class_level.trim(),
          qualification: form.qualification.trim(),
          status: form.status,
          ...hrPatch,
        });
        setRows((current) => current.map((r) => (r.id === updated.id ? updated : r)));
        setSuccess(`${updated.full_name} updated.`);
      } else {
        const created = await createTeacherRecord({
          full_name: form.full_name,
          email: form.email,
          phone: form.phone,
          subject: form.subject,
          class_level: form.class_level,
          qualification: form.qualification,
          staff_id: form.staff_id || undefined,
        });
        const enriched = await updateTeacherRecord(created.id, hrPatch);
        setRows((current) => [enriched, ...current]);
        setSuccess(`${enriched.full_name} added (${enriched.staff_id}).`);
      }
      setEditorOpen(false);
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const openUniformModal = async (row: TeacherRecord) => {
    setUniformTarget(row);
    const remaining = Math.max(0, row.uniform_fee_amount - row.uniform_paid_amount);
    setUniformAmount(String(Math.min(remaining, row.uniform_deduction_monthly || remaining)));
    setUniformPeriod(new Date().toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }));
    setUniformNote('Monthly salary auto-deduction for staff uniform');
    setUniformMethod('auto_salary_deduction');
    try {
      const ledger = await fetchUniformPayments(row.id);
      setUniformLedger(ledger);
    } catch {
      setUniformLedger([]);
    }
  };

  const handleRecordUniform = async (e: FormEvent) => {
    e.preventDefault();
    if (!uniformTarget) return;
    setRecordingUniform(true);
    setError(null);
    try {
      const res = await recordUniformDeduction({
        teacherId: uniformTarget.id,
        amount: Number(uniformAmount) || undefined,
        method: uniformMethod,
        periodLabel: uniformPeriod,
        note: uniformNote,
      });
      setRows((prev) => prev.map((r) => (r.id === res.teacher.id ? res.teacher : r)));
      setUniformTarget(res.teacher);
      setUniformLedger((prev) => [res.payment, ...prev]);
      setSuccess(
        `Recorded ${formatNaira(res.payment.amount)} for ${res.teacher.full_name}. Uniform status: ${res.teacher.uniform_status.toUpperCase()}.`,
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setRecordingUniform(false);
    }
  };

  const handlePromoteStep = async (row: TeacherRecord) => {
    setError(null);
    try {
      const updated = await promoteTeacherStep(row.id);
      setRows((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      const spec = getLevelSpec(updated.career_level);
      setSuccess(`${updated.full_name} promoted to Level ${updated.career_level} (${spec.title}), Step ${updated.career_step}!`);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const openAppointModal = (app: StaffApplication) => {
    setAppointTarget(app);
    setAppointLevel(app.preferred_level || 2);
    setAppointStep(1);
    setAppointPost('None');
    setAppointAllowance(0);
    setAppointUniformFee(15000);
    setAppointClass('');
  };

  const handleAppoint = async (e: FormEvent) => {
    e.preventDefault();
    if (!appointTarget) return;
    setAppointing(true);
    setError(null);
    try {
      const res = await appointStaffApplication({
        applicationId: appointTarget.id,
        careerLevel: appointLevel,
        careerStep: appointStep,
        dutyPost: appointPost,
        dutyAllowance: appointAllowance,
        uniformFee: appointUniformFee,
        classLevel: appointClass,
      });
      setAppointTarget(null);
      await load(true);
      setSuccess(`${res.teacher.full_name} appointed as Staff ID ${res.teacher.staff_id}!`);
      setDocPrint({ mode: 'appointment', teacher: res.teacher });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setAppointing(false);
    }
  };

  const handleDeleteApp = async (id: string) => {
    try {
      await deleteStaffApplication(id);
      setApps((prev) => prev.filter((a) => a.id !== id));
      setSuccess('Employment application deleted.');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const openPortalModal = (row: TeacherRecord) => {
    setPortalTarget(row);
    setPortalEmail(row.email || '');
    setPortalPassword(generatePortalPassword(12));
    setShowPortalPassword(true);
    setPortalError(null);
  };

  const handleCreatePortalLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!portalTarget) return;
    setPortalError(null);
    if (!portalEmail.trim() || !portalEmail.includes('@')) {
      setPortalError('Enter a valid email address for the teacher’s portal login.');
      return;
    }
    if (portalPassword.length < 8) {
      setPortalError('Password must be at least 8 characters long.');
      return;
    }
    setCreatingPortal(true);
    try {
      const profile = await createAccount({
        fullName: portalTarget.full_name,
        email: portalEmail.trim().toLowerCase(),
        role: 'teacher',
        classLevel: portalTarget.class_level,
        password: portalPassword,
      });
      await updateTeacherRecord(portalTarget.id, {
        profile_id: profile.id,
        email: portalEmail.trim().toLowerCase(),
      });
      const target = portalTarget;
      const pw = portalPassword;
      setPortalTarget(null);
      setCredentials({
        fullName: target.full_name,
        email: portalEmail.trim().toLowerCase(),
        staffId: target.staff_id,
        classLevel: target.class_level,
        password: pw,
      });
      setSuccess(`Portal login created for ${target.full_name}.`);
      await load(true);
    } catch (err) {
      setPortalError(getErrorMessage(err));
    } finally {
      setCreatingPortal(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteTeacherRecord(deleteTarget.id);
      setRows((current) => current.filter((r) => r.id !== deleteTarget.id));
      setDeleteTarget(null);
      setSuccess('Teacher record deleted.');
    } catch (err) {
      setError(getErrorMessage(err));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const copyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      setError('Could not copy automatically. Please copy manually.');
    }
  };

  return (
    <>
      <AdminPageHeader
        title="Teachers, Payroll & Career Grading"
        description="Manage staff directory, bank accounts, uniform auto-deductions, workshop-gated step increments, appointment letters, and employment applications."
        actions={
          <button type="button" className="btn btn--gold btn--sm" onClick={openAdd}>
            <Plus size={16} aria-hidden="true" />
            Add Teacher
          </button>
        }
      />

      {error && (
        <Alert tone="error" title="Action required">
          {error}
        </Alert>
      )}
      {success && (
        <Alert tone="success" onDismiss={() => setSuccess(null)}>
          {success}
        </Alert>
      )}

      <div className="doc-tab-bar" style={{ marginBottom: 18 }}>
        <button type="button" className={`btn ${tab === 'directory' ? 'btn--navy' : 'btn--outline-navy'} btn--sm`} onClick={() => setTab('directory')}>
          <BookOpen size={15} /> Teachers Directory ({rows.length})
        </button>
        <button type="button" className={`btn ${tab === 'applications' ? 'btn--navy' : 'btn--outline-navy'} btn--sm`} onClick={() => setTab('applications')}>
          <Briefcase size={15} /> Employment Applications ({counts.pendingApps} new)
        </button>
        <button type="button" className={`btn ${tab === 'framework' ? 'btn--navy' : 'btn--outline-navy'} btn--sm`} onClick={() => setTab('framework')}>
          <GraduationCap size={15} /> 7-Level Career Framework
        </button>
      </div>

      {tab === 'framework' ? (
        <div className="career-framework-grid">
          {CAREER_LEVELS.map((lvl) => (
            <article key={lvl.level} className="career-level-card">
              <div className="career-level-card__head">
                <span className="career-level-pill">Level {lvl.level}</span>
                <strong>{lvl.title}</strong>
              </div>
              <p className="career-level-card__summary">{lvl.summary}</p>
              <div className="career-level-meta">
                <div><span>Base (Step 1)</span><strong>{formatNaira(lvl.baseSalary)}</strong></div>
                <div><span>Step Increment</span><strong>+{formatNaira(lvl.stepIncrement)}</strong></div>
                <div><span>Min Appraisal</span><strong>{lvl.minAppraisalScore}%</strong></div>
                <div><span>TRCN</span><strong>{lvl.trcnRequired ? 'Required' : 'Optional'}</strong></div>
              </div>
              <div className="career-steps-mini">
                {[1, 2, 3, 4].map((s) => (
                  <div key={s}>
                    <span>Step {s}</span>
                    <strong>{formatNaira(lvl.baseSalary + (s - 1) * lvl.stepIncrement)}</strong>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      ) : tab === 'applications' ? (
        <div className="admin-card">
          {apps.length === 0 ? (
            <AdminEmpty
              icon={<Briefcase size={28} />}
              title="No employment applications yet"
              text="Applicants who complete the Staff Employment Form at /staff-hub will appear here with their bank account details."
            />
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Ref / Applicant</th>
                    <th>Qualification & TRCN</th>
                    <th>Salary Bank Details</th>
                    <th>Status</th>
                    <th>Submitted</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {apps.map((app) => (
                    <tr key={app.id}>
                      <td>
                        <strong>{app.full_name}</strong>
                        <span className="table-sub">{app.reference} · {app.phone}</span>
                      </td>
                      <td>
                        <strong>{app.qualification}</strong>
                        <span className="table-sub">
                          {app.subject_specialty || 'General'} · L{app.preferred_level} · {app.trcn_registered ? 'TRCN ✓' : 'No TRCN'}
                        </span>
                      </td>
                      <td>
                        <strong>{app.bank_name}</strong>
                        <span className="table-sub">{app.account_number} · {app.account_name}</span>
                      </td>
                      <td>
                        <span className={`status-badge status-badge--${app.status === 'appointed' ? 'published' : app.status === 'rejected' ? 'closed' : 'pending'}`}>
                          {app.status}
                        </span>
                      </td>
                      <td>{formatDate(app.created_at)}</td>
                      <td>
                        <div className="admin-row-actions">
                          {app.status !== 'appointed' && (
                            <button type="button" className="btn btn--gold btn--sm" onClick={() => openAppointModal(app)}>
                              Appoint
                            </button>
                          )}
                          <button
                            type="button"
                            className="admin-icon-btn"
                            title="Print Employment Form"
                            onClick={() => setDocPrint({ mode: 'app_form', application: app })}
                          >
                            <Printer size={15} />
                          </button>
                          <button
                            type="button"
                            className="admin-icon-btn admin-icon-btn--danger"
                            title="Delete application"
                            onClick={() => void handleDeleteApp(app.id)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="admin-status-tabs" role="group" aria-label="Filter teachers by status">
            {(['all', ...TEACHER_STATUSES] as Array<'all' | TeacherStatus>).map((status) => (
              <button
                key={status}
                type="button"
                className={`admin-status-tab ${statusFilter === status ? 'is-active' : ''}`}
                aria-pressed={statusFilter === status}
                onClick={() => setStatusFilter(status)}
              >
                {status === 'all' ? 'All Teachers' : statusLabel(status)}
                <span>{counts[status]}</span>
              </button>
            ))}
          </div>

          <div className="admin-toolbar">
            <div className="admin-search">
              <Search size={17} aria-hidden="true" />
              <input
                type="search"
                placeholder="Search by name, staff ID, subject, class or duty post…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Search teachers"
              />
            </div>
            <div className="admin-toolbar__filters">
              <select
                className="admin-role-select"
                value={classFilter}
                onChange={(event) => setClassFilter(event.target.value)}
                aria-label="Filter by class"
              >
                <option value="all">All Classes</option>
                {classList.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
              <span className="admin-toolbar__count">
                {filtered.length} of {rows.length} teachers
              </span>
            </div>
          </div>

          {loading ? (
            <AdminLoading label="Loading teachers…" />
          ) : rows.length === 0 ? (
            <div className="admin-card">
              <AdminEmpty
                icon={<BookOpen size={28} />}
                title="No teachers added yet"
                text="Add your teaching staff here or appoint an applicant from the Employment Applications tab."
                action={
                  <button type="button" className="btn btn--gold btn--sm" onClick={openAdd}>
                    <Plus size={15} aria-hidden="true" /> Add Teacher
                  </button>
                }
              />
            </div>
          ) : filtered.length === 0 ? (
            <div className="admin-card">
              <AdminEmpty
                icon={<Search size={28} />}
                title="No teachers match your filters"
                text="Try clearing your search or picking another filter."
              />
            </div>
          ) : (
            <div className="admin-card">
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Teacher</th>
                      <th>Grade / Duty Post</th>
                      <th>Uniform Auto-Pay</th>
                      <th>Workshop</th>
                      <th>Portal</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((row) => {
                      const comp = computeCompensation(row.career_level, row.career_step, row.duty_allowance);
                      const ready = evaluatePromotionReadiness(row);
                      return (
                        <tr key={row.id}>
                          <td>
                            <div className="admin-person-cell">
                              <span className="admin-avatar" aria-hidden="true">
                                {initials(row.full_name)}
                              </span>
                              <div>
                                <strong>{row.full_name}</strong>
                                <span>{row.staff_id} · {row.subject || 'General'}</span>
                                {row.phone && <span><a href={`tel:${phoneToTel(row.phone)}`}>{row.phone}</a></span>}
                              </div>
                            </div>
                          </td>
                          <td>
                            <strong>L{comp.level} · S{comp.step} ({comp.spec.title})</strong>
                            <span>{row.duty_post && row.duty_post !== 'None' ? `${row.duty_post} (+${formatNaira(comp.allowance)})` : `Gross ${formatNaira(comp.grossMonthly)}/mo`}</span>
                            <span>Appraisal: {row.appraisal_score}% · {row.trcn_registered ? 'TRCN ✓' : 'No TRCN'}</span>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="uniform-pill-btn"
                              onClick={() => void openUniformModal(row)}
                              title="Record automatic uniform deduction"
                            >
                              <span className={`status-badge status-badge--${row.uniform_status === 'paid' ? 'published' : row.uniform_status === 'partial' ? 'info' : 'pending'}`}>
                                <Shirt size={11} style={{ marginRight: 4 }} />
                                {row.uniform_status.toUpperCase()}
                              </span>
                              <small>{formatNaira(row.uniform_paid_amount)} / {formatNaira(row.uniform_fee_amount)}</small>
                            </button>
                          </td>
                          <td>
                            {row.workshop_completed ? (
                              <span className="status-badge status-badge--active">
                                <CheckCircle2 size={12} style={{ marginRight: 4 }} /> Passed ({Math.round(row.workshop_score)}%)
                              </span>
                            ) : (
                              <span className="status-badge status-badge--pending">Required</span>
                            )}
                          </td>
                          <td>
                            {row.profile_id ? (
                              <span className="status-badge status-badge--active">
                                <UserCheck size={12} style={{ marginRight: 4 }} aria-hidden="true" />
                                Active
                              </span>
                            ) : (
                              <button
                                type="button"
                                className="btn btn--outline-navy btn--sm"
                                onClick={() => openPortalModal(row)}
                              >
                                <UserPlus size={13} aria-hidden="true" />
                                Login
                              </button>
                            )}
                          </td>
                          <td>
                            <div className="admin-row-actions">
                              <button
                                type="button"
                                className="admin-icon-btn"
                                onClick={() => void handlePromoteStep(row)}
                                title={
                                  ready.isMaxed
                                    ? 'Top grade reached'
                                    : row.workshop_completed
                                      ? `Grant increment to ${ready.label}`
                                      : 'Locked: Staff must complete Workshop (≥70%) first'
                                }
                                style={{ opacity: row.workshop_completed && !ready.isMaxed ? 1 : 0.45 }}
                              >
                                <ArrowUpCircle size={15} aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                className="admin-icon-btn"
                                onClick={() => setDocPrint({ mode: 'appointment', teacher: row })}
                                title="Print Appointment Letter"
                              >
                                <Printer size={15} aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                className="admin-icon-btn"
                                onClick={() => setDocPrint({ mode: 'employment', teacher: row })}
                                title="Print Employment Form"
                              >
                                <FileText size={15} aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                className="admin-icon-btn"
                                onClick={() => openEdit(row)}
                                title="Edit teacher, bank details & grade"
                                aria-label={`Edit ${row.full_name}`}
                              >
                                <Edit3 size={15} aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                className="admin-icon-btn admin-icon-btn--danger"
                                onClick={() => setDeleteTarget(row)}
                                title="Delete teacher"
                                aria-label={`Delete ${row.full_name}`}
                              >
                                <Trash2 size={15} aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Add / Edit Teacher modal */}
      {editorOpen &&
        createPortal(
          <div
            className="modal-backdrop"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !saving) setEditorOpen(false);
            }}
          >
            <div className="admin-modal" style={{ maxWidth: 740 }} role="dialog" aria-modal="true" aria-labelledby="teacher-form-title">
              <div className="admin-modal__head">
                <div>
                  <span className="eyebrow">Teaching Staff & Payroll</span>
                  <h2 id="teacher-form-title">{editing ? `Edit ${editing.full_name}` : 'Add New Teacher'}</h2>
                </div>
                <button type="button" className="admin-icon-btn" onClick={() => setEditorOpen(false)} disabled={saving}>
                  <X size={18} />
                </button>
              </div>
              <form onSubmit={handleSave} noValidate>
                <div className="admin-modal__body" style={{ maxHeight: '72vh', overflowY: 'auto' }}>
                  {formError && <Alert tone="error">{formError}</Alert>}
                  <div className="admin-grid-2">
                    <AdminField label="Full Name" htmlFor="tch-name" className="admin-field--full">
                      <input id="tch-name" value={form.full_name} onChange={(e) => setForm((c) => ({ ...c, full_name: e.target.value }))} required />
                    </AdminField>
                    <AdminField label="Subject Taught" htmlFor="tch-subject">
                      <input id="tch-subject" value={form.subject} onChange={(e) => setForm((c) => ({ ...c, subject: e.target.value }))} />
                    </AdminField>
                    <AdminField label="Assigned Class" htmlFor="tch-class">
                      <select id="tch-class" value={form.class_level} onChange={(e) => setForm((c) => ({ ...c, class_level: e.target.value }))}>
                        <option value="">Unassigned</option>
                        {classList.map((cls) => <option key={cls} value={cls}>{cls}</option>)}
                      </select>
                    </AdminField>
                    <AdminField label="Qualification" htmlFor="tch-qual">
                      <input id="tch-qual" value={form.qualification} onChange={(e) => setForm((c) => ({ ...c, qualification: e.target.value }))} placeholder="e.g. B.Ed Mathematics" />
                    </AdminField>
                    <AdminField label="Status" htmlFor="tch-status">
                      <select id="tch-status" value={form.status} onChange={(e) => setForm((c) => ({ ...c, status: e.target.value as TeacherStatus }))}>
                        {TEACHER_STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
                      </select>
                    </AdminField>
                    <AdminField label="Phone Number" htmlFor="tch-phone">
                      <input id="tch-phone" type="tel" value={form.phone} onChange={(e) => setForm((c) => ({ ...c, phone: e.target.value }))} />
                    </AdminField>
                    <AdminField label="Email Address" htmlFor="tch-email">
                      <input id="tch-email" type="email" value={form.email} onChange={(e) => setForm((c) => ({ ...c, email: e.target.value }))} />
                    </AdminField>

                    {/* Career Framework */}
                    <AdminField label="Career Level (1–7)" htmlFor="tch-level">
                      <select id="tch-level" value={form.career_level} onChange={(e) => setForm((c) => ({ ...c, career_level: Number(e.target.value) }))}>
                        {CAREER_LEVELS.map((l) => <option key={l.level} value={l.level}>L{l.level}: {l.title}</option>)}
                      </select>
                    </AdminField>
                    <AdminField label="Annual Step (1–4)" htmlFor="tch-step">
                      <select id="tch-step" value={form.career_step} onChange={(e) => setForm((c) => ({ ...c, career_step: Number(e.target.value) }))}>
                        {[1, 2, 3, 4].map((s) => <option key={s} value={s}>Step {s}</option>)}
                      </select>
                    </AdminField>
                    <AdminField label="Duty Post" htmlFor="tch-post">
                      <select
                        id="tch-post"
                        value={form.duty_post}
                        onChange={(e) => {
                          const post = e.target.value;
                          setForm((c) => ({ ...c, duty_post: post, duty_allowance: getDutyPostAllowance(post) }));
                        }}
                      >
                        {DUTY_POSTS.map((d) => <option key={d.post} value={d.post}>{d.post}</option>)}
                      </select>
                    </AdminField>
                    <AdminField label="Duty-Post Allowance (₦/mo)" htmlFor="tch-allowance">
                      <input id="tch-allowance" type="number" min={0} value={form.duty_allowance} onChange={(e) => setForm((c) => ({ ...c, duty_allowance: Number(e.target.value) }))} />
                    </AdminField>
                    <AdminField label="TRCN Status" htmlFor="tch-trcn-reg">
                      <select id="tch-trcn-reg" value={form.trcn_registered ? 'yes' : 'no'} onChange={(e) => setForm((c) => ({ ...c, trcn_registered: e.target.value === 'yes' }))}>
                        <option value="no">Not Registered</option>
                        <option value="yes">TRCN Registered</option>
                      </select>
                    </AdminField>
                    <AdminField label="TRCN Number" htmlFor="tch-trcn-no">
                      <input id="tch-trcn-no" value={form.trcn_number} onChange={(e) => setForm((c) => ({ ...c, trcn_number: e.target.value.toUpperCase() }))} />
                    </AdminField>
                    <AdminField label="Appraisal Score (0–100)" htmlFor="tch-appraisal">
                      <input id="tch-appraisal" type="number" min={0} max={100} value={form.appraisal_score} onChange={(e) => setForm((c) => ({ ...c, appraisal_score: Number(e.target.value) }))} />
                    </AdminField>
                    <AdminField label="Staff Uniform Fee (₦)" htmlFor="tch-ufee">
                      <input id="tch-ufee" type="number" min={0} value={form.uniform_fee_amount} onChange={(e) => setForm((c) => ({ ...c, uniform_fee_amount: Number(e.target.value) }))} />
                    </AdminField>
                    <AdminField label="Monthly Uniform Deduction (₦)" htmlFor="tch-uded">
                      <input id="tch-uded" type="number" min={0} value={form.uniform_deduction_monthly} onChange={(e) => setForm((c) => ({ ...c, uniform_deduction_monthly: Number(e.target.value) }))} />
                    </AdminField>

                    {/* Confidential Bank Account */}
                    <AdminField label="Bank Name (Salary Payroll)" htmlFor="tch-bank" className="admin-field--full">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4, fontSize: '0.78rem', color: '#0284c7' }}>
                        <ShieldCheck size={14} /> Restricted strictly to Admin & owning staff member
                      </div>
                      <input id="tch-bank" value={form.bank_name} onChange={(e) => setForm((c) => ({ ...c, bank_name: e.target.value }))} placeholder="e.g. GTBank, Access Bank" />
                    </AdminField>
                    <AdminField label="Account Name" htmlFor="tch-aname">
                      <input id="tch-aname" value={form.account_name} onChange={(e) => setForm((c) => ({ ...c, account_name: e.target.value }))} />
                    </AdminField>
                    <AdminField label="Account Number (10 digits)" htmlFor="tch-ano">
                      <input id="tch-ano" maxLength={10} inputMode="numeric" value={form.account_number} onChange={(e) => setForm((c) => ({ ...c, account_number: e.target.value.replace(/\D/g, '').slice(0, 10) }))} />
                    </AdminField>
                    <AdminField label="Home Address" htmlFor="tch-addr">
                      <input id="tch-addr" value={form.home_address} onChange={(e) => setForm((c) => ({ ...c, home_address: e.target.value }))} />
                    </AdminField>
                    <AdminField label="Next of Kin" htmlFor="tch-nok">
                      <input id="tch-nok" value={form.next_of_kin} onChange={(e) => setForm((c) => ({ ...c, next_of_kin: e.target.value }))} />
                    </AdminField>
                  </div>
                </div>
                <div className="admin-modal__foot">
                  <button type="button" className="btn btn--outline-navy" onClick={() => setEditorOpen(false)} disabled={saving}>Cancel</button>
                  <button type="submit" className="btn btn--gold" disabled={saving}>
                    {saving ? <Spinner /> : <Save size={16} />}
                    {saving ? 'Saving…' : editing ? 'Save Changes' : 'Add Teacher'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}

      {/* Uniform Auto-Payment Modal */}
      {uniformTarget &&
        createPortal(
          <div className="modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && setUniformTarget(null)}>
            <div className="admin-modal" style={{ maxWidth: 620 }} role="dialog" aria-modal="true" aria-label="Staff uniform auto-payment">
              <div className="admin-modal__head">
                <div>
                  <span className="eyebrow">Automatic Staff Uniform Payment</span>
                  <h2>{uniformTarget.full_name}</h2>
                </div>
                <button type="button" className="admin-icon-btn" onClick={() => setUniformTarget(null)}><X size={18} /></button>
              </div>
              <div className="admin-modal__body">
                <div className="enquiry-detail-grid" style={{ marginBottom: 14 }}>
                  <div><span>Uniform Fee</span><strong>{formatNaira(uniformTarget.uniform_fee_amount)}</strong></div>
                  <div><span>Paid / Deducted</span><strong>{formatNaira(uniformTarget.uniform_paid_amount)}</strong></div>
                  <div><span>Remaining Balance</span><strong style={{ color: '#ea580c' }}>{formatNaira(Math.max(0, uniformTarget.uniform_fee_amount - uniformTarget.uniform_paid_amount))}</strong></div>
                  <div><span>Status</span><strong style={{ textTransform: 'uppercase' }}>{uniformTarget.uniform_status}</strong></div>
                </div>

                {uniformTarget.uniform_status !== 'paid' && (
                  <form onSubmit={(e) => void handleRecordUniform(e)} className="admin-grid-2" style={{ marginBottom: 16 }}>
                    <AdminField label="Deduction Amount (₦)" htmlFor="uni-amt">
                      <input id="uni-amt" type="number" min={1} value={uniformAmount} onChange={(e) => setUniformAmount(e.target.value)} />
                    </AdminField>
                    <AdminField label="Method" htmlFor="uni-method">
                      <select id="uni-method" value={uniformMethod} onChange={(e) => setUniformMethod(e.target.value as UniformPaymentMethod)}>
                        <option value="auto_salary_deduction">Auto Salary Deduction</option>
                        <option value="bank_transfer">Bank Transfer</option>
                        <option value="cash">Cash</option>
                      </select>
                    </AdminField>
                    <AdminField label="Period Label" htmlFor="uni-period">
                      <input id="uni-period" value={uniformPeriod} onChange={(e) => setUniformPeriod(e.target.value)} placeholder="e.g. Dec 2026" />
                    </AdminField>
                    <AdminField label="Note" htmlFor="uni-note">
                      <input id="uni-note" value={uniformNote} onChange={(e) => setUniformNote(e.target.value)} />
                    </AdminField>
                    <div className="admin-field--full">
                      <button type="submit" className="btn btn--gold btn--sm" disabled={recordingUniform}>
                        {recordingUniform ? 'Recording…' : 'Record Uniform Payment / Deduction'}
                      </button>
                    </div>
                  </form>
                )}

                <h4 style={{ marginBottom: 8 }}>Payment Ledger</h4>
                {uniformLedger.length === 0 ? (
                  <p style={{ color: '#64748b', fontSize: '0.9rem' }}>No deductions recorded yet.</p>
                ) : (
                  <div className="table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr><th>Period</th><th>Amount</th><th>Method</th><th>Date</th></tr>
                      </thead>
                      <tbody>
                        {uniformLedger.map((p) => (
                          <tr key={p.id}>
                            <td>{p.period_label}</td>
                            <td><strong>{formatNaira(p.amount)}</strong></td>
                            <td style={{ textTransform: 'capitalize' }}>{p.method.replace(/_/g, ' ')}</td>
                            <td>{formatDate(p.created_at)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* Appoint Staff Application Modal */}
      {appointTarget &&
        createPortal(
          <div className="modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && setAppointTarget(null)}>
            <div className="admin-modal" style={{ maxWidth: 560 }} role="dialog" aria-modal="true" aria-label="Appoint staff applicant">
              <div className="admin-modal__head">
                <div>
                  <span className="eyebrow">Approve & Issue Appointment</span>
                  <h2>{appointTarget.full_name}</h2>
                </div>
                <button type="button" className="admin-icon-btn" onClick={() => setAppointTarget(null)}><X size={18} /></button>
              </div>
              <form onSubmit={(e) => void handleAppoint(e)}>
                <div className="admin-modal__body">
                  <div className="admin-grid-2">
                    <AdminField label="Career Level" htmlFor="app-lvl">
                      <select id="app-lvl" value={appointLevel} onChange={(e) => setAppointLevel(Number(e.target.value))}>
                        {CAREER_LEVELS.map((l) => <option key={l.level} value={l.level}>L{l.level}: {l.title}</option>)}
                      </select>
                    </AdminField>
                    <AdminField label="Initial Step" htmlFor="app-stp">
                      <select id="app-stp" value={appointStep} onChange={(e) => setAppointStep(Number(e.target.value))}>
                        {[1, 2, 3, 4].map((s) => <option key={s} value={s}>Step {s}</option>)}
                      </select>
                    </AdminField>
                    <AdminField label="Duty Post" htmlFor="app-post">
                      <select
                        id="app-post"
                        value={appointPost}
                        onChange={(e) => {
                          setAppointPost(e.target.value);
                          setAppointAllowance(getDutyPostAllowance(e.target.value));
                        }}
                      >
                        {DUTY_POSTS.map((d) => <option key={d.post} value={d.post}>{d.post}</option>)}
                      </select>
                    </AdminField>
                    <AdminField label="Duty Allowance (₦)" htmlFor="app-allow">
                      <input id="app-allow" type="number" min={0} value={appointAllowance} onChange={(e) => setAppointAllowance(Number(e.target.value))} />
                    </AdminField>
                    <AdminField label="Uniform Fee (₦)" htmlFor="app-ufee">
                      <input id="app-ufee" type="number" min={0} value={appointUniformFee} onChange={(e) => setAppointUniformFee(Number(e.target.value))} />
                    </AdminField>
                    <AdminField label="Assigned Class" htmlFor="app-cls">
                      <select id="app-cls" value={appointClass} onChange={(e) => setAppointClass(e.target.value)}>
                        <option value="">Unassigned</option>
                        {SCHOOL_CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </AdminField>
                  </div>
                </div>
                <div className="admin-modal__foot">
                  <button type="button" className="btn btn--outline-navy" onClick={() => setAppointTarget(null)}>Cancel</button>
                  <button type="submit" className="btn btn--gold" disabled={appointing}>
                    {appointing ? 'Appointing…' : 'Appoint & Generate Letter'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}

      {/* Create Portal Login modal */}
      {portalTarget &&
        createPortal(
          <div className="modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && !creatingPortal && setPortalTarget(null)}>
            <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="tch-portal-title">
              <div className="admin-modal__head">
                <div>
                  <span className="eyebrow">Teacher Portal</span>
                  <h2 id="tch-portal-title">Create Login for {portalTarget.full_name}</h2>
                </div>
                <button type="button" className="admin-icon-btn" onClick={() => setPortalTarget(null)} disabled={creatingPortal}>
                  <X size={18} />
                </button>
              </div>
              <form onSubmit={handleCreatePortalLogin} noValidate>
                <div className="admin-modal__body">
                  {portalError && <Alert tone="error">{portalError}</Alert>}
                  <div className="admin-grid-2">
                    <AdminField label="Portal Email" htmlFor="tch-portal-email" className="admin-field--full">
                      <input id="tch-portal-email" type="email" value={portalEmail} onChange={(e) => setPortalEmail(e.target.value)} required />
                    </AdminField>
                    <AdminField label="Portal Password" htmlFor="tch-portal-pw" className="admin-field--full">
                      <div className="admin-row-actions">
                        <input id="tch-portal-pw" type={showPortalPassword ? 'text' : 'password'} value={portalPassword} onChange={(e) => setPortalPassword(e.target.value)} required autoComplete="new-password" />
                        <button type="button" className="btn btn--outline-navy btn--sm" onClick={() => setShowPortalPassword((v) => !v)}>
                          {showPortalPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                        <button type="button" className="btn btn--outline-navy btn--sm" onClick={() => { setPortalPassword(generatePortalPassword(12)); setShowPortalPassword(true); }}>
                          <RefreshCw size={14} /> Generate
                        </button>
                      </div>
                    </AdminField>
                  </div>
                </div>
                <div className="admin-modal__foot">
                  <button type="button" className="btn btn--outline-navy" onClick={() => setPortalTarget(null)} disabled={creatingPortal}>Cancel</button>
                  <button type="submit" className="btn btn--gold" disabled={creatingPortal}>
                    {creatingPortal ? <Spinner /> : <KeyRound size={15} />}
                    {creatingPortal ? 'Creating…' : 'Create Login'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}

      {/* Credentials display modal */}
      {credentials &&
        createPortal(
          <div className="modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && setCredentials(null)}>
            <div className="admin-modal" role="dialog" aria-modal="true" aria-label="Portal credentials">
              <div className="admin-modal__head">
                <h2>Portal Login Ready</h2>
                <button type="button" className="admin-icon-btn" onClick={() => setCredentials(null)}><X size={18} /></button>
              </div>
              <div className="admin-modal__body">
                <div className="credentials-card">
                  <div><span>Teacher</span><strong>{credentials.fullName}</strong></div>
                  <div><span>Staff ID</span><strong>{credentials.staffId}</strong></div>
                  <div><span>Email</span><strong>{credentials.email}</strong></div>
                  <div>
                    <span>Temporary Password</span>
                    <strong>{credentials.password}</strong>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn--navy btn--sm"
                  style={{ marginTop: 12 }}
                  onClick={() => void copyText(`Email: ${credentials.email}\nPassword: ${credentials.password}`, 'all')}
                >
                  {copiedKey === 'all' ? <Check size={14} /> : <Copy size={14} />}
                  {copiedKey === 'all' ? 'Copied!' : 'Copy Login Details'}
                </button>
              </div>
              <div className="admin-modal__foot">
                <button type="button" className="btn btn--gold" onClick={() => setCredentials(null)}>Done</button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* Printable document modal */}
      {docPrint && (
        <DocumentPrintModal
          title={
            docPrint.mode === 'app_form'
              ? `Employment Form — ${docPrint.application.full_name}`
              : docPrint.mode === 'appointment'
                ? `Appointment Letter — ${docPrint.teacher.full_name}`
                : `Employment Form — ${docPrint.teacher.full_name}`
          }
          onClose={() => setDocPrint(null)}
        >
          {docPrint.mode === 'appointment' && <AppointmentLetterDoc teacher={docPrint.teacher} />}
          {docPrint.mode === 'employment' && <EmploymentFormDoc teacher={docPrint.teacher} />}
          {docPrint.mode === 'app_form' && <EmploymentFormDoc application={docPrint.application} />}
        </DocumentPrintModal>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this teacher record?"
        message={deleteTarget ? `${deleteTarget.full_name} (${deleteTarget.staff_id}) will be removed.` : ''}
        confirmLabel="Delete Teacher"
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
