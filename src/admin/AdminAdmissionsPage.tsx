import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  Eye,
  ExternalLink,
  GraduationCap,
  Mail,
  Phone,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { Alert } from '../components/Alert';
import { Spinner } from '../components/Spinner';
import { useSiteData } from '../context/DataContext';
import { deleteAdmission, fetchAdmissions, updateAdmissionStatus } from '../lib/api';
import { formatDate, formatDateTime, getErrorMessage, phoneToTel } from '../lib/utils';import { useRealtimeTables } from '../lib/useRealtime';

import {
  ADMISSION_STATUSES,
  type Admission,
  type AdmissionStatus,
} from '../types';
import {
  AdminEmpty,
  AdminField,
  AdminLoading,
  AdminPageHeader,
  ConfirmDialog,
} from './AdminUi';

export function AdminAdmissionsPage() {
  const { content, updateContent } = useSiteData();
  const [rows, setRows] = useState<Admission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AdmissionStatus>('all');
  const [selected, setSelected] = useState<Admission | null>(null);
  const [statusDraft, setStatusDraft] = useState<AdmissionStatus>('new');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Admission | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [infoDraft, setInfoDraft] = useState({
    statusText: content.admissions.statusText,
    intro: content.admissions.intro,
    formNote: content.admissions.formNote,
  });
  const [infoSaving, setInfoSaving] = useState(false);
  const [infoError, setInfoError] = useState<string | null>(null);
  const infoEditedRef = useRef(false);

  const load = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
    setError(null);
    try {
      setRows(await fetchAdmissions());
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeTables(['admissions'], () => {
    void load(true);
  });

  useEffect(() => {
    if (!infoEditedRef.current) {
      setInfoDraft({
        statusText: content.admissions.statusText,
        intro: content.admissions.intro,
        formNote: content.admissions.formNote,
      });
    }
  }, [content.admissions.statusText, content.admissions.intro, content.admissions.formNote]);

  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => setSuccess(null), 5000);
    return () => window.clearTimeout(timer);
  }, [success]);

  useEffect(() => {
    if (!selected) return;
    document.body.classList.add('no-scroll');
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !updatingStatus) setSelected(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.classList.remove('no-scroll');
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selected, updatingStatus]);

  const counts = useMemo(
    () => ({
      all: rows.length,
      new: rows.filter((row) => row.status === 'new').length,
      contacted: rows.filter((row) => row.status === 'contacted').length,
      enrolled: rows.filter((row) => row.status === 'enrolled').length,
      closed: rows.filter((row) => row.status === 'closed').length,
    }),
    [rows],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return rows.filter((row) => {
      const matchesStatus = statusFilter === 'all' || row.status === statusFilter;
      const matchesSearch =
        !query ||
        [row.student_name, row.parent_name, row.phone, row.email, row.class_applying, row.id]
          .join(' ')
          .toLowerCase()
          .includes(query);
      return matchesStatus && matchesSearch;
    });
  }, [rows, search, statusFilter]);

  const openDetails = (row: Admission) => {
    setSelected(row);
    setStatusDraft(row.status);
  };

  const handleStatusUpdate = async () => {
    if (!selected) return;
    setUpdatingStatus(true);
    setError(null);
    try {
      await updateAdmissionStatus(selected.id, statusDraft);
      const updated = { ...selected, status: statusDraft };
      setRows((current) => current.map((row) => (row.id === selected.id ? updated : row)));
      setSelected(updated);
      setSuccess(`Status updated to “${statusDraft}” for ${selected.student_name}.`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteAdmission(deleteTarget.id);
      setRows((current) => current.filter((row) => row.id !== deleteTarget.id));
      if (selected?.id === deleteTarget.id) setSelected(null);
      setDeleteTarget(null);
      setSuccess('Admission enquiry deleted.');
    } catch (err) {
      setError(getErrorMessage(err));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const infoDirty =
    infoDraft.statusText !== content.admissions.statusText ||
    infoDraft.intro !== content.admissions.intro ||
    infoDraft.formNote !== content.admissions.formNote;

  const handleInfoSave = async () => {
    setInfoSaving(true);
    setInfoError(null);
    try {
      await updateContent({
        ...content,
        admissions: { ...content.admissions, ...infoDraft },
      });
      infoEditedRef.current = false;
      setSuccess('Admission information updated on the website.');
    } catch (err) {
      setInfoError(getErrorMessage(err));
    } finally {
      setInfoSaving(false);
    }
  };

  return (
    <>
      <AdminPageHeader
        title="Admissions"
        description="Review admission enquiries and update the key messages shown on the Admissions page."
        actions={
          <Link to="/admin/content?tab=admissions" className="btn btn--outline-navy btn--sm">
            Edit Full Admission Info
            <ExternalLink size={15} aria-hidden="true" />
          </Link>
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

      <section className="admin-card">
        <div className="admin-card__head">
          <div>
            <h2>Admissions Page Messages</h2>
            <p>Quick edits for the status banner, introduction and form note. Requirements, process, classes and FAQs are in Website Content.</p>
          </div>
        </div>
        <div className="admin-card__body">
          {infoError && <Alert tone="error">{infoError}</Alert>}
          <div className="admin-grid-2">
            <AdminField label="Admissions Status Message" htmlFor="admissions-quick-status" className="admin-field--full">
              <input
                id="admissions-quick-status"
                value={infoDraft.statusText}
                onChange={(event) => {
                  infoEditedRef.current = true;
                  setInfoDraft((current) => ({ ...current, statusText: event.target.value }));
                }}
              />
            </AdminField>
            <AdminField label="Introduction" htmlFor="admissions-quick-intro" className="admin-field--full">
              <textarea
                id="admissions-quick-intro"
                rows={3}
                value={infoDraft.intro}
                onChange={(event) => {
                  infoEditedRef.current = true;
                  setInfoDraft((current) => ({ ...current, intro: event.target.value }));
                }}
              />
            </AdminField>
            <AdminField label="Form Note" htmlFor="admissions-quick-note" className="admin-field--full">
              <textarea
                id="admissions-quick-note"
                rows={2}
                value={infoDraft.formNote}
                onChange={(event) => {
                  infoEditedRef.current = true;
                  setInfoDraft((current) => ({ ...current, formNote: event.target.value }));
                }}
              />
            </AdminField>
          </div>
          <div className="admin-inline-actions">
            <button
              type="button"
              className="btn btn--gold btn--sm"
              onClick={() => void handleInfoSave()}
              disabled={!infoDirty || infoSaving}
            >
              {infoSaving ? <Spinner /> : <Save size={15} aria-hidden="true" />}
              {infoSaving ? 'Saving…' : 'Save Admission Info'}
            </button>
            {infoDirty && <span className="admin-status admin-status--dirty">Unsaved changes</span>}
          </div>
        </div>
      </section>

      <div className="admin-status-tabs" role="group" aria-label="Filter enquiries by status">
        {(['all', ...ADMISSION_STATUSES] as Array<'all' | AdmissionStatus>).map((status) => (
          <button
            key={status}
            type="button"
            className={`admin-status-tab ${statusFilter === status ? 'is-active' : ''}`}
            aria-pressed={statusFilter === status}
            onClick={() => setStatusFilter(status)}
          >
            {status === 'all' ? 'All Enquiries' : status.charAt(0).toUpperCase() + status.slice(1)}
            <span>{counts[status]}</span>
          </button>
        ))}
      </div>

      <div className="admin-toolbar">
        <div className="admin-search">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            placeholder="Search by student, parent, phone, email or reference…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search admission enquiries"
          />
        </div>
        <div className="admin-toolbar__filters">
          <span className="admin-toolbar__count">
            {filtered.length} of {rows.length} enquiries
          </span>
        </div>
      </div>

      {loading ? (
        <AdminLoading label="Loading admission enquiries…" />
      ) : rows.length === 0 ? (
        <div className="admin-card">
          <AdminEmpty
            icon={<GraduationCap size={28} />}
            title="No admission enquiries yet"
            text="Enquiries submitted through the online form on the Admissions page will appear here."
            action={
              <Link to="/admissions#enquiry" className="btn btn--outline-navy btn--sm">
                Open enquiry form
              </Link>
            }
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="admin-card">
          <AdminEmpty
            icon={<Search size={28} />}
            title="No enquiries match your filters"
            text="Try a different search term or status filter."
          />
        </div>
      ) : (
        <div className="admin-card">
          <div className="admin-table-wrap">
            <table className="admin-table admin-table--admissions">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Class</th>
                  <th>Parent / Guardian</th>
                  <th>Contact</th>
                  <th>Received</th>
                  <th>Status</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <strong>{row.student_name}</strong>
                      <span>
                        {row.gender} · DOB {formatDate(row.date_of_birth)}
                      </span>
                    </td>
                    <td>{row.class_applying}</td>
                    <td>
                      <strong>{row.parent_name}</strong>
                      <span>Ref: {row.id}</span>
                    </td>
                    <td>
                      <a href={`tel:${phoneToTel(row.phone)}`}>{row.phone}</a>
                      <span>
                        <a href={`mailto:${row.email}`}>{row.email}</a>
                      </span>
                    </td>
                    <td>{formatDate(row.created_at)}</td>
                    <td>
                      <span className={`status-badge status-badge--${row.status}`}>{row.status}</span>
                    </td>
                    <td>
                      <div className="admin-row-actions">
                        <button
                          type="button"
                          className="admin-icon-btn"
                          onClick={() => openDetails(row)}
                          aria-label={`View enquiry from ${row.student_name}`}
                          title="View details"
                        >
                          <Eye size={16} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="admin-icon-btn admin-icon-btn--danger"
                          onClick={() => setDeleteTarget(row)}
                          aria-label={`Delete enquiry from ${row.student_name}`}
                          title="Delete"
                        >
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

      {selected &&
        createPortal(
          <div
            className="modal-backdrop"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !updatingStatus) setSelected(null);
            }}
          >
            <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="enquiry-modal-title">
              <div className="admin-modal__head">
                <div>
                  <p className="eyebrow">Admission Enquiry · {selected.id}</p>
                  <h2 id="enquiry-modal-title">{selected.student_name}</h2>
                </div>
                <button
                  type="button"
                  className="admin-icon-btn"
                  onClick={() => setSelected(null)}
                  aria-label="Close enquiry details"
                  disabled={updatingStatus}
                >
                  <X size={20} aria-hidden="true" />
                </button>
              </div>
              <div className="admin-modal__body">
                <div className="enquiry-detail-grid">
                  <div>
                    <span>Class Applying For</span>
                    <strong>{selected.class_applying}</strong>
                  </div>
                  <div>
                    <span>Date of Birth</span>
                    <strong>{formatDate(selected.date_of_birth)}</strong>
                  </div>
                  <div>
                    <span>Gender</span>
                    <strong>{selected.gender}</strong>
                  </div>
                  <div>
                    <span>Submitted</span>
                    <strong>{formatDateTime(selected.created_at)}</strong>
                  </div>
                  <div>
                    <span>Parent / Guardian</span>
                    <strong>{selected.parent_name}</strong>
                  </div>
                  <div>
                    <span>Current Status</span>
                    <span className={`status-badge status-badge--${selected.status}`}>{selected.status}</span>
                  </div>
                </div>

                <div className="enquiry-contact-row">
                  <a href={`tel:${phoneToTel(selected.phone)}`} className="btn btn--outline-navy btn--sm">
                    <Phone size={15} aria-hidden="true" />
                    {selected.phone}
                  </a>
                  <a href={`mailto:${selected.email}`} className="btn btn--outline-navy btn--sm">
                    <Mail size={15} aria-hidden="true" />
                    {selected.email}
                  </a>
                </div>

                <div className="enquiry-notes">
                  <span>Additional Information</span>
                  <p>{selected.additional_info || 'No additional information was provided.'}</p>
                </div>

                <div className="enquiry-status-update">
                  <AdminField label="Update Enquiry Status" htmlFor="enquiry-status-select">
                    <select
                      id="enquiry-status-select"
                      value={statusDraft}
                      onChange={(event) => setStatusDraft(event.target.value as AdmissionStatus)}
                    >
                      {ADMISSION_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status.charAt(0).toUpperCase() + status.slice(1)}
                        </option>
                      ))}
                    </select>
                  </AdminField>
                  <button
                    type="button"
                    className="btn btn--gold"
                    onClick={() => void handleStatusUpdate()}
                    disabled={updatingStatus || statusDraft === selected.status}
                  >
                    {updatingStatus ? <Spinner /> : <Save size={16} aria-hidden="true" />}
                    {updatingStatus ? 'Updating…' : 'Update Status'}
                  </button>
                </div>
              </div>
              <div className="admin-modal__foot">
                <button type="button" className="btn btn--outline-navy" onClick={() => setSelected(null)}>
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this admission enquiry?"
        message={
          deleteTarget
            ? `The enquiry from ${deleteTarget.parent_name} for ${deleteTarget.student_name} will be permanently deleted.`
            : ''
        }
        confirmLabel="Delete Enquiry"
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
