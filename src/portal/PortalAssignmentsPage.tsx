import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { BookOpenCheck, Plus } from 'lucide-react';
import { Alert } from '../components/Alert';
import { Spinner } from '../components/Spinner';
import { useAuth } from '../context/AuthContext';
import { fetchAssignments, saveAssignment } from '../lib/schoolApi';
import { formatDate, getErrorMessage, todayISO } from '../lib/utils';import { useRealtimeTables } from '../lib/useRealtime';

import { SCHOOL_CLASSES, type Assignment } from '../types';
import { AdminEmpty, AdminField, AdminLoading, AdminPageHeader } from '../admin/AdminUi';

export function PortalAssignmentsPage() {
  const { user } = useAuth();
  const isTeacher = user?.role === 'teacher';
  const classLevel = user?.classLevel ?? 'JSS 2A';
  const [rows, setRows] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    subject: '',
    class_level: classLevel,
    due_date: todayISO(),
    instructions: '',
  });

  const load = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
    setError(null);
    try {
      setRows(await fetchAssignments());
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeTables(['assignments'], () => {
    void load(true);
  });

  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => setSuccess(null), 4500);
    return () => window.clearTimeout(timer);
  }, [success]);

  const visible = useMemo(
    () =>
      rows
        .filter((row) => row.class_level === classLevel || row.class_level === 'All Classes')
        .sort((a, b) => a.due_date.localeCompare(b.due_date)),
    [rows, classLevel],
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    if (form.title.trim().length < 2) return setFormError('Enter an assignment title.');
    if (form.subject.trim().length < 2) return setFormError('Enter the subject.');
    if (!form.class_level.trim()) return setFormError('Enter the class.');
    if (!form.due_date) return setFormError('Choose a due date.');
    if (form.instructions.trim().length < 5) return setFormError('Enter the assignment instructions.');
    setSaving(true);
    try {
      await saveAssignment({
        title: form.title.trim(),
        instructions: form.instructions.trim(),
        subject: form.subject.trim(),
        class_level: form.class_level.trim(),
        due_date: form.due_date,
      });
      setForm({ title: '', subject: '', class_level: classLevel, due_date: todayISO(), instructions: '' });
      setSuccess('Assignment published to the class.');
      await load();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <AdminPageHeader
        title={isTeacher ? 'Class Assignments' : 'My Assignments'}
        description={
          isTeacher
            ? `Create assignments for ${classLevel}. Students see them in the portal and on the public E-Learning page.`
            : `Assignments for ${classLevel}. Submit your work to your subject teacher on or before the due date.`
        }
      />
      {error && <Alert tone="error" title="Could not load assignments">{error}</Alert>}
      {success && <Alert tone="success" onDismiss={() => setSuccess(null)}>{success}</Alert>}

      {isTeacher && (
        <section className="admin-card">
          <div className="admin-card__head">
            <div>
              <h2>New Assignment</h2>
              <p>Give clear instructions, a subject and a due date.</p>
            </div>
          </div>
          <div className="admin-card__body">
            {formError && <Alert tone="error">{formError}</Alert>}
            <form className="admin-form" onSubmit={handleSubmit} noValidate>
              <div className="admin-grid-2">
                <AdminField label="Title" htmlFor="portal-assignment-title">
                  <input id="portal-assignment-title" value={form.title} onChange={(event) => setForm((c) => ({ ...c, title: event.target.value }))} required />
                </AdminField>
                <AdminField label="Subject" htmlFor="portal-assignment-subject">
                  <input id="portal-assignment-subject" value={form.subject} onChange={(event) => setForm((c) => ({ ...c, subject: event.target.value }))} required />
                </AdminField>
                <AdminField label="Class" htmlFor="portal-assignment-class">
                  <input id="portal-assignment-class" list="portal-assignment-classes" value={form.class_level} onChange={(event) => setForm((c) => ({ ...c, class_level: event.target.value }))} required />
                  <datalist id="portal-assignment-classes">
                    {SCHOOL_CLASSES.map((item) => <option key={item} value={item} />)}
                  </datalist>
                </AdminField>
                <AdminField label="Due Date" htmlFor="portal-assignment-due">
                  <input id="portal-assignment-due" type="date" value={form.due_date} onChange={(event) => setForm((c) => ({ ...c, due_date: event.target.value }))} required />
                </AdminField>
                <AdminField label="Instructions" htmlFor="portal-assignment-instructions" className="admin-field--full">
                  <textarea id="portal-assignment-instructions" rows={3} value={form.instructions} onChange={(event) => setForm((c) => ({ ...c, instructions: event.target.value }))} required />
                </AdminField>
              </div>
              <button type="submit" className="btn btn--gold" disabled={saving}>
                {saving ? <Spinner /> : <Plus size={17} aria-hidden="true" />}
                {saving ? 'Publishing…' : 'Publish Assignment'}
              </button>
            </form>
          </div>
        </section>
      )}

      {loading ? (
        <AdminLoading label="Loading assignments…" />
      ) : visible.length === 0 ? (
        <div className="admin-card">
          <AdminEmpty icon={<BookOpenCheck size={28} />} title="No assignments yet" text={isTeacher ? 'Use the form above to publish the first assignment.' : 'Your teachers have not posted any assignments for your class yet.'} />
        </div>
      ) : (
        <div className="portal-assignment-grid">
          {visible.map((assignment) => (
            <article key={assignment.id} className="portal-assignment-card">
              <div className="portal-assignment-card__top">
                <span>{assignment.subject}</span>
                <span>{assignment.class_level}</span>
              </div>
              <h3>{assignment.title}</h3>
              <p>{assignment.instructions}</p>
              <footer>
                <span>Due {formatDate(assignment.due_date)}</span>
              </footer>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
