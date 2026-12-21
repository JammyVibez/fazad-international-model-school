import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Eye,
  ExternalLink,
  FileText,
  GraduationCap,
  Mail,
  Phone,
  Save,
  Search,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { Alert } from '../components/Alert';
import { Spinner } from '../components/Spinner';
import { useSiteData } from '../context/DataContext';
import { deleteAdmission, fetchAdmissions, updateAdmissionStatus } from '../lib/api';
import { approveAdmission, getAdmissionDocumentUrl } from '../lib/schoolApi';
import { useRealtimeTables } from '../lib/useRealtime';
import { formatDate, formatDateTime, getErrorMessage, initials, phoneToTel } from '../lib/utils';

import {
  ADMISSION_STATUSES,
  SCHOOL_CLASSES,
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

const DOC_FIELDS: Array<{ key: 'passport_path' | 'birth_cert_path' | 'prev_report_path' | 'transfer_cert_path' | 'payment_proof_path'; label: string; required?: boolean }> = [
  { key: 'passport_path', label: 'Passport Photograph', required: true },
  { key: 'birth_cert_path', label: 'Birth Certificate' },
  { key: 'prev_report_path', label: 'Previous Report Card' },
  { key: 'transfer_cert_path', label: 'Transfer Certificate' },
  { key: 'payment_proof_path', label: 'Payment Evidence' },
];

function countUploadedDocs(row: Admission): number {
  return DOC_FIELDS.filter((doc) => Boolean(row[doc.key])).length;
}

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
  const [approveClass, setApproveClass] = useState('');
  const [approving, setApproving] = useState(false);
  const [approvedInfo, setApprovedInfo] = useState<{ admissionNumber: string; studentName: string; classLevel: string } | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Admission | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [passportUrls, setPassportUrls] = useState<Record<string, string>>({});
  const [modalDocUrls, setModalDocUrls] = useState<Record<string, string>>({});
  const [modalDocsLoading, setModalDocsLoading] = useState(false);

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

  useRealtimeTables(['admissions', 'students'], () => {
    void load(true);
  });

  const classOptions = useMemo(() => {
    const merged = new Set<string>([...SCHOOL_CLASSES, ...content.admissions.classes]);
    if (selected?.class_applying) merged.add(selected.class_applying);
    return [...merged];
  }, [content.admissions.classes, selected?.class_applying]);

  useEffect(() => {
    let active = true;
    const missing = rows.filter((row) => row.passport_path && !passportUrls[row.passport_path]);
    if (missing.length === 0) return;
    void Promise.all(
      missing.map(async (row) => {
        const path = row.passport_path!;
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
      if (event.key === 'Escape' && !updatingStatus && !approving) setSelected(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.classList.remove('no-scroll');
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selected, updatingStatus, approving]);

  useEffect(() => {
    if (!selected) {
      setModalDocUrls({});
      setModalDocsLoading(false);
      return;
    }
    let active = true;
    const docsToLoad = DOC_FIELDS.map((doc) => ({ key: doc.key, path: selected[doc.key] || '' })).filter((d) =>
      Boolean(d.path),
    );
    if (docsToLoad.length === 0) {
      setModalDocUrls({});
      setModalDocsLoading(false);
      return;
    }
    setModalDocsLoading(true);
    void Promise.all(
      docsToLoad.map(async ({ key, path }) => {
        const url = await getAdmissionDocumentUrl(path, 3600);
        return url ? ([key, url] as const) : null;
      }),
    ).then((entries) => {
      if (!active) return;
      const next: Record<string, string> = {};
      for (const entry of entries) {
        if (entry) next[entry[0]] = entry[1];
      }
      setModalDocUrls(next);
      setModalDocsLoading(false);
    });
    return () => {
      active = false;
    };
  }, [selected]);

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
    setApproveClass(row.class_applying);
    setApprovedInfo(
      row.admission_number
        ? {
            admissionNumber: row.admission_number,
            studentName: row.student_name,
            classLevel: row.class_applying,
          }
        : null,
    );
  };

  const handleApproveAndEnroll = async () => {
    if (!selected) return;
    setApproving(true);
    setError(null);
    try {
      const result = await approveAdmission(selected.id, approveClass || selected.class_applying);
      const assignedClass = result.student?.class_level || approveClass || selected.class_applying;
      const updated: Admission = {
        ...selected,
        status: 'enrolled',
        admission_number: result.admission_number,
        approved_at: new Date().toISOString(),
      };
      setRows((current) => current.map((row) => (row.id === selected.id ? updated : row)));
      setSelected(updated);
      setStatusDraft('enrolled');
      setApprovedInfo({
        admissionNumber: result.admission_number,
        studentName: selected.student_name,
        classLevel: assignedClass,
      });
      setSuccess(
        result.already_approved
          ? `${selected.student_name} is already enrolled with admission number ${result.admission_number}.`
          : `${selected.student_name} approved and enrolled! Admission No: ${result.admission_number}.`,
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setApproving(false);
    }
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
                  <th>Documents</th>
                  <th>Received</th>
                  <th>Status</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => {
                  const thumb = row.passport_path ? passportUrls[row.passport_path] : undefined;
                  const docsCount = countUploadedDocs(row);
                  return (
                    <tr key={row.id}>
                      <td>
                        <div className="admin-person-cell">
                          {thumb ? (
                            <img src={thumb} alt={row.student_name} className="passport-avatar" />
                          ) : (
                            <span className="admin-avatar" aria-hidden="true">
                              {initials(row.student_name)}
                            </span>
                          )}
                          <div>
                            <strong>{row.student_name}</strong>
                            <span>
                              {row.gender} · DOB {formatDate(row.date_of_birth)}
                              {row.admission_number ? ` · ${row.admission_number}` : ''}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>{row.class_applying}</td>
                      <td>
                        <strong>{row.parent_name}</strong>
                        <span>
                          <a href={`tel:${phoneToTel(row.phone)}`}>{row.phone}</a>
                        </span>
                      </td>
                      <td>
                        <strong>{docsCount} / 5 files</strong>
                        <span>{row.passport_path ? 'Passport uploaded' : 'No passport'}</span>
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
                  );
                })}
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
                <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 18, flexWrap: 'wrap' }}>
                  {modalDocUrls.passport_path ? (
                    <img
                      src={modalDocUrls.passport_path}
                      alt={`${selected.student_name} passport`}
                      className="passport-preview-lg"
                    />
                  ) : (
                    <div
                      className="passport-preview-lg"
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: 'var(--navy-700)', fontSize: '1.4rem' }}
                      aria-hidden="true"
                    >
                      {initials(selected.student_name)}
                    </div>
                  )}
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <div className="enquiry-detail-grid" style={{ marginBottom: 0 }}>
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

                <div className="enquiry-notes" style={{ marginTop: 16 }}>
                  <span>Uploaded Documents ({countUploadedDocs(selected)} / 5)</span>
                  {modalDocsLoading ? (
                    <p style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                      <Spinner /> Preparing secure document links…
                    </p>
                  ) : (
                    <div className="doc-preview-list">
                      {DOC_FIELDS.map((doc) => {
                        const path = selected[doc.key];
                        const url = modalDocUrls[doc.key];
                        return (
                          <div key={doc.key} className="doc-preview-item">
                            <div className="doc-preview-item__info">
                              <FileText size={17} aria-hidden="true" style={{ color: path ? 'var(--sky-500)' : 'var(--muted)' }} />
                              <div>
                                <strong>{doc.label}</strong>
                                <span>{path ? 'Uploaded securely' : doc.required ? 'Not provided' : 'Optional — not uploaded'}</span>
                              </div>
                            </div>
                            {path && url ? (
                              <a
                                href={url}
                                target="_blank"
                                rel="noreferrer"
                                className="btn btn--outline-navy btn--sm"
                              >
                                <ExternalLink size={13} aria-hidden="true" />
                                View
                              </a>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="enquiry-notes">
                  <span>Additional Information</span>
                  <p>{selected.additional_info || 'No additional information was provided.'}</p>
                </div>

                <div className="approval-box">
                  {selected.admission_number || approvedInfo ? (
                    <>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <CheckCircle2 size={22} style={{ color: 'var(--success)', flex: '0 0 auto' }} aria-hidden="true" />
                        <div>
                          <h3>Student Approved &amp; Enrolled</h3>
                          <p>
                            Admission Number: <strong>{selected.admission_number || approvedInfo?.admissionNumber}</strong>
                            {' · '}Added automatically to the Students directory.
                          </p>
                        </div>
                      </div>
                      <div className="admin-row-actions">
                        <Link to="/admin/students" className="btn btn--navy btn--sm" onClick={() => setSelected(null)}>
                          <GraduationCap size={15} aria-hidden="true" />
                          Open Students List
                        </Link>
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <h3>Approve &amp; Enroll Student</h3>
                        <p>
                          Approving automatically assigns the next sequential <strong>FIMS/CLASS/YEAR/0001</strong> admission
                          number and adds this student to the Students page.
                        </p>
                      </div>
                      <div className="approval-box__row">
                        <AdminField label="Assigned Class Level" htmlFor="approve-class-select">
                          <select
                            id="approve-class-select"
                            value={approveClass}
                            onChange={(event) => setApproveClass(event.target.value)}
                            disabled={approving}
                          >
                            {classOptions.map((cls) => (
                              <option key={cls} value={cls}>
                                {cls}
                              </option>
                            ))}
                          </select>
                        </AdminField>
                        <button
                          type="button"
                          className="btn btn--gold"
                          onClick={() => void handleApproveAndEnroll()}
                          disabled={approving}
                        >
                          {approving ? <Spinner /> : <UserCheck size={16} aria-hidden="true" />}
                          {approving ? 'Approving…' : 'Approve & Enroll'}
                        </button>
                      </div>
                    </>
                  )}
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
                    className="btn btn--outline-navy"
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
