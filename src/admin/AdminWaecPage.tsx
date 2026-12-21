import { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, Printer, Search, Trash2 } from 'lucide-react';
import { Alert } from '../components/Alert';
import { DocumentPrintModal, WaecSlipDoc } from '../components/SchoolDocuments';
import {
  deleteWaecRegistration,
  fetchWaecRegistrations,
  updateWaecRegistrationStatus,
} from '../lib/schoolApi';
import { useRealtimeTables } from '../lib/useRealtime';
import { formatDate, getErrorMessage } from '../lib/utils';
import { WAEC_STATUSES, type WaecExamType, type WaecRegistration, type WaecStatus } from '../types';
import { AdminEmpty, AdminLoading, AdminPageHeader } from './AdminUi';

const STATUS_LABELS: Record<WaecStatus, string> = {
  pending: 'Pending',
  approved: 'Approved',
  submitted_to_board: 'Submitted to Board',
  rejected: 'Rejected',
};

export function AdminWaecPage() {
  const [rows, setRows] = useState<WaecRegistration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | WaecExamType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | WaecStatus>('all');
  const [selected, setSelected] = useState<WaecRegistration | null>(null);
  const [slipDoc, setSlipDoc] = useState<WaecRegistration | null>(null);
  const [editStatus, setEditStatus] = useState<WaecStatus>('pending');
  const [editNote, setEditNote] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const data = await fetchWaecRegistrations();
      setRows(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeTables(['waec_registrations'], () => {
    void load(true);
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (typeFilter !== 'all' && r.exam_type !== typeFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.student_name.toLowerCase().includes(q) ||
        r.reference.toLowerCase().includes(q) ||
        r.admission_number.toLowerCase().includes(q) ||
        r.class_level.toLowerCase().includes(q)
      );
    });
  }, [rows, query, typeFilter, statusFilter]);

  const openDetails = (row: WaecRegistration) => {
    setSelected(row);
    setEditStatus(row.status);
    setEditNote(row.admin_note || '');
  };

  const handleSave = async () => {
    if (!selected) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await updateWaecRegistrationStatus(selected.id, editStatus, editNote);
      setRows((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setSelected(updated);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    try {
      await deleteWaecRegistration(id);
      setRows((prev) => prev.filter((r) => r.id !== id));
      if (selected?.id === id) setSelected(null);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const counts = useMemo(
    () => ({
      total: rows.length,
      ssce: rows.filter((r) => r.exam_type === 'SSCE').length,
      bece: rows.filter((r) => r.exam_type === 'BECE').length,
      pending: rows.filter((r) => r.status === 'pending').length,
    }),
    [rows],
  );

  if (loading) return <AdminLoading label="Loading WAEC & BECE registrations…" />;

  return (
    <>
      <AdminPageHeader
        title="WAEC SSCE & BECE Registrations"
        description="Review candidate details, passport photos, and subject selections for Senior WAEC (SSCE) and Junior BECE examinations."
      />
      {error && <Alert tone="error" title="Error">{error}</Alert>}

      <div className="admin-stats-grid" style={{ marginBottom: 20 }}>
        <div className="admin-stat admin-stat--navy">
          <strong className="admin-stat__value">{counts.total}</strong>
          <span className="admin-stat__label">Total Candidates</span>
        </div>
        <div className="admin-stat admin-stat--blue">
          <strong className="admin-stat__value">{counts.ssce}</strong>
          <span className="admin-stat__label">WAEC SSCE (SS 3)</span>
        </div>
        <div className="admin-stat admin-stat--green">
          <strong className="admin-stat__value">{counts.bece}</strong>
          <span className="admin-stat__label">BECE (JSS 3)</span>
        </div>
        <div className="admin-stat admin-stat--gold">
          <strong className="admin-stat__value">{counts.pending}</strong>
          <span className="admin-stat__label">Pending Review</span>
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-card__head" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div className="admin-search" style={{ minWidth: 240 }}>
            <Search size={16} aria-hidden="true" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, reference, admission no…"
            />
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as 'all' | WaecExamType)} className="admin-select">
              <option value="all">All Exams</option>
              <option value="SSCE">SSCE Only</option>
              <option value="BECE">BECE Only</option>
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | WaecStatus)} className="admin-select">
              <option value="all">All Statuses</option>
              {WAEC_STATUSES.map((st) => <option key={st} value={st}>{STATUS_LABELS[st]}</option>)}
            </select>
          </div>
        </div>

        <div className="admin-card__body" style={{ padding: 0 }}>
          {filtered.length === 0 ? (
            <AdminEmpty icon={<Search size={28} />} title="No examination registrations" text="Candidates who submit on /exam-registration will appear here automatically." />
          ) : (
            <div className="table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Candidate</th>
                    <th>Exam</th>
                    <th>Class</th>
                    <th>Subjects</th>
                    <th>Status</th>
                    <th>Submitted</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((row) => (
                    <tr key={row.id}>
                      <td><strong>{row.reference}</strong></td>
                      <td>
                        <strong>{row.student_name}</strong>
                        <div className="table-sub">{row.admission_number || row.phone}</div>
                      </td>
                      <td><span className="status-badge status-badge--info">{row.exam_type}</span></td>
                      <td>{row.class_level}</td>
                      <td>{row.subjects.length} subjects</td>
                      <td>
                        <span className={`status-badge status-badge--${row.status === 'approved' || row.status === 'submitted_to_board' ? 'published' : row.status === 'rejected' ? 'closed' : 'pending'}`}>
                          {STATUS_LABELS[row.status]}
                        </span>
                      </td>
                      <td>{formatDate(row.created_at)}</td>
                      <td>
                        <div className="table-actions">
                          <button type="button" className="icon-btn" title="Review candidate" onClick={() => openDetails(row)}>
                            <Eye size={16} />
                          </button>
                          <button type="button" className="icon-btn" title="Print registration slip" onClick={() => setSlipDoc(row)}>
                            <Printer size={16} />
                          </button>
                          <button type="button" className="icon-btn icon-btn--danger" title="Delete" onClick={() => void handleDelete(row.id)}>
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {selected && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true" aria-label="Review WAEC registration">
          <div className="admin-modal" style={{ maxWidth: 680 }}>
            <div className="admin-modal__head">
              <h3>{selected.exam_type} Candidate — {selected.student_name}</h3>
              <button type="button" className="btn btn--outline-navy btn--sm" onClick={() => setSelected(null)}>Close</button>
            </div>
            <div className="admin-modal__body">
              <div className="enquiry-detail-grid" style={{ marginBottom: 16 }}>
                <div><span>Reference</span><strong>{selected.reference}</strong></div>
                <div><span>Admission No</span><strong>{selected.admission_number || '—'}</strong></div>
                <div><span>Class / Session</span><strong>{selected.class_level} · {selected.exam_session}</strong></div>
                <div><span>Gender / DOB</span><strong>{selected.gender} · {formatDate(selected.date_of_birth)}</strong></div>
                <div><span>Parent / Guardian</span><strong>{selected.parent_name}</strong></div>
                <div><span>Parent Phone</span><strong>{selected.parent_phone}</strong></div>
              </div>
              <div style={{ marginBottom: 16 }}>
                <strong style={{ display: 'block', marginBottom: 6 }}>Registered Subjects ({selected.subjects.length})</strong>
                <div className="doc-subjects-grid">
                  {selected.subjects.map((s) => <span className="doc-subject-chip" key={s}>{s}</span>)}
                </div>
              </div>
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="waec-status-edit">Status</label>
                  <select id="waec-status-edit" value={editStatus} onChange={(e) => setEditStatus(e.target.value as WaecStatus)}>
                    {WAEC_STATUSES.map((st) => <option key={st} value={st}>{STATUS_LABELS[st]}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="waec-note-edit">Exam Office Note</label>
                  <input id="waec-note-edit" value={editNote} onChange={(e) => setEditNote(e.target.value)} placeholder="Optional note shown to candidate" />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
                <button type="button" className="btn btn--gold" disabled={saving} onClick={() => void handleSave()}>
                  {saving ? 'Saving…' : 'Update Status'}
                </button>
                <button type="button" className="btn btn--navy" onClick={() => setSlipDoc(selected)}>
                  <Printer size={16} /> Print Candidate Slip
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {slipDoc && (
        <DocumentPrintModal title={`${slipDoc.exam_type} Slip — ${slipDoc.reference}`} onClose={() => setSlipDoc(null)}>
          <WaecSlipDoc reg={slipDoc} />
        </DocumentPrintModal>
      )}
    </>
  );
}
