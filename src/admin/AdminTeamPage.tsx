import { useCallback, useEffect, useState } from 'react';
import { Info, ShieldCheck, UserCog, Users } from 'lucide-react';
import { Alert } from '../components/Alert';
import { useAuth } from '../context/AuthContext';
import { fetchProfiles, updateProfileRole } from '../lib/api';
import { formatDate, getErrorMessage, initials } from '../lib/utils';
import type { Profile, Role } from '../types';
import { AdminEmpty, AdminLoading, AdminPageHeader } from './AdminUi';

export function AdminTeamPage() {
  const { user, isDemo } = useAuth();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setProfiles(await fetchProfiles());
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => setSuccess(null), 5000);
    return () => window.clearTimeout(timer);
  }, [success]);

  const handleRoleChange = async (profile: Profile, role: Role) => {
    if (profile.id === user?.id) {
      setError('You cannot change your own role. Ask another administrator to update it.');
      return;
    }
    setUpdatingId(profile.id);
    setError(null);
    try {
      const updated = await updateProfileRole(profile.id, role);
      setProfiles((current) => current.map((item) => (item.id === profile.id ? { ...item, ...updated } : item)));
      setSuccess(`${profile.fullName || profile.email} is now ${role === 'admin' ? 'an administrator' : 'an editor'}.`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <>
      <AdminPageHeader
        title="Team & Roles"
        description="Control who can access the admin dashboard and what each staff member can manage."
        actions={
          <span className="admin-status">
            <Users size={14} aria-hidden="true" /> {profiles.length} staff {profiles.length === 1 ? 'account' : 'accounts'}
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
        Administrators have full access, including admission enquiries, messages and staff roles. Editors can manage
        website content, gallery photographs, news, events and statistics. These rules are enforced in the database with
        Row Level Security, not only in this dashboard.
      </Alert>

      <div className="role-cards">
        <article className="role-card">
          <span className="role-card__icon" aria-hidden="true">
            <ShieldCheck size={22} />
          </span>
          <h2>Administrator</h2>
          <p>Full access to every section of the admin console, including enquiries, messages and team roles.</p>
        </article>
        <article className="role-card">
          <span className="role-card__icon role-card__icon--gold" aria-hidden="true">
            <UserCog size={22} />
          </span>
          <h2>Editor</h2>
          <p>Can update website content, gallery photographs, news and events, and homepage statistics.</p>
        </article>
      </div>

      {loading ? (
        <AdminLoading label="Loading staff accounts…" />
      ) : profiles.length === 0 ? (
        <div className="admin-card">
          <AdminEmpty
            icon={<Users size={28} />}
            title="No staff profiles found"
            text="Staff profiles are created automatically when an administrator adds a user in Supabase Authentication."
          />
        </div>
      ) : (
        <div className="admin-card">
          <div className="admin-table-wrap">
            <table className="admin-table admin-table--team">
              <thead>
                <tr>
                  <th>Staff Member</th>
                  <th>Role</th>
                  <th>Access</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {profiles.map((profile) => {
                  const isSelf = profile.id === user?.id;
                  return (
                    <tr key={profile.id}>
                      <td>
                        <div className="admin-person-cell">
                          <span className="admin-avatar" aria-hidden="true">
                            {initials(profile.fullName || profile.email)}
                          </span>
                          <div>
                            <strong>
                              {profile.fullName || 'Staff member'}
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
                          value={profile.role}
                          disabled={isSelf || updatingId === profile.id}
                          onChange={(event) => void handleRoleChange(profile, event.target.value as Role)}
                        >
                          <option value="editor">Editor</option>
                          <option value="admin">Administrator</option>
                        </select>
                        {isSelf && <span className="admin-role-hint">You cannot change your own role.</span>}
                        {updatingId === profile.id && <span className="admin-role-hint">Updating…</span>}
                      </td>
                      <td>
                        {profile.role === 'admin'
                          ? 'All content, admissions, messages and team roles.'
                          : 'Content, gallery, news and statistics.'}
                      </td>
                      <td>{formatDate(profile.createdAt)}</td>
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
          <h2>Adding a new staff member</h2>
          {isDemo ? (
            <p>
              Demo mode uses two fixed preview accounts. When Supabase is connected, add staff in your Supabase project
              under Authentication → Users → Add user. A profile is created automatically with the Editor role, and you
              can promote them to Administrator on this page.
            </p>
          ) : (
            <p>
              In your Supabase project, open Authentication → Users → Add user to create an account. A staff profile is
              created automatically with the Editor role. Return to this page to promote the person to Administrator if
              needed. To create the very first administrator, run the promotion SQL in the Supabase SQL Editor (see the
              project README).
            </p>
          )}
        </div>
      </div>
    </>
  );
}
