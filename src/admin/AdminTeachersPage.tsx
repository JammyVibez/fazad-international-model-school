import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  Check,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  KeyRound,
  Plus,
  RefreshCw,
  Save,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { Alert } from '../components/Alert';
import { Spinner } from '../components/Spinner';
import { createAccount, generatePortalPassword } from '../lib/api';
import {
  createTeacherRecord,
  deleteTeacherRecord,
  fetchTeachers,
  updateTeacherRecord,
} from '../lib/schoolApi';
import { useRealtimeTables } from '../lib/useRealtime';
import { getErrorMessage, initials, phoneToTel } from '../lib/utils';
import {
  SCHOOL_CLASSES,
  TEACHER_STATUSES,
  type TeacherRecord,
  type TeacherStatus,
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
  const [rows, setRows] = useState<TeacherRecord[]>([]);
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
      setRows(await fetchTeachers());
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeTables(['teachers'], () => {
    void load(true);
  });

  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => setSuccess(null), 5000);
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
        [row.full_name, row.staff_id, row.subject, row.class_level, row.email, row.phone, row.qualification]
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
      if (editing) {
        const updated = await updateTeacherRecord(editing.id, {
          full_name: form.full_name.trim(),
          email: form.email.trim().toLowerCase(),
          phone: form.phone.trim(),
          subject: form.subject.trim(),
          class_level: form.class_level.trim(),
          qualification: form.qualification.trim(),
          status: form.status,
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
        setRows((current) => [created, ...current]);
        setSuccess(`${created.full_name} added (${created.staff_id}).`);
      }
      setEditorOpen(false);
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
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
        title="Teachers"
        description="Manage teaching staff records, auto-assigned staff IDs, subjects, assigned classes, and Teacher Portal logins."
        actions={
          <button type="button" className="btn btn--gold btn--sm" onClick={openAdd}>
            <Plus size={16} aria-hidden="true" />
            Add Teacher
          </button>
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
            placeholder="Search by name, staff ID, subject, class or email…"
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
            text="Add your teaching staff here to track staff IDs, subjects, assigned classes, and portal access."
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
                  <th>Staff ID</th>
                  <th>Subject / Class</th>
                  <th>Contact</th>
                  <th>Portal</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <div className="admin-person-cell">
                        <span className="admin-avatar" aria-hidden="true">
                          {initials(row.full_name)}
                        </span>
                        <div>
                          <strong>{row.full_name}</strong>
                          <span>{row.qualification || 'Staff member'}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <strong style={{ color: 'var(--navy-800)', fontFamily: 'monospace', fontSize: '0.84rem' }}>
                        {row.staff_id}
                      </strong>
                    </td>
                    <td>
                      <strong>{row.subject || '—'}</strong>
                      <span>{row.class_level || 'Unassigned'}</span>
                    </td>
                    <td>
                      {row.phone ? <a href={`tel:${phoneToTel(row.phone)}`}>{row.phone}</a> : <strong>—</strong>}
                      <span>{row.email || '—'}</span>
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
                      <span className={`status-badge status-badge--${row.status}`}>{statusLabel(row.status)}</span>
                    </td>
                    <td>
                      <div className="admin-row-actions">
                        <button
                          type="button"
                          className="admin-icon-btn"
                          onClick={() => openEdit(row)}
                          title="Edit teacher"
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
                ))}
              </tbody>
            </table>
          </div>
        </div>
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
            <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="teacher-form-title">
              <div className="admin-modal__head">
                <div>
                  <span className="eyebrow">Teaching Staff</span>
                  <h2 id="teacher-form-title">{editing ? 'Edit Teacher' : 'Add New Teacher'}</h2>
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
                    <AdminField label="Full Name" htmlFor="tch-name" className="admin-field--full">
                      <input
                        id="tch-name"
                        value={form.full_name}
                        onChange={(e) => setForm((c) => ({ ...c, full_name: e.target.value }))}
                        placeholder="e.g. Mallam Yusuf Bello"
                        required
                      />
                    </AdminField>
                    <AdminField label="Subject Taught" htmlFor="tch-subject">
                      <input
                        id="tch-subject"
                        value={form.subject}
                        onChange={(e) => setForm((c) => ({ ...c, subject: e.target.value }))}
                        placeholder="e.g. Mathematics"
                      />
                    </AdminField>
                    <AdminField label="Assigned Class (optional)" htmlFor="tch-class">
                      <select
                        id="tch-class"
                        value={form.class_level}
                        onChange={(e) => setForm((c) => ({ ...c, class_level: e.target.value }))}
                      >
                        <option value="">Unassigned</option>
                        {classList.map((cls) => (
                          <option key={cls} value={cls}>
                            {cls}
                          </option>
                        ))}
                      </select>
                    </AdminField>
                    <AdminField label="Qualification" htmlFor="tch-qual">
                      <input
                        id="tch-qual"
                        value={form.qualification}
                        onChange={(e) => setForm((c) => ({ ...c, qualification: e.target.value }))}
                        placeholder="e.g. B.Ed Mathematics"
                      />
                    </AdminField>
                    {editing ? (
                      <AdminField label="Status" htmlFor="tch-status">
                        <select
                          id="tch-status"
                          value={form.status}
                          onChange={(e) => setForm((c) => ({ ...c, status: e.target.value as TeacherStatus }))}
                        >
                          {TEACHER_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {statusLabel(s)}
                            </option>
                          ))}
                        </select>
                      </AdminField>
                    ) : (
                      <AdminField
                        label="Staff ID (optional)"
                        hint="Leave blank to auto-assign TCH/YYYY/001."
                        htmlFor="tch-id"
                      >
                        <input
                          id="tch-id"
                          value={form.staff_id}
                          onChange={(e) => setForm((c) => ({ ...c, staff_id: e.target.value.toUpperCase() }))}
                          placeholder="Auto-generated"
                        />
                      </AdminField>
                    )}
                    <AdminField label="Phone Number" htmlFor="tch-phone">
                      <input
                        id="tch-phone"
                        type="tel"
                        value={form.phone}
                        onChange={(e) => setForm((c) => ({ ...c, phone: e.target.value }))}
                        placeholder="e.g. 08030001122"
                      />
                    </AdminField>
                    <AdminField label="Email Address" htmlFor="tch-email">
                      <input
                        id="tch-email"
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm((c) => ({ ...c, email: e.target.value }))}
                        placeholder="e.g. yusuf@fazadschool.ng"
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
                    {saving ? 'Saving…' : editing ? 'Save Changes' : 'Add Teacher'}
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
            <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="tch-portal-title">
              <div className="admin-modal__head">
                <div>
                  <span className="eyebrow">Teacher Portal</span>
                  <h2 id="tch-portal-title">Create Login for {portalTarget.full_name}</h2>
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
                    Staff ID: <strong>{portalTarget.staff_id}</strong>
                    {portalTarget.class_level ? ` · Class: ${portalTarget.class_level}` : ''}
                  </p>
                  <div className="admin-grid-2">
                    <AdminField label="Portal Email" htmlFor="tch-portal-email" className="admin-field--full">
                      <input
                        id="tch-portal-email"
                        type="email"
                        value={portalEmail}
                        onChange={(e) => setPortalEmail(e.target.value)}
                        placeholder="teacher@fazadschool.ng"
                        required
                      />
                    </AdminField>
                    <AdminField label="Portal Password" htmlFor="tch-portal-pw" className="admin-field--full">
                      <div className="admin-row-actions">
                        <input
                          id="tch-portal-pw"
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
            <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="tch-cred-title">
              <div className="admin-modal__head">
                <div>
                  <span className="eyebrow">Login Details</span>
                  <h2 id="tch-cred-title">Teacher Portal Ready</h2>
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
                  <p><strong>Teacher:</strong> {credentials.fullName}</p>
                  <p><strong>Staff ID:</strong> {credentials.staffId}</p>
                  {credentials.classLevel && <p><strong>Class:</strong> {credentials.classLevel}</p>}
                  <p><strong>Email:</strong> {credentials.email}</p>
                  <p style={{ marginTop: 10 }}>
                    <strong>Password:</strong>{' '}
                    <button
                      type="button"
                      className="pin-code pin-code--small"
                      onClick={() => void copyText(credentials.password, 'tch-pw')}
                    >
                      <span>{credentials.password}</span>
                      {copiedKey === 'tch-pw' ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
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
                        `FAZAD INTERNATIONAL MODEL SCHOOL — Teacher Portal`,
                        `Teacher: ${credentials.fullName}`,
                        `Staff ID: ${credentials.staffId}`,
                        credentials.classLevel ? `Class: ${credentials.classLevel}` : '',
                        `Email: ${credentials.email}`,
                        `Password: ${credentials.password}`,
                        `Login URL: ${window.location.origin}/portal/login`,
                      ]
                        .filter(Boolean)
                        .join('\n'),
                      'tch-all',
                    )
                  }
                >
                  {copiedKey === 'tch-all' ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                  {copiedKey === 'tch-all' ? 'Copied All!' : 'Copy All Details'}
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
        title="Delete this teacher record?"
        message={
          deleteTarget
            ? `${deleteTarget.full_name} (${deleteTarget.staff_id}) will be removed from the Teachers list.`
            : ''
        }
        confirmLabel="Delete Teacher"
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
