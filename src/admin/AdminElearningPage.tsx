import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, ClipboardList, Plus, Trash2, X } from 'lucide-react';
import { Alert } from '../components/Alert';
import { Spinner } from '../components/Spinner';
import {
  deleteAssignment,
  deleteResource,
  fetchAssignments,
  fetchResources,
  saveAssignment,
  saveResource,
} from '../lib/schoolApi';
import { formatDate, getErrorMessage, todayISO } from '../lib/utils';import { useRealtimeTables } from '../lib/useRealtime';

import {
  RESOURCE_TYPES,
  SCHOOL_CLASSES,
  type Assignment,
  type LearningResource,
  type ResourceType,
} from '../types';
import { AdminEmpty, AdminField, AdminLoading, AdminPageHeader, AdminTabs, ConfirmDialog } from './AdminUi';

type Tab = 'resources' | 'assignments';
type DeleteTarget = { kind: 'resource' | 'assignment'; id: string; title: string };

interface ResourceForm {
  id?: string;
  title: string;
  description: string;
  type: ResourceType;
  url: string;
  subject: string;
  class_level: string;
}

interface AssignmentForm {
  id?: string;
  title: string;
  instructions: string;
  subject: string;
  class_level: string;
  due_date: string;
}

const EMPTY_RESOURCE: ResourceForm = {
  title: '',
  description: '',
  type: 'document',
  url: '',
  subject: '',
  class_level: 'JSS 2A',
};

const EMPTY_ASSIGNMENT: AssignmentForm = {
  title: '',
  instructions: '',
  subject: '',
  class_level: 'JSS 2A',
  due_date: '',
};

export function AdminElearningPage() {
  const [tab, setTab] = useState<Tab>('resources');
  const [resources, setResources] = useState<LearningResource[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [modalKind, setModalKind] = useState<Tab | null>(null);
  const [resourceForm, setResourceForm] = useState<ResourceForm>(EMPTY_RESOURCE);
  const [assignmentForm, setAssignmentForm] = useState<AssignmentForm>(EMPTY_ASSIGNMENT);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
    setError(null);
    try {
      const [nextResources, nextAssignments] = await Promise.all([fetchResources(), fetchAssignments()]);
      setResources(nextResources);
      setAssignments(nextAssignments);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeTables(['learning_resources', 'assignments'], () => {
    void load(true);
  });

  useEffect(() => {
    if (!modalKind) return;
    document.body.classList.add('no-scroll');
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) setModalKind(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.classList.remove('no-scroll');
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [modalKind, saving]);

  const openAdd = () => {
    setFormError(null);
    if (tab === 'resources') setResourceForm(EMPTY_RESOURCE);
    else setAssignmentForm({ ...EMPTY_ASSIGNMENT, due_date: todayISO() });
    setModalKind(tab);
  };

  const handleResourceSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (resourceForm.title.trim().length < 3) return setFormError('Enter a resource title.');
    if (!resourceForm.url.trim()) return setFormError('Add a link or file path for the resource.');
    if (!resourceForm.subject.trim()) return setFormError('Enter the subject.');
    setSaving(true);
    setFormError(null);
    try {
      await saveResource({
        id: resourceForm.id,
        title: resourceForm.title.trim(),
        description: resourceForm.description.trim(),
        type: resourceForm.type,
        url: resourceForm.url.trim(),
        subject: resourceForm.subject.trim(),
        class_level: resourceForm.class_level.trim() || 'All Classes',
      });
      await load();
      setModalKind(null);
      setSuccess(resourceForm.id ? 'Learning resource updated.' : 'Learning resource added.');
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAssignmentSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (assignmentForm.title.trim().length < 3) return setFormError('Enter an assignment title.');
    if (assignmentForm.instructions.trim().length < 10) return setFormError('Write the assignment instructions.');
    if (!assignmentForm.subject.trim()) return setFormError('Enter the subject.');
    if (!assignmentForm.due_date) return setFormError('Select a due date.');
    setSaving(true);
    setFormError(null);
    try {
      await saveAssignment({
        id: assignmentForm.id,
        title: assignmentForm.title.trim(),
        instructions: assignmentForm.instructions.trim(),
        subject: assignmentForm.subject.trim(),
        class_level: assignmentForm.class_level.trim() || 'All Classes',
        due_date: assignmentForm.due_date,
      });
      await load();
      setModalKind(null);
      setSuccess(assignmentForm.id ? 'Assignment updated.' : 'Assignment added.');
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.kind === 'resource') await deleteResource(deleteTarget.id);
      else await deleteAssignment(deleteTarget.id);
      await load();
      setDeleteTarget(null);
      setSuccess('Deleted successfully.');
    } catch (err) {
      setError(getErrorMessage(err));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <AdminPageHeader
        title="E-Learning"
        description="Add learning resources and take-home assignments for each class."
        actions={
          <button type="button" className="btn btn--navy" onClick={openAdd}>
            <Plus size={17} aria-hidden="true" /> {tab === 'resources' ? 'New Resource' : 'New Assignment'}
          </button>
        }
      />

      {error && <Alert tone="error" title="Something went wrong">{error}</Alert>}
      {success && <Alert tone="success" onDismiss={() => setSuccess(null)}>{success}</Alert>}

      <AdminTabs
        tabs={[
          { id: 'resources', label: `Resources (${resources.length})` },
          { id: 'assignments', label: `Assignments (${assignments.length})` },
        ]}
        active={tab}
        onChange={(id) => setTab(id as Tab)}
      />

      {loading ? (
        <AdminLoading label="Loading e-learning content…" />
      ) : tab === 'resources' ? (
        resources.length === 0 ? (
          <div className="admin-card">
            <AdminEmpty icon={<BookOpen size={28} />} title="No learning resources yet" text="Add a worksheet, document, video or link for students." action={<button type="button" className="btn btn--navy btn--sm" onClick={openAdd}><Plus size={15} aria-hidden="true" /> New Resource</button>} />
          </div>
        ) : (
          <div className="admin-card">
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr><th>Resource</th><th>Type</th><th>Subject</th><th>Class</th><th><span className="sr-only">Actions</span></th></tr>
                </thead>
                <tbody>
                  {resources.map((row) => (
                    <tr key={row.id}>
                      <td><strong>{row.title}</strong><span>{row.description}</span></td>
                      <td><span className="admin-category-tag">{row.type}</span></td>
                      <td>{row.subject}</td>
                      <td>{row.class_level}</td>
                      <td>
                        <div className="admin-row-actions">
                          <button type="button" className="admin-icon-btn" title="Edit" aria-label={`Edit ${row.title}`} onClick={() => { setFormError(null); setResourceForm({ id: row.id, title: row.title, description: row.description, type: row.type, url: row.url, subject: row.subject, class_level: row.class_level }); setModalKind('resources'); }}>
                            <BookOpen size={16} aria-hidden="true" />
                          </button>
                          <button type="button" className="admin-icon-btn admin-icon-btn--danger" title="Delete" aria-label={`Delete ${row.title}`} onClick={() => setDeleteTarget({ kind: 'resource', id: row.id, title: row.title })}>
                            <Trash2 size={16} aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : assignments.length === 0 ? (
        <div className="admin-card">
          <AdminEmpty icon={<ClipboardList size={28} />} title="No assignments yet" text="Add a take-home task with a due date." action={<button type="button" className="btn btn--navy btn--sm" onClick={openAdd}><Plus size={15} aria-hidden="true" /> New Assignment</button>} />
        </div>
      ) : (
        <div className="admin-card">
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>Assignment</th><th>Subject</th><th>Class</th><th>Due Date</th><th><span className="sr-only">Actions</span></th></tr>
              </thead>
              <tbody>
                {assignments.map((row) => (
                  <tr key={row.id}>
                    <td><strong>{row.title}</strong><span>{row.instructions}</span></td>
                    <td>{row.subject}</td>
                    <td>{row.class_level}</td>
                    <td>{formatDate(row.due_date)}</td>
                    <td>
                      <div className="admin-row-actions">
                        <button type="button" className="admin-icon-btn" title="Edit" aria-label={`Edit ${row.title}`} onClick={() => { setFormError(null); setAssignmentForm({ id: row.id, title: row.title, instructions: row.instructions, subject: row.subject, class_level: row.class_level, due_date: row.due_date }); setModalKind('assignments'); }}>
                          <ClipboardList size={16} aria-hidden="true" />
                        </button>
                        <button type="button" className="admin-icon-btn admin-icon-btn--danger" title="Delete" aria-label={`Delete ${row.title}`} onClick={() => setDeleteTarget({ kind: 'assignment', id: row.id, title: row.title })}>
                          <Trash2 size={16} aria-hidden="true" />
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

      {modalKind &&
        createPortal(
          <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setModalKind(null); }}>
            <div className="admin-modal admin-modal--wide" role="dialog" aria-modal="true" aria-labelledby="elearn-modal-title">
              <div className="admin-modal__head">
                <div>
                  <p className="eyebrow">{modalKind === 'resources' ? 'Learning Resource' : 'Assignment'}</p>
                  <h2 id="elearn-modal-title">
                    {modalKind === 'resources' ? (resourceForm.id ? 'Edit resource' : 'Add resource') : (assignmentForm.id ? 'Edit assignment' : 'Add assignment')}
                  </h2>
                </div>
                <button type="button" className="admin-icon-btn" onClick={() => setModalKind(null)} aria-label="Close dialog" disabled={saving}><X size={20} aria-hidden="true" /></button>
              </div>
              {modalKind === 'resources' ? (
                <form className="admin-form" onSubmit={handleResourceSubmit} noValidate>
                  <div className="admin-modal__body">
                    {formError && <Alert tone="error">{formError}</Alert>}
                    <div className="admin-grid-2">
                      <AdminField label="Title" htmlFor="resource-title" className="admin-field--full">
                        <input id="resource-title" value={resourceForm.title} onChange={(event) => setResourceForm((c) => ({ ...c, title: event.target.value }))} required />
                      </AdminField>
                      <AdminField label="Type" htmlFor="resource-type">
                        <select id="resource-type" value={resourceForm.type} onChange={(event) => setResourceForm((c) => ({ ...c, type: event.target.value as ResourceType }))}>
                          {RESOURCE_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
                        </select>
                      </AdminField>
                      <AdminField label="Subject" htmlFor="resource-subject">
                        <input id="resource-subject" value={resourceForm.subject} onChange={(event) => setResourceForm((c) => ({ ...c, subject: event.target.value }))} required />
                      </AdminField>
                      <AdminField label="Class" htmlFor="resource-class" hint="Choose a class or type All Classes.">
                        <input id="resource-class" list="class-options" value={resourceForm.class_level} onChange={(event) => setResourceForm((c) => ({ ...c, class_level: event.target.value }))} required />
                      </AdminField>
                      <AdminField label="Link or File Path" hint="Use a full https:// link or a page path such as /academics." htmlFor="resource-url">
                        <input id="resource-url" value={resourceForm.url} onChange={(event) => setResourceForm((c) => ({ ...c, url: event.target.value }))} required />
                      </AdminField>
                      <AdminField label="Description" htmlFor="resource-description" className="admin-field--full">
                        <textarea id="resource-description" rows={4} value={resourceForm.description} onChange={(event) => setResourceForm((c) => ({ ...c, description: event.target.value }))} />
                      </AdminField>
                      <datalist id="class-options">
                        {SCHOOL_CLASSES.map((item) => <option key={item} value={item} />)}
                        <option value="All Classes" />
                      </datalist>
                    </div>
                  </div>
                  <div className="admin-modal__foot">
                    <button type="button" className="btn btn--outline-navy" onClick={() => setModalKind(null)} disabled={saving}>Cancel</button>
                    <button type="submit" className="btn btn--gold" disabled={saving}>{saving ? <Spinner /> : <BookOpen size={17} aria-hidden="true" />}{saving ? 'Saving…' : 'Save Resource'}</button>
                  </div>
                </form>
              ) : (
                <form className="admin-form" onSubmit={handleAssignmentSubmit} noValidate>
                  <div className="admin-modal__body">
                    {formError && <Alert tone="error">{formError}</Alert>}
                    <div className="admin-grid-2">
                      <AdminField label="Title" htmlFor="assignment-title" className="admin-field--full">
                        <input id="assignment-title" value={assignmentForm.title} onChange={(event) => setAssignmentForm((c) => ({ ...c, title: event.target.value }))} required />
                      </AdminField>
                      <AdminField label="Subject" htmlFor="assignment-subject">
                        <input id="assignment-subject" value={assignmentForm.subject} onChange={(event) => setAssignmentForm((c) => ({ ...c, subject: event.target.value }))} required />
                      </AdminField>
                      <AdminField label="Class" htmlFor="assignment-class">
                        <input id="assignment-class" list="class-options" value={assignmentForm.class_level} onChange={(event) => setAssignmentForm((c) => ({ ...c, class_level: event.target.value }))} required />
                      </AdminField>
                      <AdminField label="Due Date" htmlFor="assignment-due">
                        <input id="assignment-due" type="date" value={assignmentForm.due_date} onChange={(event) => setAssignmentForm((c) => ({ ...c, due_date: event.target.value }))} required />
                      </AdminField>
                      <AdminField label="Instructions" htmlFor="assignment-instructions" className="admin-field--full">
                        <textarea id="assignment-instructions" rows={5} value={assignmentForm.instructions} onChange={(event) => setAssignmentForm((c) => ({ ...c, instructions: event.target.value }))} required />
                      </AdminField>
                    </div>
                  </div>
                  <div className="admin-modal__foot">
                    <button type="button" className="btn btn--outline-navy" onClick={() => setModalKind(null)} disabled={saving}>Cancel</button>
                    <button type="submit" className="btn btn--gold" disabled={saving}>{saving ? <Spinner /> : <ClipboardList size={17} aria-hidden="true" />}{saving ? 'Saving…' : 'Save Assignment'}</button>
                  </div>
                </form>
              )}
            </div>
          </div>,
          document.body,
        )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this item?"
        message={deleteTarget ? `“${deleteTarget.title}” will be permanently removed from the e-learning page.` : ''}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
