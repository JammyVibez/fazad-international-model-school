import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  Check,
  Copy,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  UserCog,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { Alert } from '../components/Alert';
import { Spinner } from '../components/Spinner';
import { useAuth } from '../context/AuthContext';
import {
  createAccount,
  deleteAccount,
  fetchProfiles,
  generateAdmissionNumber,
  generatePortalPassword,
  resetAccountPassword,
  updateProfile,
} from '../lib/api';
import { ROLE_LABELS } from '../lib/roles';
import { useRealtimeTables } from '../lib/useRealtime';
import { formatDate, getErrorMessage, initials } from '../lib/utils';
import { SCHOOL_CLASSES, type Profile, type Role } from '../types';
import { AdminEmpty, AdminField, AdminLoading, AdminPageHeader, ConfirmDialog } from './AdminUi';

interface DraftFields {
  role: Role;
  classLevel: string;
  admissionNumber: string;
}

interface CreateForm {
  fullName: string;
  email: string;
  role: Role;
  classLevel: string;
  admissionNumber: string;
  password: string;
}

interface CreatedCredentials {
  fullName: string;
  email: string;
  role: Role;
  classLevel?: string;
  admissionNumber?: string;
  password: string;
  heading: string;
}

export function AdminTeamPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [drafts, setDrafts] = useState<Record<string, DraftFields>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Create account modal
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState<CreateForm>({
    fullName: '',
    email: '',
    role: 'student',
    classLevel: '',
    admissionNumber: '',
    password: '',
  });
  const [showCreatePassword, setShowCreatePassword] = useState(true);
  const [createError, setCreateError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  // Reset password modal
  const [resetTarget, setResetTarget] = useState<Profile | null>(null);
  const [resetPassword, setResetPassword] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(true);
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<Profile | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Shareable credentials modal
  const [credentials, setCredentials] = useState<CreatedCredentials | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const next = await fetchProfiles();
      setProfiles(next);
      setDrafts((current) => {
        const mapped: Record<string, DraftFields> = {};
        for (const p of next) {
          mapped[p.id] = current[p.id] ?? {
            role: p.role,
            classLevel: p.classLevel ?? '',
            admissionNumber: p.admissionNumber ?? '',
          };
        }
        return mapped;
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(false);
  }, [load]);

  useRealtimeTables(['profiles'], () => {
    void load(true);
  });

  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => setSuccess(null), 5000);
    return () => window.clearTimeout(timer);
  }, [success]);

  const setDraft = (id: string, patch: Partial<DraftFields>) => {
    setDrafts((current) => {
      const base = profiles.find((item) => item.id === id);
      const prev = current[id] ?? {
        role: base?.role ?? 'editor',
        classLevel: base?.classLevel ?? '',
        admissionNumber: base?.admissionNumber ?? '',
      };
      return { ...current, [id]: { ...prev, ...patch } };
    });
  };

  const openCreateModal = (defaultRole: Role = 'student') => {
    setCreateError(null);
    setShowCreatePassword(true);
    setCreateForm({
      fullName: '',
      email: '',
      role: defaultRole,
      classLevel: defaultRole === 'student' ? SCHOOL_CLASSES[0] : '',
      admissionNumber: defaultRole === 'student' ? generateAdmissionNumber(SCHOOL_CLASSES[0]) : '',
      password: generatePortalPassword(12),
    });
    setCreateOpen(true);
  };

  const handleCreateRoleChange = (role: Role) => {
    setCreateForm((current) => ({
      ...current,
      role,
      admissionNumber:
        role === 'student' ? current.admissionNumber || generateAdmissionNumber(current.classLevel) : '',
      classLevel: role === 'student' || role === 'teacher' ? current.classLevel : '',
    }));
  };

  const handleCreateSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCreateError(null);

    if (createForm.fullName.trim().length < 2) {
      setCreateError('Please enter the account holder’s full name.');
      return;
    }
    if (!createForm.email.trim() || !createForm.email.includes('@')) {
      setCreateError('Please enter a valid email address.');
      return;
    }
    if (createForm.password.length < 8) {
      setCreateError('Portal password must be at least 8 characters long.');
      return;
    }

    setCreating(true);
    try {
      const profile = await createAccount({
        fullName: createForm.fullName,
        email: createForm.email,
        role: createForm.role,
        classLevel: createForm.classLevel,
        admissionNumber: createForm.role === 'student' ? createForm.admissionNumber : '',
        password: createForm.password,
      });
      setCreateOpen(false);
      setCredentials({
        heading: 'Account Created — Share Login Details',
        fullName: profile.fullName || createForm.fullName.trim(),
        email: profile.email || createForm.email.trim().toLowerCase(),
        role: profile.role,
        classLevel: profile.classLevel,
        admissionNumber: profile.admissionNumber,
        password: createForm.password,
      });
      setSuccess(`${profile.fullName || profile.email} created as ${ROLE_LABELS[profile.role]}.`);
      await load(true);
    } catch (err) {
      setCreateError(getErrorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  const openResetModal = (profile: Profile) => {
    setResetTarget(profile);
    setResetPassword(generatePortalPassword(12));
    setShowResetPassword(true);
    setResetError(null);
  };

  const handleResetSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!resetTarget) return;
    setResetError(null);
    if (resetPassword.length < 8) {
      setResetError('Portal password must be at least 8 characters long.');
      return;
    }
    setResetting(true);
    try {
      await resetAccountPassword(resetTarget.id, resetPassword);
      const target = resetTarget;
      const newPw = resetPassword;
      setResetTarget(null);
      setCredentials({
        heading: 'Portal Password Reset',
        fullName: target.fullName || target.email,
        email: target.email,
        role: target.role,
        classLevel: target.classLevel,
        admissionNumber: target.admissionNumber,
        password: newPw,
      });
      setSuccess(`Password reset for ${target.fullName || target.email}.`);
    } catch (err) {
      setResetError(getErrorMessage(err));
    } finally {
      setResetting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteAccount(deleteTarget.id);
      setSuccess(`${deleteTarget.fullName || deleteTarget.email} has been removed.`);
      setDeleteTarget(null);
      await load(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const handleSave = async (profile: Profile) => {
    const draft = drafts[profile.id];
    if (!draft) return;
    const isSelf = profile.id === user?.id;
    if (isSelf && draft.role !== profile.role) {
      setError('You cannot change your own role. Ask another administrator to update it.');
      return;
    }
    setUpdatingId(profile.id);
    setError(null);
    try {
      const updated = await updateProfile(profile.id, {
        role: isSelf ? profile.role : draft.role,
        classLevel: draft.classLevel,
        admissionNumber: draft.admissionNumber,
      });
      setProfiles((current) => current.map((item) => (item.id === profile.id ? { ...item, ...updated } : item)));
      setDrafts((current) => ({
        ...current,
        [profile.id]: {
          role: updated.role,
          classLevel: updated.classLevel ?? '',
          admissionNumber: updated.admissionNumber ?? '',
        },
      }));
      setSuccess(`${updated.fullName || updated.email} updated (${ROLE_LABELS[updated.role]}).`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setUpdatingId(null);
    }
  };

  const copyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      setError('Could not copy automatically. Please select and copy manually.');
    }
  };

  const formatCredentialsBundle = (cred: CreatedCredentials) => {
    const lines = [
      `FAZAD INTERNATIONAL MODEL SCHOOL — Portal Login`,
      `Name: ${cred.fullName}`,
      `Role: ${ROLE_LABELS[cred.role]}`,
      `Email: ${cred.email}`,
    ];
    if (cred.admissionNumber) lines.push(`Admission No: ${cred.admissionNumber}`);
    if (cred.classLevel) lines.push(`Class: ${cred.classLevel}`);
    lines.push(`Password: ${cred.password}`);
    lines.push(`Login URL: ${window.location.origin}/portal/login`);
    return lines.join('\n');
  };

  const isDirty = (profile: Profile) => {
    const draft = drafts[profile.id];
    if (!draft) return false;
    return (
      draft.role !== profile.role ||
      draft.classLevel.trim() !== (profile.classLevel ?? '') ||
      draft.admissionNumber.trim().toUpperCase() !== (profile.admissionNumber ?? '').toUpperCase()
    );
  };

  return (
    <>
      <AdminPageHeader
        title="Team & Roles"
        description="Create student, teacher, editor and admin accounts, generate portal passwords, and manage roles in real time."
        actions={
          <div className="admin-row-actions">
            <span className="admin-status">
              <Users size={14} aria-hidden="true" /> {profiles.length} {profiles.length === 1 ? 'account' : 'accounts'}
            </span>
            {isAdmin && (
              <button type="button" className="btn btn--gold btn--sm" onClick={() => openCreateModal('student')}>
                <UserPlus size={16} aria-hidden="true" />
                Add Account
              </button>
            )}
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

      {isAdmin && (
        <div className="role-cards">
          <article className="role-card">
            <span className="role-card__icon" aria-hidden="true">
              <ShieldCheck size={22} />
            </span>
            <h2>Administrator</h2>
            <p>Full access to every console section, results, PINs, store, enquiries, messages and accounts.</p>
          </article>
          <article className="role-card">
            <span className="role-card__icon role-card__icon--gold" aria-hidden="true">
              <UserCog size={22} />
            </span>
            <h2>Editor</h2>
            <p>Updates website content, gallery photographs, news and events, statistics, notices and e-learning.</p>
            <button type="button" className="btn btn--outline-navy btn--sm" style={{ marginTop: 12 }} onClick={() => openCreateModal('editor')}>
              <UserPlus size={14} aria-hidden="true" /> Add Editor
            </button>
          </article>
          <article className="role-card">
            <span className="role-card__icon" aria-hidden="true">
              <BookOpen size={22} />
            </span>
            <h2>Teacher</h2>
            <p>Uses the Teacher Portal for daily class attendance, assignments, class results, ID cards and messages.</p>
            <button type="button" className="btn btn--outline-navy btn--sm" style={{ marginTop: 12 }} onClick={() => openCreateModal('teacher')}>
              <UserPlus size={14} aria-hidden="true" /> Add Teacher
            </button>
          </article>
          <article className="role-card">
            <span className="role-card__icon role-card__icon--gold" aria-hidden="true">
              <GraduationCap size={22} />
            </span>
            <h2>Student</h2>
            <p>Uses the Student Portal to check own report card, attendance, assignments, ID card and messages.</p>
            <button type="button" className="btn btn--outline-navy btn--sm" style={{ marginTop: 12 }} onClick={() => openCreateModal('student')}>
              <UserPlus size={14} aria-hidden="true" /> Add Student
            </button>
          </article>
        </div>
      )}

      {loading ? (
        <AdminLoading label="Loading accounts…" />
      ) : profiles.length === 0 ? (
        <div className="admin-card">
          <AdminEmpty
            icon={<Users size={28} />}
            title="No profiles found"
            text="Click Add Account to create a student, teacher, editor or administrator login."
            action={
              isAdmin ? (
                <button type="button" className="btn btn--gold" onClick={() => openCreateModal('student')}>
                  <UserPlus size={16} aria-hidden="true" /> Add Account
                </button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="admin-card">
          <div className="admin-table-wrap">
            <table className="admin-table admin-table--team">
              <thead>
                <tr>
                  <th>Account</th>
                  <th>Role</th>
                  <th>Class Level</th>
                  <th>Admission No</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {profiles.map((profile) => {
                  const isSelf = profile.id === user?.id;
                  const draft = drafts[profile.id] ?? {
                    role: profile.role,
                    classLevel: profile.classLevel ?? '',
                    admissionNumber: profile.admissionNumber ?? '',
                  };
                  const dirty = isDirty(profile);
                  return (
                    <tr key={profile.id}>
                      <td>
                        <div className="admin-person-cell">
                          <span className="admin-avatar" aria-hidden="true">
                            {initials(profile.fullName || profile.email)}
                          </span>
                          <div>
                            <strong>
                              {profile.fullName || 'Account'}
                              {isSelf && <span className="admin-you-tag">You</span>}
                            </strong>
                            <span>{profile.email}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <label className="sr-only" htmlFor={`role-${profile.id}`}>
                          Role for {profile.fullName || profile.email}
                        </label>
                        <select
                          id={`role-${profile.id}`}
                          className="admin-role-select"
                          value={draft.role}
                          disabled={isSelf || updatingId === profile.id}
                          onChange={(event) => setDraft(profile.id, { role: event.target.value as Role })}
                        >
                          <option value="admin">Administrator</option>
                          <option value="editor">Editor</option>
                          <option value="teacher">Teacher</option>
                          <option value="student">Student</option>
                        </select>
                        {isSelf && <span className="admin-role-hint">You cannot change your own role.</span>}
                      </td>
                      <td>
                        <input
                          type="text"
                          className="admin-role-select"
                          placeholder="e.g. JSS 2A"
                          value={draft.classLevel}
                          disabled={updatingId === profile.id}
                          onChange={(event) => setDraft(profile.id, { classLevel: event.target.value })}
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          className="admin-role-select"
                          placeholder="For students"
                          value={draft.admissionNumber}
                          disabled={updatingId === profile.id}
                          onChange={(event) => setDraft(profile.id, { admissionNumber: event.target.value.toUpperCase() })}
                        />
                      </td>
                      <td>{formatDate(profile.createdAt)}</td>
                      <td>
                        <div className="admin-row-actions">
                          <button
                            type="button"
                            className="btn btn--navy btn--sm"
                            disabled={!dirty || updatingId === profile.id}
                            onClick={() => void handleSave(profile)}
                          >
                            <Save size={14} aria-hidden="true" />
                            {updatingId === profile.id ? 'Saving…' : 'Save'}
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              className="btn btn--outline-navy btn--sm"
                              onClick={() => openResetModal(profile)}
                              title="Reset portal password"
                            >
                              <KeyRound size={14} aria-hidden="true" />
                              Password
                            </button>
                          )}
                          {isAdmin && !isSelf && (
                            <button
                              type="button"
                              className="admin-icon-btn admin-icon-btn--danger"
                              onClick={() => setDeleteTarget(profile)}
                              aria-label={`Delete ${profile.fullName || profile.email}`}
                              title="Delete account"
                            >
                              <Trash2 size={15} aria-hidden="true" />
                            </button>
                          )}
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

      {/* Create account modal */}
      {createOpen &&
        createPortal(
          <div
            className="modal-backdrop"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !creating) setCreateOpen(false);
            }}
          >
            <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="create-account-title">
              <div className="admin-modal__head">
                <div>
                  <span className="eyebrow">Account Management</span>
                  <h2 id="create-account-title">Create New {ROLE_LABELS[createForm.role]}</h2>
                </div>
                <button
                  type="button"
                  className="admin-icon-btn"
                  onClick={() => setCreateOpen(false)}
                  aria-label="Close modal"
                  disabled={creating}
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
              <form onSubmit={handleCreateSubmit} noValidate>
                <div className="admin-modal__body">
                  {createError && <Alert tone="error">{createError}</Alert>}
                  <div className="admin-grid-2">
                    <AdminField label="Account Role" htmlFor="new-acc-role">
                      <select
                        id="new-acc-role"
                        value={createForm.role}
                        onChange={(event) => handleCreateRoleChange(event.target.value as Role)}
                      >
                        <option value="student">Student</option>
                        <option value="teacher">Teacher</option>
                        <option value="editor">Editor</option>
                        <option value="admin">Administrator</option>
                      </select>
                    </AdminField>
                    <AdminField label="Full Name" htmlFor="new-acc-name">
                      <input
                        id="new-acc-name"
                        value={createForm.fullName}
                        onChange={(event) => setCreateForm((c) => ({ ...c, fullName: event.target.value }))}
                        placeholder="e.g. Amina Yusuf"
                        required
                      />
                    </AdminField>
                    <AdminField label="Email Address" htmlFor="new-acc-email" className="admin-field--full">
                      <input
                        id="new-acc-email"
                        type="email"
                        value={createForm.email}
                        onChange={(event) => setCreateForm((c) => ({ ...c, email: event.target.value }))}
                        placeholder="e.g. amina.yusuf@fazadschool.ng"
                        required
                      />
                    </AdminField>
                    {(createForm.role === 'student' || createForm.role === 'teacher') && (
                      <AdminField
                        label={createForm.role === 'teacher' ? 'Assigned Class (optional)' : 'Class Level'}
                        htmlFor="new-acc-class"
                      >
                        <select
                          id="new-acc-class"
                          value={createForm.classLevel}
                          onChange={(event) => setCreateForm((c) => ({ ...c, classLevel: event.target.value }))}
                        >
                          <option value="">Select class…</option>
                          {SCHOOL_CLASSES.map((cls) => (
                            <option key={cls} value={cls}>
                              {cls}
                            </option>
                          ))}
                        </select>
                      </AdminField>
                    )}
                    {createForm.role === 'student' && (
                      <AdminField label="Admission Number" htmlFor="new-acc-adm">
                        <div className="admin-row-actions">
                          <input
                            id="new-acc-adm"
                            value={createForm.admissionNumber}
                            onChange={(event) =>
                              setCreateForm((c) => ({ ...c, admissionNumber: event.target.value.toUpperCase() }))
                            }
                            placeholder="FIMS/JSS1A/2026/0001"
                          />
                          <button
                            type="button"
                            className="btn btn--outline-navy btn--sm"
                            onClick={() => setCreateForm((c) => ({ ...c, admissionNumber: generateAdmissionNumber(c.classLevel) }))}
                            title="Generate admission number"
                          >
                            <RefreshCw size={14} aria-hidden="true" />
                          </button>
                        </div>
                      </AdminField>
                    )}
                    <AdminField
                      label="Portal Password"
                      hint="Minimum 8 characters. Click Generate for a secure random password."
                      htmlFor="new-acc-password"
                      className="admin-field--full"
                    >
                      <div className="admin-row-actions">
                        <input
                          id="new-acc-password"
                          type={showCreatePassword ? 'text' : 'password'}
                          value={createForm.password}
                          onChange={(event) => setCreateForm((c) => ({ ...c, password: event.target.value }))}
                          required
                          autoComplete="new-password"
                        />
                        <button
                          type="button"
                          className="btn btn--outline-navy btn--sm"
                          onClick={() => setShowCreatePassword((v) => !v)}
                          aria-label={showCreatePassword ? 'Hide password' : 'Show password'}
                        >
                          {showCreatePassword ? <EyeOff size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />}
                        </button>
                        <button
                          type="button"
                          className="btn btn--outline-navy btn--sm"
                          onClick={() => {
                            setCreateForm((c) => ({ ...c, password: generatePortalPassword(12) }));
                            setShowCreatePassword(true);
                          }}
                        >
                          <RefreshCw size={14} aria-hidden="true" /> Generate
                        </button>
                        <button
                          type="button"
                          className="btn btn--outline-navy btn--sm"
                          onClick={() => void copyText(createForm.password, 'create-pw')}
                          aria-label="Copy password"
                        >
                          {copiedKey === 'create-pw' ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                        </button>
                      </div>
                    </AdminField>
                  </div>
                </div>
                <div className="admin-modal__foot">
                  <button type="button" className="btn btn--outline-navy" onClick={() => setCreateOpen(false)} disabled={creating}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn--gold" disabled={creating}>
                    {creating ? <Spinner /> : <UserPlus size={16} aria-hidden="true" />}
                    {creating ? 'Creating…' : 'Create Account'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}

      {/* Reset password modal */}
      {resetTarget &&
        createPortal(
          <div
            className="modal-backdrop"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !resetting) setResetTarget(null);
            }}
          >
            <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="reset-pw-title">
              <div className="admin-modal__head">
                <div>
                  <span className="eyebrow">Portal Access</span>
                  <h2 id="reset-pw-title">Reset Password</h2>
                </div>
                <button
                  type="button"
                  className="admin-icon-btn"
                  onClick={() => setResetTarget(null)}
                  aria-label="Close modal"
                  disabled={resetting}
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
              <form onSubmit={handleResetSubmit} noValidate>
                <div className="admin-modal__body">
                  {resetError && <Alert tone="error">{resetError}</Alert>}
                  <p className="admin-field__hint" style={{ marginBottom: 14 }}>
                    Set a new portal password for <strong>{resetTarget.fullName || resetTarget.email}</strong> ({resetTarget.email}).
                  </p>
                  <AdminField label="New Portal Password" htmlFor="reset-acc-password">
                    <div className="admin-row-actions">
                      <input
                        id="reset-acc-password"
                        type={showResetPassword ? 'text' : 'password'}
                        value={resetPassword}
                        onChange={(event) => setResetPassword(event.target.value)}
                        required
                        autoComplete="new-password"
                      />
                      <button
                        type="button"
                        className="btn btn--outline-navy btn--sm"
                        onClick={() => setShowResetPassword((v) => !v)}
                        aria-label={showResetPassword ? 'Hide password' : 'Show password'}
                      >
                        {showResetPassword ? <EyeOff size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />}
                      </button>
                      <button
                        type="button"
                        className="btn btn--outline-navy btn--sm"
                        onClick={() => {
                          setResetPassword(generatePortalPassword(12));
                          setShowResetPassword(true);
                        }}
                      >
                        <RefreshCw size={14} aria-hidden="true" /> Generate
                      </button>
                    </div>
                  </AdminField>
                </div>
                <div className="admin-modal__foot">
                  <button type="button" className="btn btn--outline-navy" onClick={() => setResetTarget(null)} disabled={resetting}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn--gold" disabled={resetting}>
                    {resetting ? <Spinner /> : <KeyRound size={16} aria-hidden="true" />}
                    {resetting ? 'Updating…' : 'Save New Password'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}

      {/* Credentials summary modal */}
      {credentials &&
        createPortal(
          <div
            className="modal-backdrop"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setCredentials(null);
            }}
          >
            <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="cred-title">
              <div className="admin-modal__head">
                <div>
                  <span className="eyebrow">Login Details</span>
                  <h2 id="cred-title">{credentials.heading}</h2>
                </div>
                <button type="button" className="admin-icon-btn" onClick={() => setCredentials(null)} aria-label="Close modal">
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
              <div className="admin-modal__body">
                <Alert tone="info">
                  Copy and share these credentials securely. The password will not be shown again after you close this window.
                </Alert>
                <div className="admin-card" style={{ marginTop: 14, padding: 16 }}>
                  <p><strong>Name:</strong> {credentials.fullName}</p>
                  <p><strong>Role:</strong> {ROLE_LABELS[credentials.role]}</p>
                  <p><strong>Email:</strong> {credentials.email}</p>
                  {credentials.admissionNumber && <p><strong>Admission No:</strong> {credentials.admissionNumber}</p>}
                  {credentials.classLevel && <p><strong>Class:</strong> {credentials.classLevel}</p>}
                  <p style={{ marginTop: 10 }}>
                    <strong>Portal Password:</strong>{' '}
                    <button
                      type="button"
                      className="pin-code pin-code--small"
                      onClick={() => void copyText(credentials.password, 'cred-pw')}
                      title="Copy password"
                    >
                      <span>{credentials.password}</span>
                      {copiedKey === 'cred-pw' ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                    </button>
                  </p>
                </div>
              </div>
              <div className="admin-modal__foot admin-modal__foot--between">
                <button
                  type="button"
                  className="btn btn--outline-navy"
                  onClick={() => void copyText(formatCredentialsBundle(credentials), 'cred-all')}
                >
                  {copiedKey === 'cred-all' ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                  {copiedKey === 'cred-all' ? 'Copied All!' : 'Copy All Login Details'}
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
        title="Delete this account?"
        message={
          deleteTarget
            ? `“${deleteTarget.fullName || deleteTarget.email}” will lose portal access permanently. Their academic records remain intact.`
            : ''
        }
        confirmLabel="Delete Account"
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
