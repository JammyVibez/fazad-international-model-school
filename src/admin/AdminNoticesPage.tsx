import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { BellRing, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { Alert } from '../components/Alert';
import { Spinner } from '../components/Spinner';
import { deleteNotice, fetchNotices, saveNotice, type NoticeInput } from '../lib/schoolApi';
import { formatDate, getErrorMessage, todayISO } from '../lib/utils';import { useRealtimeTables } from '../lib/useRealtime';

import {
  NOTICE_AUDIENCES,
  NOTICE_PRIORITIES,
  type Notice,
  type NoticeAudience,
  type NoticePriority,
} from '../types';
import { AdminEmpty, AdminField, AdminLoading, AdminPageHeader, ConfirmDialog } from './AdminUi';

interface NoticeForm {
  id?: string;
  title: string;
  content: string;
  target_audience: NoticeAudience;
  target_class: string;
  priority: NoticePriority;
  is_published: boolean;
  published_at: string;
  expires_at: string;
}

const EMPTY: NoticeForm = {
  title: '',
  content: '',
  target_audience: 'all',
  target_class: '',
  priority: 'medium',
  is_published: true,
  published_at: todayISO(),
  expires_at: '',
};

export function AdminNoticesPage() {
  const [rows, setRows] = useState<Notice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<NoticeForm>(EMPTY);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Notice | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
    setError(null);
    try {
      setRows(await fetchNotices(true));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeTables(['notices'], () => {
    void load(true);
  });

  useEffect(() => {
    if (!modalOpen) return;
    document.body.classList.add('no-scroll');
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) setModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.classList.remove('no-scroll');
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [modalOpen, saving]);

  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => setSuccess(null), 5000);
    return () => window.clearTimeout(timer);
  }, [success]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return rows.filter((row) => {
      const matchesStatus =
        statusFilter === 'all' || (statusFilter === 'published' ? row.is_published : !row.is_published);
      const matchesSearch = !query || `${row.title} ${row.content}`.toLowerCase().includes(query);
      return matchesStatus && matchesSearch;
    });
  }, [rows, search, statusFilter]);

  const openAdd = () => {
    setForm({ ...EMPTY, published_at: todayISO() });
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (row: Notice) => {
    setForm({
      id: row.id,
      title: row.title,
      content: row.content,
      target_audience: row.target_audience,
      target_class: row.target_class,
      priority: row.priority,
      is_published: row.is_published,
      published_at: row.published_at,
      expires_at: row.expires_at ?? '',
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (form.title.trim().length < 3) {
      setFormError('Enter a notice title of at least 3 characters.');
      return;
    }
    if (form.content.trim().length < 10) {
      setFormError('Write the notice content (at least 10 characters).');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const input: NoticeInput = {
        id: form.id,
        title: form.title.trim(),
        content: form.content.trim(),
        target_audience: form.target_audience,
        target_class: form.target_class.trim(),
        priority: form.priority,
        is_published: form.is_published,
        published_at: form.published_at || todayISO(),
        expires_at: form.expires_at || null,
      };
      await saveNotice(input);
      await load();
      setModalOpen(false);
      setSuccess(form.id ? 'Notice updated.' : 'Notice published.');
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
      await deleteNotice(deleteTarget.id);
      await load();
      setDeleteTarget(null);
      setSuccess('Notice deleted.');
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
        title="Noticeboard"
        description="Publish time-limited notices for students, parents and the whole school. Expired notices are hidden from the public page."
        actions={
          <button type="button" className="btn btn--navy" onClick={openAdd}>
            <Plus size={17} aria-hidden="true" /> New Notice
          </button>
        }
      />

      {error && <Alert tone="error" title="Something went wrong">{error}</Alert>}
      {success && <Alert tone="success" onDismiss={() => setSuccess(null)}>{success}</Alert>}

      <div className="admin-toolbar">
        <div className="admin-search">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            placeholder="Search notices…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search notices"
          />
        </div>
        <div className="admin-toolbar__filters">
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as 'all' | 'published' | 'draft')}
            aria-label="Filter by status"
          >
            <option value="all">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Drafts</option>
          </select>
          <span className="admin-toolbar__count">{filtered.length} of {rows.length} notices</span>
        </div>
      </div>

      {loading ? (
        <AdminLoading label="Loading notices…" />
      ) : filtered.length === 0 ? (
        <div className="admin-card">
          <AdminEmpty
            icon={<BellRing size={28} />}
            title={rows.length === 0 ? 'No notices yet' : 'No notices match your filters'}
            text={rows.length === 0 ? 'Publish your first notice for students and parents.' : 'Try a different search or status.'}
            action={rows.length === 0 ? (
              <button type="button" className="btn btn--navy btn--sm" onClick={openAdd}>
                <Plus size={15} aria-hidden="true" /> New Notice
              </button>
            ) : undefined}
          />
        </div>
      ) : (
        <div className="admin-card">
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Notice</th>
                  <th>Audience</th>
                  <th>Priority</th>
                  <th>Expires</th>
                  <th>Status</th>
                  <th><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <strong>{row.title}</strong>
                      <span>{formatDate(row.published_at)}</span>
                    </td>
                    <td>{row.target_audience === 'all' ? 'Whole School' : row.target_audience}</td>
                    <td><span className={`priority-badge priority-badge--${row.priority}`}>{row.priority}</span></td>
                    <td>{row.expires_at ? formatDate(row.expires_at) : 'No expiry'}</td>
                    <td>
                      <span className={`status-badge ${row.is_published ? 'status-badge--enrolled' : 'status-badge--closed'}`}>
                        {row.is_published ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td>
                      <div className="admin-row-actions">
                        <button type="button" className="admin-icon-btn" onClick={() => openEdit(row)} title="Edit" aria-label={`Edit ${row.title}`}>
                          <Pencil size={16} aria-hidden="true" />
                        </button>
                        <button type="button" className="admin-icon-btn admin-icon-btn--danger" onClick={() => setDeleteTarget(row)} title="Delete" aria-label={`Delete ${row.title}`}>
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

      {modalOpen &&
        createPortal(
          <div
            className="modal-backdrop"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !saving) setModalOpen(false);
            }}
          >
            <div className="admin-modal admin-modal--wide" role="dialog" aria-modal="true" aria-labelledby="notice-modal-title">
              <div className="admin-modal__head">
                <div>
                  <p className="eyebrow">{form.id ? 'Edit Notice' : 'New Notice'}</p>
                  <h2 id="notice-modal-title">{form.id ? 'Edit notice' : 'Publish a notice'}</h2>
                </div>
                <button type="button" className="admin-icon-btn" onClick={() => setModalOpen(false)} aria-label="Close dialog" disabled={saving}>
                  <X size={20} aria-hidden="true" />
                </button>
              </div>
              <form className="admin-form" onSubmit={handleSubmit} noValidate>
                <div className="admin-modal__body">
                  {formError && <Alert tone="error">{formError}</Alert>}
                  <div className="admin-grid-2">
                    <AdminField label="Notice Title" htmlFor="notice-title" className="admin-field--full">
                      <input id="notice-title" value={form.title} onChange={(event) => setForm((c) => ({ ...c, title: event.target.value }))} required />
                    </AdminField>
                    <AdminField label="Audience" htmlFor="notice-audience">
                      <select
                        id="notice-audience"
                        value={form.target_audience}
                        onChange={(event) => setForm((c) => ({ ...c, target_audience: event.target.value as NoticeAudience }))}
                      >
                        {NOTICE_AUDIENCES.map((audience) => (
                          <option key={audience} value={audience}>{audience === 'all' ? 'Whole School' : audience}</option>
                        ))}
                      </select>
                    </AdminField>
                    <AdminField label="Priority" htmlFor="notice-priority">
                      <select
                        id="notice-priority"
                        value={form.priority}
                        onChange={(event) => setForm((c) => ({ ...c, priority: event.target.value as NoticePriority }))}
                      >
                        {NOTICE_PRIORITIES.map((priority) => <option key={priority} value={priority}>{priority}</option>)}
                      </select>
                    </AdminField>
                    <AdminField label="Target Class" hint="Optional, for example JSS 2A or Primary 5." htmlFor="notice-class">
                      <input id="notice-class" value={form.target_class} onChange={(event) => setForm((c) => ({ ...c, target_class: event.target.value }))} />
                    </AdminField>
                    <AdminField label="Publish Date" htmlFor="notice-date">
                      <input id="notice-date" type="date" value={form.published_at} onChange={(event) => setForm((c) => ({ ...c, published_at: event.target.value }))} />
                    </AdminField>
                    <AdminField label="Expiry Date" hint="Optional. Leave blank for no expiry." htmlFor="notice-expires">
                      <input id="notice-expires" type="date" value={form.expires_at} onChange={(event) => setForm((c) => ({ ...c, expires_at: event.target.value }))} />
                    </AdminField>
                    <AdminField label="Notice Content" htmlFor="notice-content" className="admin-field--full">
                      <textarea id="notice-content" rows={7} value={form.content} onChange={(event) => setForm((c) => ({ ...c, content: event.target.value }))} required />
                    </AdminField>
                    <div className="admin-field--full admin-checkbox-group">
                      <label className="admin-checkbox">
                        <input type="checkbox" checked={form.is_published} onChange={(event) => setForm((c) => ({ ...c, is_published: event.target.checked }))} />
                        <span>
                          <strong>Published on the Noticeboard</strong>
                          <small>Unpublish to hide this notice from visitors.</small>
                        </span>
                      </label>
                    </div>
                  </div>
                </div>
                <div className="admin-modal__foot">
                  <button type="button" className="btn btn--outline-navy" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</button>
                  <button type="submit" className="btn btn--gold" disabled={saving}>
                    {saving ? <Spinner /> : <BellRing size={17} aria-hidden="true" />}
                    {saving ? 'Saving…' : form.is_published ? 'Save Notice' : 'Save Draft'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this notice?"
        message={deleteTarget ? `“${deleteTarget.title}” will be permanently removed.` : ''}
        confirmLabel="Delete Notice"
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
