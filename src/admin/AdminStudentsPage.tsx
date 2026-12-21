import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  KeyRound,
  Mail,
  CheckSquare,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { Alert } from '../components/Alert';
import {
  AdmissionFormDoc,
  AdmissionLetterDoc,
  DocumentPrintModal,
  ResumptionChecklistDoc,
} from '../components/SchoolDocuments';
import { Spinner } from '../components/Spinner';
import { createAccount, generatePortalPassword } from '../lib/api';
import {
  createStudentRecord,
  deleteStudentRecord,
  fetchStudentRecords,
  getAdmissionDocumentUrl,
  updateStudentRecord,
} from '../lib/schoolApi';
import { useRealtimeTables } from '../lib/useRealtime';
import { formatDate, getErrorMessage, initials, phoneToTel } from '../lib/utils';
import {
  SCHOOL_CLASSES,
  STUDENT_STATUSES,
  type StudentRecord,
  type StudentStatus,
} from '../types';
import {
  AdminEmpty,
  AdminField,
  AdminLoading,
  AdminPageHeader,
  ConfirmDialog,
} from './AdminUi';

const DOC_FIELDS: Array<{
  key: 'passport_path' | 'birth_cert_path' | 'prev_report_path' | 'transfer_cert_path' | 'payment_proof_path';
  label: string;
}> = [
  { key: 'passport_path', label: 'Passport Photograph' },
  { key: 'birth_cert_path', label: 'Birth Certificate' },
  { key: 'prev_report_path', label: 'Previous Report Card' },
  { key: 'transfer_cert_path', label: 'Transfer Certificate' },
  { key: 'payment_proof_path', label: 'Payment Evidence' },
];

interface StudentFormState {
  full_name: string;
  class_level: string;
  gender: string;
  date_of_birth: string;
  parent_name: string;
  phone: string;
  email: string;
  admission_number: string;
  status: StudentStatus;
}

const EMPTY_FORM: StudentFormState = {
  full_name: '',
  class_level: SCHOOL_CLASSES[0],
  gender: '',
  date_of_birth: '',
  parent_name: '',
  phone: '',
  email: '',
  admission_number: '',
  status: 'active',
};

interface CreatedCredentials {
  fullName: string;
  email: string;
  admissionNumber: string;
  classLevel: string;
  password: string;
}

export function AdminStudentsPage() {
  const [rows, setRows] = useState<StudentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | StudentStatus>('all');
  const [passportUrls, setPassportUrls] = useState<Record<string, string>>({});

  // View profile modal
  const [viewing, setViewing] = useState<StudentRecord | null>(null);
  const [viewDocUrls, setViewDocUrls] = useState<Record<string, string>>({});
  const [viewDocsLoading, setViewDocsLoading] = useState(false);

  // Add / Edit modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<StudentRecord | null>(null);
  const [form, setForm] = useState<StudentFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Portal login creation modal
  const [portalTarget, setPortalTarget] = useState<StudentRecord | null>(null);
  const [portalEmail, setPortalEmail] = useState('');
  const [portalPassword, setPortalPassword] = useState('');
  const [showPortalPassword, setShowPortalPassword] = useState(true);
  const [creatingPortal, setCreatingPortal] = useState(false);
  const [portalError, setPortalError] = useState<string | null>(null);
  const [credentials, setCredentials] = useState<CreatedCredentials | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<StudentRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Printable student documents
  const [docPrint, setDocPrint] = useState<{
    mode: 'form' | 'letter' | 'resumption';
    student: StudentRecord;
  } | null>(null);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      setRows(await fetchStudentRecords());
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeTables(['students'], () => {
    void load(true);
  });

  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => setSuccess(null), 5000);
    return () => window.clearTimeout(timer);
  }, [success]);

  useEffect(() => {
    let active = true;
    const missing = rows.filter((row) => row.passport_path && !passportUrls[row.passport_path]);
    if (missing.length === 0) return;
    void Promise.all(
      missing.map(async (row) => {
        const path = row.passport_path;
        const url = await getAdmissionDocumentUrl(path, 3600);
        return url ? ([path, url] as const) : null;
      }),
    ).then((entries) => {
      if (!active) return;
      const updates: Record<string, string> = {};
      for (const entry of entries) {
        if (entry) updates[entry[0]] = entry[1];
      }
      if (Object.keys(updates).length > 0) {
        setPassportUrls((current) => ({ ...current, ...updates }));
      }
    });
    return () => {
      active = false;
    };
  }, [rows, passportUrls]);

  useEffect(() => {
    if (!viewing) {
      setViewDocUrls({});
      setViewDocsLoading(false);
      return;
    }
    let active = true;
    const present = DOC_FIELDS.map((d) => ({ key: d.key, path: viewing[d.key] })).filter((d) => Boolean(d.path));
    if (present.length === 0) {
      setViewDocUrls({});
      setViewDocsLoading(false);
      return;
    }
    setViewDocsLoading(true);
    void Promise.all(
      present.map(async ({ key, path }) => {
        const url = await getAdmissionDocumentUrl(path, 3600);
        return url ? ([key, url] as const) : null;
      }),
    ).then((entries) => {
      if (!active) return;
      const next: Record<string, string> = {};
      for (const entry of entries) {
        if (entry) next[entry[0]] = entry[1];
      }
      setViewDocUrls(next);
      setViewDocsLoading(false);
    });
    return () => {
      active = false;
    };
  }, [viewing]);

  const classList = useMemo(() => {
    const merged = new Set<string>(SCHOOL_CLASSES);
    for (const r of rows) if (r.class_level) merged.add(r.class_level);
    return [...merged];
  }, [rows]);

  const counts = useMemo(
    () => ({
      all: rows.length,
      active: rows.filter((r) => r.status === 'active').length,
      graduated: rows.filter((r) => r.status === 'graduated').length,
      withdrawn: rows.filter((r) => r.status === 'withdrawn').length,
      suspended: rows.filter((r) => r.status === 'suspended').length,
    }),
    [rows],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return rows.filter((row) => {
      const matchStatus = statusFilter === 'all' || row.status === statusFilter;
      const matchClass = classFilter === 'all' || row.class_level === classFilter;
      const matchQuery =
        !query ||
        [row.full_name, row.admission_number, row.class_level, row.parent_name, row.phone, row.email]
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

  const openEdit = (row: StudentRecord) => {
    setEditing(row);
    setForm({
      full_name: row.full_name,
      class_level: row.class_level || SCHOOL_CLASSES[0],
      gender: row.gender || '',
      date_of_birth: row.date_of_birth || '',
      parent_name: row.parent_name || '',
      phone: row.phone || '',
      email: row.email || '',
      admission_number: row.admission_number,
      status: row.status,
    });
    setFormError(null);
    setEditorOpen(true);
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    if (form.full_name.trim().length < 2) {
      setFormError('Enter the student’s full name.');
      return;
    }
    if (!form.class_level.trim()) {
      setFormError('Select a class level.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        const updated = await updateStudentRecord(editing.id, {
          full_name: form.full_name.trim(),
          class_level: form.class_level.trim(),
          gender: form.gender,
          date_of_birth: form.date_of_birth || null,
          parent_name: form.parent_name.trim(),
          phone: form.phone.trim(),
          email: form.email.trim().toLowerCase(),
          status: form.status,
        });
        setRows((current) => current.map((r) => (r.id === updated.id ? updated : r)));
        setSuccess(`${updated.full_name} updated.`);
      } else {
        const created = await createStudentRecord({
          full_name: form.full_name,
          class_level: form.class_level,
          gender: form.gender,
          date_of_birth: form.date_of_birth || null,
          parent_name: form.parent_name,
          phone: form.phone,
          email: form.email,
          admission_number: form.admission_number || undefined,
        });
        setRows((current) => [created, ...current]);
        setSuccess(`${created.full_name} enrolled (${created.admission_number}).`);
      }
      setEditorOpen(false);
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const openPortalModal = (row: StudentRecord) => {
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
      setPortalError('Enter a valid email address for the student’s portal login.');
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
        role: 'student',
        classLevel: portalTarget.class_level,
        admissionNumber: portalTarget.admission_number,
        password: portalPassword,
      });
      await updateStudentRecord(portalTarget.id, {
        profile_id: profile.id,
        email: portalEmail.trim().toLowerCase(),
      });
      const target = portalTarget;
      const pw = portalPassword;
      setPortalTarget(null);
      setCredentials({
        fullName: target.full_name,
        email: portalEmail.trim().toLowerCase(),
        admissionNumber: target.admission_number,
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
      await deleteStudentRecord(deleteTarget.id);
      setRows((current) => current.filter((r) => r.id !== deleteTarget.id));
      if (viewing?.id === deleteTarget.id) setViewing(null);
      setDeleteTarget(null);
      setSuccess('Student record deleted.');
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
        title="Students"
        description="Manage enrolled students, view admission documents, and issue student portal logins in real time."
        actions={
          <div className="admin-row-actions">
            <Link to="/admin/admissions" className="btn btn--outline-navy btn--sm">
              Review Admissions
            </Link>
            <button type="button" className="btn btn--gold btn--sm" onClick={openAdd}>
              <Plus size={16} aria-hidden="true" />
              Add Student
            </button>
          </div>
        }
      />

      {error && (
        <Alert tone="error" title="Something went wrong">
          {error}
        </Alert>
      )}
      {success && (
        <Alert tone="success" onDismiss={() => setSuccess(null)}>
          {success}
        </Alert>
      )}

      <div className="admin-status-tabs" role="group" aria-label="Filter students by status">
        {(['all', ...STUDENT_STATUSES] as Array<'all' | StudentStatus>).map((status) => (
          <button
            key={status}
            type="button"
            className={`admin-status-tab ${statusFilter === status ? 'is-active' : ''}`}
            aria-pressed={statusFilter === status}
            onClick={() => setStatusFilter(status)}
          >
            {status === 'all' ? 'All Students' : status.charAt(0).toUpperCase() + status.slice(1)}
            <span>{counts[status]}</span>
          </button>
        ))}
      </div>

      <div className="admin-toolbar">
        <div className="admin-search">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            placeholder="Search by name, admission number, class, parent or phone…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search students"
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
            {filtered.length} of {rows.length} students
          </span>
        </div>
      </div>

      {loading ? (
        <AdminLoading label="Loading students…" />
      ) : rows.length === 0 ? (
        <div className="admin-card">
          <AdminEmpty
            icon={<GraduationCap size={28} />}
            title="No enrolled students yet"
            text="Approve an online admission or add a student manually to populate your directory."
            action={
              <button type="button" className="btn btn--gold btn--sm" onClick={openAdd}>
                <Plus size={15} aria-hidden="true" /> Add Student
              </button>
            }
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="admin-card">
          <AdminEmpty
            icon={<Search size={28} />}
            title="No students match your filters"
            text="Try clearing your search or selecting another class or status."
          />
        </div>
      ) : (
        <div className="admin-card">
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Admission No</th>
                  <th>Class</th>
                  <th>Parent / Contact</th>
                  <th>Portal</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => {
                  const thumb = row.passport_path ? passportUrls[row.passport_path] : undefined;
                  return (
                    <tr key={row.id}>
                      <td>
                        <div className="admin-person-cell">
                          {thumb ? (
                            <img src={thumb} alt={row.full_name} className="passport-avatar" />
                          ) : (
                            <span className="admin-avatar" aria-hidden="true">
                              {initials(row.full_name)}
                            </span>
                          )}
                          <div>
                            <strong>{row.full_name}</strong>
                            <span>
                              {row.gender || '—'}
                              {row.date_of_birth ? ` · DOB ${formatDate(row.date_of_birth)}` : ''}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <strong style={{ color: 'var(--navy-800)', fontFamily: 'monospace', fontSize: '0.84rem' }}>
                          {row.admission_number}
                        </strong>
                      </td>
                      <td>{row.class_level}</td>
                      <td>
                        <strong>{row.parent_name || '—'}</strong>
                        <span>
                          {row.phone ? <a href={`tel:${phoneToTel(row.phone)}`}>{row.phone}</a> : row.email || '—'}
                        </span>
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
                            Create Login
                          </button>
                        )}
                      </td>
                      <td>
                        <span className={`status-badge status-badge--${row.status}`}>{row.status}</span>
                      </td>
                      <td>
                        <div className="admin-row-actions">
                          <button
                            type="button"
                            className="admin-icon-btn"
                            onClick={() => setViewing(row)}
                            title="View profile & documents"
                            aria-label={`View ${row.full_name}`}
                          >
                            <Eye size={15} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="admin-icon-btn"
                            onClick={() => setDocPrint({ mode: 'letter', student: row })}
                            title="Print admission letter"
                            aria-label={`Print admission letter for ${row.full_name}`}
                          >
                            <Printer size={15} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="admin-icon-btn"
                            onClick={() => openEdit(row)}
                            title="Edit student"
                            aria-label={`Edit ${row.full_name}`}
                          >
                            <Edit3 size={15} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="admin-icon-btn admin-icon-btn--danger"
                            onClick={() => setDeleteTarget(row)}
                            title="Delete student"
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

      {/* View student profile & documents modal */}
      {viewing &&
        createPortal(
          <div
            className="modal-backdrop"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setViewing(null);
            }}
          >
            <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="student-view-title">
              <div className="admin-modal__head">
                <div>
                  <p className="eyebrow">Student Record · {viewing.admission_number}</p>
                  <h2 id="student-view-title">{viewing.full_name}</h2>
                </div>
                <button
                  type="button"
                  className="admin-icon-btn"
                  onClick={() => setViewing(null)}
                  aria-label="Close student profile"
                >
                  <X size={20} aria-hidden="true" />
                </button>
              </div>
              <div className="admin-modal__body">
                <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 16, flexWrap: 'wrap' }}>
                  {viewDocUrls.passport_path ? (
                    <img
                      src={viewDocUrls.passport_path}
                      alt={`${viewing.full_name} passport`}
                      className="passport-preview-lg"
                    />
                  ) : (
                    <div
                      className="passport-preview-lg"
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: 'var(--navy-700)', fontSize: '1.4rem' }}
                      aria-hidden="true"
                    >
                      {initials(viewing.full_name)}
                    </div>
                  )}
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <div className="enquiry-detail-grid" style={{ marginBottom: 0 }}>
                      <div>
                        <span>Admission Number</span>
                        <strong>{viewing.admission_number}</strong>
                      </div>
                      <div>
                        <span>Class Level</span>
                        <strong>{viewing.class_level}</strong>
                      </div>
                      <div>
                        <span>Gender</span>
                        <strong>{viewing.gender || '—'}</strong>
                      </div>
                      <div>
                        <span>Date of Birth</span>
                        <strong>{viewing.date_of_birth ? formatDate(viewing.date_of_birth) : '—'}</strong>
                      </div>
                      <div>
                        <span>Parent / Guardian</span>
                        <strong>{viewing.parent_name || '—'}</strong>
                      </div>
                      <div>
                        <span>Status</span>
                        <span className={`status-badge status-badge--${viewing.status}`}>{viewing.status}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="enquiry-contact-row" style={{ flexWrap: 'wrap', gap: 8 }}>
                  {viewing.phone && (
                    <a href={`tel:${phoneToTel(viewing.phone)}`} className="btn btn--outline-navy btn--sm">
                      <Phone size={15} aria-hidden="true" /> {viewing.phone}
                    </a>
                  )}
                  {viewing.email && (
                    <a href={`mailto:${viewing.email}`} className="btn btn--outline-navy btn--sm">
                      <Mail size={15} aria-hidden="true" /> {viewing.email}
                    </a>
                  )}
                </div>

                <div className="enquiry-notes" style={{ marginTop: 14 }}>
                  <span>Official Printable Documents</span>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                    <button
                      type="button"
                      className="btn btn--navy btn--sm"
                      onClick={() => setDocPrint({ mode: 'letter', student: viewing })}
                    >
                      <Printer size={14} aria-hidden="true" /> Admission Letter
                    </button>
                    <button
                      type="button"
                      className="btn btn--outline-navy btn--sm"
                      onClick={() => setDocPrint({ mode: 'form', student: viewing })}
                    >
                      <FileText size={14} aria-hidden="true" /> Admission Form
                    </button>
                    <button
                      type="button"
                      className="btn btn--gold btn--sm"
                      onClick={() => setDocPrint({ mode: 'resumption', student: viewing })}
                    >
                      <CheckSquare size={14} aria-hidden="true" /> Resumption Items
                    </button>
                  </div>
                </div>

                <div className="enquiry-notes" style={{ marginTop: 16 }}>
                  <span>Student Documents</span>
                  {viewDocsLoading ? (
                    <p style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                      <Spinner /> Preparing secure links…
                    </p>
                  ) : (
                    <div className="doc-preview-list">
                      {DOC_FIELDS.map((doc) => {
                        const path = viewing[doc.key];
                        const url = viewDocUrls[doc.key];
                        return (
                          <div key={doc.key} className="doc-preview-item">
                            <div className="doc-preview-item__info">
                              <FileText size={16} aria-hidden="true" style={{ color: path ? 'var(--sky-500)' : 'var(--muted)' }} />
                              <div>
                                <strong>{doc.label}</strong>
                                <span>{path ? 'Available' : 'Not uploaded'}</span>
                              </div>
                            </div>
                            {path && url ? (
                              <a href={url} target="_blank" rel="noreferrer" className="btn btn--outline-navy btn--sm">
                                <ExternalLink size={13} aria-hidden="true" /> View
                              </a>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
              <div className="admin-modal__foot admin-modal__foot--between">
                {!viewing.profile_id ? (
                  <button
                    type="button"
                    className="btn btn--navy btn--sm"
                    onClick={() => {
                      const target = viewing;
                      setViewing(null);
                      openPortalModal(target);
                    }}
                  >
                    <UserPlus size={15} aria-hidden="true" /> Create Portal Login
                  </button>
                ) : (
                  <span className="admin-status">
                    <Users size={14} aria-hidden="true" /> Portal account linked
                  </span>
                )}
                <button type="button" className="btn btn--outline-navy" onClick={() => setViewing(null)}>
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* Add / Edit student modal */}
      {editorOpen &&
        createPortal(
          <div
            className="modal-backdrop"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !saving) setEditorOpen(false);
            }}
          >
            <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="student-form-title">
              <div className="admin-modal__head">
                <div>
                  <span className="eyebrow">Students Directory</span>
                  <h2 id="student-form-title">{editing ? 'Edit Student' : 'Add New Student'}</h2>
                </div>
                <button
                  type="button"
                  className="admin-icon-btn"
                  onClick={() => setEditorOpen(false)}
                  aria-label="Close modal"
                  disabled={saving}
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
              <form onSubmit={handleSave} noValidate>
                <div className="admin-modal__body">
                  {formError && <Alert tone="error">{formError}</Alert>}
                  <div className="admin-grid-2">
                    <AdminField label="Full Name" htmlFor="stu-name" className="admin-field--full">
                      <input
                        id="stu-name"
                        value={form.full_name}
                        onChange={(e) => setForm((c) => ({ ...c, full_name: e.target.value }))}
                        placeholder="e.g. Amina Ibrahim Musa"
                        required
                      />
                    </AdminField>
                    <AdminField label="Class Level" htmlFor="stu-class">
                      <select
                        id="stu-class"
                        value={form.class_level}
                        onChange={(e) => setForm((c) => ({ ...c, class_level: e.target.value }))}
                      >
                        {classList.map((cls) => (
                          <option key={cls} value={cls}>
                            {cls}
                          </option>
                        ))}
                      </select>
                    </AdminField>
                    <AdminField label="Gender" htmlFor="stu-gender">
                      <select
                        id="stu-gender"
                        value={form.gender}
                        onChange={(e) => setForm((c) => ({ ...c, gender: e.target.value }))}
                      >
                        <option value="">Select gender</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                      </select>
                    </AdminField>
                    <AdminField label="Date of Birth" htmlFor="stu-dob">
                      <input
                        id="stu-dob"
                        type="date"
                        value={form.date_of_birth}
                        onChange={(e) => setForm((c) => ({ ...c, date_of_birth: e.target.value }))}
                      />
                    </AdminField>
                    {editing ? (
                      <AdminField label="Status" htmlFor="stu-status">
                        <select
                          id="stu-status"
                          value={form.status}
                          onChange={(e) => setForm((c) => ({ ...c, status: e.target.value as StudentStatus }))}
                        >
                          {STUDENT_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s.charAt(0).toUpperCase() + s.slice(1)}
                            </option>
                          ))}
                        </select>
                      </AdminField>
                    ) : (
                      <AdminField
                        label="Admission Number (optional)"
                        hint="Leave blank to auto-assign FIMS/CLASS/YEAR/0001."
                        htmlFor="stu-adm"
                      >
                        <input
                          id="stu-adm"
                          value={form.admission_number}
                          onChange={(e) => setForm((c) => ({ ...c, admission_number: e.target.value.toUpperCase() }))}
                          placeholder="Auto-generated"
                        />
                      </AdminField>
                    )}
                    <AdminField label="Parent / Guardian Name" htmlFor="stu-parent" className="admin-field--full">
                      <input
                        id="stu-parent"
                        value={form.parent_name}
                        onChange={(e) => setForm((c) => ({ ...c, parent_name: e.target.value }))}
                        placeholder="e.g. Mr Ibrahim Musa"
                      />
                    </AdminField>
                    <AdminField label="Parent Phone" htmlFor="stu-phone">
                      <input
                        id="stu-phone"
                        type="tel"
                        value={form.phone}
                        onChange={(e) => setForm((c) => ({ ...c, phone: e.target.value }))}
                        placeholder="e.g. 08086511682"
                      />
                    </AdminField>
                    <AdminField label="Email Address" htmlFor="stu-email">
                      <input
                        id="stu-email"
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm((c) => ({ ...c, email: e.target.value }))}
                        placeholder="e.g. student@fazadschool.ng"
                      />
                    </AdminField>
                  </div>
                </div>
                <div className="admin-modal__foot">
                  <button
                    type="button"
                    className="btn btn--outline-navy"
                    onClick={() => setEditorOpen(false)}
                    disabled={saving}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn--gold" disabled={saving}>
                    {saving ? <Spinner /> : <Save size={16} aria-hidden="true" />}
                    {saving ? 'Saving…' : editing ? 'Save Changes' : 'Add Student'}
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
          <div
            className="modal-backdrop"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !creatingPortal) setPortalTarget(null);
            }}
          >
            <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="stu-portal-title">
              <div className="admin-modal__head">
                <div>
                  <span className="eyebrow">Student Portal</span>
                  <h2 id="stu-portal-title">Create Login for {portalTarget.full_name}</h2>
                </div>
                <button
                  type="button"
                  className="admin-icon-btn"
                  onClick={() => setPortalTarget(null)}
                  aria-label="Close modal"
                  disabled={creatingPortal}
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
              <form onSubmit={handleCreatePortalLogin} noValidate>
                <div className="admin-modal__body">
                  {portalError && <Alert tone="error">{portalError}</Alert>}
                  <p className="admin-field__hint" style={{ marginBottom: 14 }}>
                    Admission No: <strong>{portalTarget.admission_number}</strong> · Class:{' '}
                    <strong>{portalTarget.class_level}</strong>
                  </p>
                  <div className="admin-grid-2">
                    <AdminField label="Portal Email" htmlFor="stu-portal-email" className="admin-field--full">
                      <input
                        id="stu-portal-email"
                        type="email"
                        value={portalEmail}
                        onChange={(e) => setPortalEmail(e.target.value)}
                        placeholder="student@fazadschool.ng"
                        required
                      />
                    </AdminField>
                    <AdminField label="Portal Password" htmlFor="stu-portal-pw" className="admin-field--full">
                      <div className="admin-row-actions">
                        <input
                          id="stu-portal-pw"
                          type={showPortalPassword ? 'text' : 'password'}
                          value={portalPassword}
                          onChange={(e) => setPortalPassword(e.target.value)}
                          required
                          autoComplete="new-password"
                        />
                        <button
                          type="button"
                          className="btn btn--outline-navy btn--sm"
                          onClick={() => setShowPortalPassword((v) => !v)}
                          aria-label={showPortalPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPortalPassword ? <EyeOff size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />}
                        </button>
                        <button
                          type="button"
                          className="btn btn--outline-navy btn--sm"
                          onClick={() => {
                            setPortalPassword(generatePortalPassword(12));
                            setShowPortalPassword(true);
                          }}
                        >
                          <RefreshCw size={14} aria-hidden="true" /> Generate
                        </button>
                      </div>
                    </AdminField>
                  </div>
                </div>
                <div className="admin-modal__foot">
                  <button
                    type="button"
                    className="btn btn--outline-navy"
                    onClick={() => setPortalTarget(null)}
                    disabled={creatingPortal}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn--gold" disabled={creatingPortal}>
                    {creatingPortal ? <Spinner /> : <KeyRound size={16} aria-hidden="true" />}
                    {creatingPortal ? 'Creating…' : 'Create Portal Login'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}

      {/* Credentials modal */}
      {credentials &&
        createPortal(
          <div
            className="modal-backdrop"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setCredentials(null);
            }}
          >
            <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="stu-cred-title">
              <div className="admin-modal__head">
                <div>
                  <span className="eyebrow">Login Details</span>
                  <h2 id="stu-cred-title">Student Portal Ready</h2>
                </div>
                <button type="button" className="admin-icon-btn" onClick={() => setCredentials(null)} aria-label="Close">
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
              <div className="admin-modal__body">
                <Alert tone="info">
                  Copy and share these login details safely. The password will not be shown again once you close this window.
                </Alert>
                <div className="admin-card" style={{ marginTop: 14, padding: 16 }}>
                  <p><strong>Student:</strong> {credentials.fullName}</p>
                  <p><strong>Admission No:</strong> {credentials.admissionNumber}</p>
                  <p><strong>Class:</strong> {credentials.classLevel}</p>
                  <p><strong>Email:</strong> {credentials.email}</p>
                  <p style={{ marginTop: 10 }}>
                    <strong>Password:</strong>{' '}
                    <button
                      type="button"
                      className="pin-code pin-code--small"
                      onClick={() => void copyText(credentials.password, 'stu-pw')}
                    >
                      <span>{credentials.password}</span>
                      {copiedKey === 'stu-pw' ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                    </button>
                  </p>
                </div>
              </div>
              <div className="admin-modal__foot admin-modal__foot--between">
                <button
                  type="button"
                  className="btn btn--outline-navy"
                  onClick={() =>
                    void copyText(
                      [
                        `FAZAD INTERNATIONAL MODEL SCHOOL — Student Portal`,
                        `Student: ${credentials.fullName}`,
                        `Admission No: ${credentials.admissionNumber}`,
                        `Class: ${credentials.classLevel}`,
                        `Email: ${credentials.email}`,
                        `Password: ${credentials.password}`,
                        `Login URL: ${window.location.origin}/portal/login`,
                      ].join('\n'),
                      'stu-all',
                    )
                  }
                >
                  {copiedKey === 'stu-all' ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                  {copiedKey === 'stu-all' ? 'Copied All!' : 'Copy All Details'}
                </button>
                <button type="button" className="btn btn--gold" onClick={() => setCredentials(null)}>
                  Done
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this student record?"
        message={
          deleteTarget
            ? `${deleteTarget.full_name} (${deleteTarget.admission_number}) will be removed from the Students list.`
            : ''
        }
        confirmLabel="Delete Student"
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />

      {docPrint && (
        <DocumentPrintModal
          title={
            docPrint.mode === 'letter'
              ? `Admission Letter — ${docPrint.student.full_name}`
              : docPrint.mode === 'form'
                ? `Admission Form — ${docPrint.student.full_name}`
                : `Resumption Items — ${docPrint.student.class_level}`
          }
          onClose={() => setDocPrint(null)}
        >
          {docPrint.mode === 'letter' && <AdmissionLetterDoc student={docPrint.student} />}
          {docPrint.mode === 'form' && <AdmissionFormDoc student={docPrint.student} />}
          {docPrint.mode === 'resumption' && (
            <ResumptionChecklistDoc
              classLevel={docPrint.student.class_level}
              studentName={docPrint.student.full_name}
            />
          )}
        </DocumentPrintModal>
      )}
    </>
  );
}

