import { useCallback, useEffect, useState } from 'react';
import { BookOpen, GraduationCap, Info, Save, ShieldCheck, UserCog, Users } from 'lucide-react';
import { Alert } from '../components/Alert';
import { useAuth } from '../context/AuthContext';
import { fetchProfiles, updateProfile } from '../lib/api';
import { ROLE_LABELS } from '../lib/roles';
import { useRealtimeTables } from '../lib/useRealtime';
import { formatDate, getErrorMessage, initials } from '../lib/utils';
import type { Profile, Role } from '../types';
import { AdminEmpty, AdminLoading, AdminPageHeader } from './AdminUi';

interface DraftFields {
  role: Role;
  classLevel: string;
  admissionNumber: string;
}

export function AdminTeamPage() {
  const { user } = useAuth();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [drafts, setDrafts] = useState<Record<string, DraftFields>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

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
        description="Manage administrators, editors, teachers and students in real time."
        actions={
          <span className="admin-status">
            <Users size={14} aria-hidden="true" /> {profiles.length} {profiles.length === 1 ? 'account' : 'accounts'}
          </span>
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

      <Alert tone="info" title="How role-based access works">
        Administrators have full control over school operations, results, PINs, store orders, enquiries, messages and
        accounts. Editors manage website content, gallery, news, notices and e-learning. Teachers manage class attendance,
        assignments and class results. Students view their own results, attendance, assignments and ID card. Changes
        sync in real time and are enforced by Supabase Row Level Security.
      </Alert>

      <div className="role-cards">
        <article className="role-card">
          <span className="role-card__icon" aria-hidden="true">
            <ShieldCheck size={22} />
          </span>
          <h2>Administrator</h2>
          <p>Full access to every console section, results, PINs, store, enquiries, messages and account roles.</p>
        </article>
        <article className="role-card">
          <span className="role-card__icon role-card__icon--gold" aria-hidden="true">
            <UserCog size={22} />
          </span>
          <h2>Editor</h2>
          <p>Updates website content, gallery photographs, news and events, statistics, notices and e-learning.</p>
        </article>
        <article className="role-card">
          <span className="role-card__icon" aria-hidden="true">
            <BookOpen size={22} />
          </span>
          <h2>Teacher</h2>
          <p>Uses the Teacher Portal for daily class attendance, assignments, class results, ID cards and messages.</p>
        </article>
        <article className="role-card">
          <span className="role-card__icon role-card__icon--gold" aria-hidden="true">
            <GraduationCap size={22} />
          </span>
          <h2>Student</h2>
          <p>Uses the Student Portal to check own report card, attendance, assignments, ID card and messages.</p>
        </article>
      </div>

      {loading ? (
        <AdminLoading label="Loading accounts…" />
      ) : profiles.length === 0 ? (
        <div className="admin-card">
          <AdminEmpty
            icon={<Users size={28} />}
            title="No profiles found"
            text="Profiles are created automatically when an administrator adds a user in Supabase Authentication."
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
                  <th>Action</th>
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
                        <button
                          type="button"
                          className="btn btn--navy btn--sm"
                          disabled={!dirty || updatingId === profile.id}
                          onClick={() => void handleSave(profile)}
                        >
                          <Save size={14} aria-hidden="true" />
                          {updatingId === profile.id ? 'Saving…' : 'Save'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="admin-card admin-info-panel">
        <span className="admin-info-panel__icon" aria-hidden="true">
          <Info size={22} />
        </span>
        <div>
          <h2>Adding a new school account</h2>
          <p>
            In your Supabase project, open Authentication → Users → Add user to create a login. A profile is created
            automatically and appears here in real time. Assign its role (Administrator, Editor, Teacher or Student),
            plus class level for teachers and admission number for students, then click Save.
          </p>
        </div>
      </div>
    </>
  );
}
