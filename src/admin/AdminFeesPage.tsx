import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  Building2,
  CheckCircle2,
  ExternalLink,
  Eye,
  Plus,
  Receipt,
  Save,
  Search,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { Alert } from '../components/Alert';
import { Spinner } from '../components/Spinner';
import {
  deleteFeeItem,
  deleteFeePayment,
  fetchFeeItems,
  fetchFeePayments,
  fetchFeeSettings,
  getFeeReceiptUrl,
  saveFeeItem,
  saveFeeSettings,
  updateFeePaymentStatus,
} from '../lib/schoolApi';
import { useRealtimeTables } from '../lib/useRealtime';
import { formatDate, formatDateTime, getErrorMessage, phoneToTel } from '../lib/utils';
import {
  FEE_PAYMENT_STATUSES,
  FEE_TYPES,
  FEE_TYPE_LABELS,
  SCHOOL_CLASSES,
  type FeeItem,
  type FeePayment,
  type FeePaymentStatus,
  type FeeSettings,
  type FeeType,
} from '../types';
import {
  AdminEmpty,
  AdminField,
  AdminLoading,
  AdminPageHeader,
  ConfirmDialog,
} from './AdminUi';

type AdminTab = 'payments' | 'schedule' | 'bank';

function formatNaira(amount: number): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

interface FeeItemForm {
  id?: string;
  fee_type: FeeType;
  title: string;
  description: string;
  amount: string;
  class_level: string;
  is_active: boolean;
  sort_order: number;
}

const EMPTY_ITEM_FORM: FeeItemForm = {
  fee_type: 'school_fee',
  title: '',
  description: '',
  amount: '0',
  class_level: '',
  is_active: true,
  sort_order: 10,
};

export function AdminFeesPage() {
  const [tab, setTab] = useState<AdminTab>('payments');
  const [payments, setPayments] = useState<FeePayment[]>([]);
  const [items, setItems] = useState<FeeItem[]>([]);
  const [settings, setSettings] = useState<FeeSettings>({
    id: 'main',
    bank_name: '',
    account_name: '',
    account_number: '',
    payment_instructions: '',
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | FeePaymentStatus>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | FeeType>('all');
  const [thumbUrls, setThumbUrls] = useState<Record<string, string>>({});

  // Payment review modal
  const [selected, setSelected] = useState<FeePayment | null>(null);
  const [selectedReceiptUrl, setSelectedReceiptUrl] = useState<string | null>(null);
  const [selectedReceiptLoading, setSelectedReceiptLoading] = useState(false);
  const [adminNoteDraft, setAdminNoteDraft] = useState('');
  const [updatingPayment, setUpdatingPayment] = useState(false);
  const [deletePayTarget, setDeletePayTarget] = useState<FeePayment | null>(null);
  const [deletingPay, setDeletingPay] = useState(false);

  // Fee schedule modal
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [itemForm, setItemForm] = useState<FeeItemForm>(EMPTY_ITEM_FORM);
  const [savingItem, setSavingItem] = useState(false);
  const [itemError, setItemError] = useState<string | null>(null);
  const [deleteItemTarget, setDeleteItemTarget] = useState<FeeItem | null>(null);
  const [deletingItem, setDeletingItem] = useState(false);

  // Bank settings
  const [savingBank, setSavingBank] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const [payRows, feeRows, cfg] = await Promise.all([
        fetchFeePayments(),
        fetchFeeItems(true),
        fetchFeeSettings(),
      ]);
      setPayments(payRows);
      setItems(feeRows);
      setSettings(cfg);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(false);
  }, [load]);

  useRealtimeTables(['fee_payments', 'fee_items', 'fee_settings'], () => {
    void load(true);
  });

  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => setSuccess(null), 5000);
    return () => window.clearTimeout(timer);
  }, [success]);

  useEffect(() => {
    let active = true;
    const missing = payments.filter((p) => p.receipt_path && !thumbUrls[p.receipt_path]);
    if (missing.length === 0) return;
    void Promise.all(
      missing.map(async (p) => {
        const url = await getFeeReceiptUrl(p.receipt_path, 3600);
        return url ? ([p.receipt_path, url] as const) : null;
      }),
    ).then((entries) => {
      if (!active) return;
      const updates: Record<string, string> = {};
      for (const entry of entries) if (entry) updates[entry[0]] = entry[1];
      if (Object.keys(updates).length > 0) {
        setThumbUrls((current) => ({ ...current, ...updates }));
      }
    });
    return () => {
      active = false;
    };
  }, [payments, thumbUrls]);

  useEffect(() => {
    if (!selected) {
      setSelectedReceiptUrl(null);
      setSelectedReceiptLoading(false);
      return;
    }
    let active = true;
    setSelectedReceiptLoading(true);
    void getFeeReceiptUrl(selected.receipt_path, 3600).then((url) => {
      if (!active) return;
      setSelectedReceiptUrl(url);
      setSelectedReceiptLoading(false);
    });
    return () => {
      active = false;
    };
  }, [selected]);

  const stats = useMemo(() => {
    const verified = payments.filter((p) => p.status === 'verified');
    return {
      totalVerified: verified.reduce((sum, p) => sum + p.amount_paid, 0),
      pendingCount: payments.filter((p) => p.status === 'pending').length,
      schoolTotal: verified.filter((p) => p.fee_type === 'school_fee').reduce((sum, p) => sum + p.amount_paid, 0),
      digitalTotal: verified
        .filter((p) => p.fee_type === 'report_card_fee' || p.fee_type === 'software_fee')
        .reduce((sum, p) => sum + p.amount_paid, 0),
      sportswearTotal: verified
        .filter((p) => p.fee_type === 'sportswear_fee')
        .reduce((sum, p) => sum + p.amount_paid, 0),
    };
  }, [payments]);

  const statusCounts = useMemo(
    () => ({
      all: payments.length,
      pending: payments.filter((p) => p.status === 'pending').length,
      verified: payments.filter((p) => p.status === 'verified').length,
      rejected: payments.filter((p) => p.status === 'rejected').length,
    }),
    [payments],
  );

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      const matchStatus = statusFilter === 'all' || p.status === statusFilter;
      const matchType = typeFilter === 'all' || p.fee_type === typeFilter;
      const matchQuery =
        !q ||
        [p.reference, p.student_name, p.admission_number, p.payer_name, p.phone, p.class_level, p.fee_title]
          .join(' ')
          .toLowerCase()
          .includes(q);
      return matchStatus && matchType && matchQuery;
    });
  }, [payments, statusFilter, typeFilter, search]);

  const openReview = (row: FeePayment) => {
    setSelected(row);
    setAdminNoteDraft(row.admin_note || '');
  };

  const handleUpdatePayment = async (status: FeePaymentStatus) => {
    if (!selected) return;
    setUpdatingPayment(true);
    setError(null);
    try {
      const updated = await updateFeePaymentStatus(selected.id, status, adminNoteDraft);
      setPayments((current) => current.map((p) => (p.id === updated.id ? updated : p)));
      setSelected(updated);
      setSuccess(`${updated.reference} marked as ${status}.`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setUpdatingPayment(false);
    }
  };

  const handleDeletePayment = async () => {
    if (!deletePayTarget) return;
    setDeletingPay(true);
    setError(null);
    try {
      await deleteFeePayment(deletePayTarget.id);
      setPayments((current) => current.filter((p) => p.id !== deletePayTarget.id));
      if (selected?.id === deletePayTarget.id) setSelected(null);
      setDeletePayTarget(null);
      setSuccess('Payment record deleted.');
    } catch (err) {
      setError(getErrorMessage(err));
      setDeletePayTarget(null);
    } finally {
      setDeletingPay(false);
    }
  };

  const openAddItem = () => {
    setItemForm(EMPTY_ITEM_FORM);
    setItemError(null);
    setItemModalOpen(true);
  };

  const openEditItem = (item: FeeItem) => {
    setItemForm({
      id: item.id,
      fee_type: item.fee_type,
      title: item.title,
      description: item.description,
      amount: String(item.amount),
      class_level: item.class_level,
      is_active: item.is_active,
      sort_order: item.sort_order,
    });
    setItemError(null);
    setItemModalOpen(true);
  };

  const handleSaveItem = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setItemError(null);
    if (!itemForm.title.trim()) {
      setItemError('Enter a fee title.');
      return;
    }
    const amt = Number(itemForm.amount);
    if (Number.isNaN(amt) || amt < 0) {
      setItemError('Enter a valid amount (0 or higher).');
      return;
    }
    setSavingItem(true);
    try {
      const saved = await saveFeeItem({
        id: itemForm.id,
        fee_type: itemForm.fee_type,
        title: itemForm.title.trim(),
        description: itemForm.description.trim(),
        amount: amt,
        class_level: itemForm.class_level.trim(),
        is_active: itemForm.is_active,
        sort_order: Number(itemForm.sort_order) || 0,
      });
      setItems((current) =>
        itemForm.id ? current.map((i) => (i.id === saved.id ? saved : i)) : [...current, saved],
      );
      setItemModalOpen(false);
      setSuccess(`Saved fee item “${saved.title}”.`);
    } catch (err) {
      setItemError(getErrorMessage(err));
    } finally {
      setSavingItem(false);
    }
  };

  const handleDeleteItem = async () => {
    if (!deleteItemTarget) return;
    setDeletingItem(true);
    setError(null);
    try {
      await deleteFeeItem(deleteItemTarget.id);
      setItems((current) => current.filter((i) => i.id !== deleteItemTarget.id));
      setDeleteItemTarget(null);
      setSuccess('Fee item deleted.');
    } catch (err) {
      setError(getErrorMessage(err));
      setDeleteItemTarget(null);
    } finally {
      setDeletingItem(false);
    }
  };

  const handleSaveBank = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingBank(true);
    setError(null);
    try {
      const saved = await saveFeeSettings({
        bank_name: settings.bank_name.trim(),
        account_name: settings.account_name.trim(),
        account_number: settings.account_number.trim(),
        payment_instructions: settings.payment_instructions.trim(),
      });
      setSettings(saved);
      setSuccess('Bank transfer details saved and live on the Fees page.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSavingBank(false);
    }
  };

  return (
    <>
      <AdminPageHeader
        title="Fees & Receipts"
        description="Verify uploaded School Fee, Report Card Fee, Software Fee, and Sportswear Fee receipts and manage fee amounts in real time."
        actions={
          tab === 'schedule' ? (
            <button type="button" className="btn btn--gold btn--sm" onClick={openAddItem}>
              <Plus size={16} aria-hidden="true" />
              Add Fee Item
            </button>
          ) : (
            <a href="/fees" target="_blank" rel="noreferrer" className="btn btn--outline-navy btn--sm">
              View Fees Page
              <ExternalLink size={14} aria-hidden="true" />
            </a>
          )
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

      <div className="admin-status-tabs" role="tablist" aria-label="Fees sections">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'payments'}
          className={`admin-status-tab ${tab === 'payments' ? 'is-active' : ''}`}
          onClick={() => setTab('payments')}
        >
          Payments &amp; Receipts <span>{payments.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'schedule'}
          className={`admin-status-tab ${tab === 'schedule' ? 'is-active' : ''}`}
          onClick={() => setTab('schedule')}
        >
          Fee Structure <span>{items.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'bank'}
          className={`admin-status-tab ${tab === 'bank' ? 'is-active' : ''}`}
          onClick={() => setTab('bank')}
        >
          Bank Details
        </button>
      </div>

      {loading ? (
        <AdminLoading label="Loading fee records…" />
      ) : tab === 'payments' ? (
        <>
          <div className="admin-stats-grid" style={{ marginBottom: 18 }}>
            <div className="admin-stat-card">
              <span>Verified Revenue</span>
              <strong>{formatNaira(stats.totalVerified)}</strong>
            </div>
            <div className="admin-stat-card">
              <span>Pending Review</span>
              <strong>{stats.pendingCount}</strong>
            </div>
            <div className="admin-stat-card">
              <span>School Fees (Verified)</span>
              <strong>{formatNaira(stats.schoolTotal)}</strong>
            </div>
            <div className="admin-stat-card">
              <span>Report Card &amp; Software</span>
              <strong>{formatNaira(stats.digitalTotal)}</strong>
            </div>
            <div className="admin-stat-card">
              <span>Sportswear Fees</span>
              <strong>{formatNaira(stats.sportswearTotal)}</strong>
            </div>
          </div>

          <div className="admin-status-tabs" role="group" aria-label="Filter payments by status">
            {(['all', ...FEE_PAYMENT_STATUSES] as Array<'all' | FeePaymentStatus>).map((st) => (
              <button
                key={st}
                type="button"
                className={`admin-status-tab ${statusFilter === st ? 'is-active' : ''}`}
                aria-pressed={statusFilter === st}
                onClick={() => setStatusFilter(st)}
              >
                {st === 'all' ? 'All Receipts' : st.charAt(0).toUpperCase() + st.slice(1)}
                <span>{statusCounts[st]}</span>
              </button>
            ))}
          </div>

          <div className="admin-toolbar">
            <div className="admin-search">
              <Search size={17} aria-hidden="true" />
              <input
                type="search"
                placeholder="Search by student, reference, payer, phone or class…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search fee payments"
              />
            </div>
            <div className="admin-toolbar__filters">
              <select
                className="admin-role-select"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as 'all' | FeeType)}
                aria-label="Filter by fee type"
              >
                <option value="all">All Fee Types</option>
                {FEE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {FEE_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
              <span className="admin-toolbar__count">
                {filteredPayments.length} of {payments.length} receipts
              </span>
            </div>
          </div>

          {payments.length === 0 ? (
            <div className="admin-card">
              <AdminEmpty
                icon={<Receipt size={28} />}
                title="No fee receipts uploaded yet"
                text="Receipts submitted by parents on the Fees page will appear here in real time."
              />
            </div>
          ) : filteredPayments.length === 0 ? (
            <div className="admin-card">
              <AdminEmpty
                icon={<Search size={28} />}
                title="No receipts match your filters"
                text="Try clearing your search or changing the fee type filter."
              />
            </div>
          ) : (
            <div className="admin-card">
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Receipt / Student</th>
                      <th>Fee Type</th>
                      <th>Amount</th>
                      <th>Payer / Contact</th>
                      <th>Date</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPayments.map((row) => {
                      const thumb = row.receipt_path ? thumbUrls[row.receipt_path] : undefined;
                      const isPdf = row.receipt_path.toLowerCase().endsWith('.pdf');
                      return (
                        <tr key={row.id}>
                          <td>
                            <div className="admin-person-cell">
                              {thumb && !isPdf ? (
                                <img src={thumb} alt="Receipt" className="passport-avatar" />
                              ) : (
                                <span className="admin-avatar" aria-hidden="true">
                                  <Receipt size={16} />
                                </span>
                              )}
                              <div>
                                <strong>{row.student_name}</strong>
                                <span>
                                  {row.class_level} · {row.reference}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td>
                            <strong>{row.fee_title}</strong>
                            <span>
                              {row.term} · {row.session}
                            </span>
                          </td>
                          <td>
                            <strong style={{ color: 'var(--navy-900)' }}>{formatNaira(row.amount_paid)}</strong>
                            <span>{row.payment_method}</span>
                          </td>
                          <td>
                            <strong>{row.payer_name}</strong>
                            <span>
                              <a href={`tel:${phoneToTel(row.phone)}`}>{row.phone}</a>
                            </span>
                          </td>
                          <td>{formatDate(row.payment_date)}</td>
                          <td>
                            <span className={`status-badge status-badge--${row.status}`}>{row.status}</span>
                          </td>
                          <td>
                            <div className="admin-row-actions">
                              <button
                                type="button"
                                className="admin-icon-btn"
                                onClick={() => openReview(row)}
                                title="Review receipt"
                                aria-label={`Review payment ${row.reference}`}
                              >
                                <Eye size={15} aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                className="admin-icon-btn admin-icon-btn--danger"
                                onClick={() => setDeletePayTarget(row)}
                                title="Delete record"
                                aria-label={`Delete payment ${row.reference}`}
                              >
                                <Trash2 size={15} aria-hidden="true" />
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
        </>
      ) : tab === 'schedule' ? (
        <div className="admin-card">
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Class</th>
                  <th>Amount (₦)</th>
                  <th>Active</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.title}</strong>
                      <span>{item.description || '—'}</span>
                    </td>
                    <td>{FEE_TYPE_LABELS[item.fee_type]}</td>
                    <td>{item.class_level || 'All Classes'}</td>
                    <td>
                      <strong>{item.amount > 0 ? formatNaira(item.amount) : 'Not set (0)'}</strong>
                    </td>
                    <td>
                      <span className={`status-badge status-badge--${item.is_active ? 'active' : 'inactive'}`}>
                        {item.is_active ? 'Active' : 'Hidden'}
                      </span>
                    </td>
                    <td>
                      <div className="admin-row-actions">
                        <button type="button" className="btn btn--outline-navy btn--sm" onClick={() => openEditItem(item)}>
                          Edit
                        </button>
                        <button
                          type="button"
                          className="admin-icon-btn admin-icon-btn--danger"
                          onClick={() => setDeleteItemTarget(item)}
                          aria-label={`Delete ${item.title}`}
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
      ) : (
        <section className="admin-card">
          <div className="admin-card__head">
            <div>
              <h2>
                <Building2 size={18} style={{ marginRight: 6, verticalAlign: 'text-bottom' }} aria-hidden="true" />
                School Bank Account Details
              </h2>
              <p>Shown on the public Fees page so parents know where to pay before uploading their receipt picture.</p>
            </div>
          </div>
          <form className="admin-card__body" onSubmit={handleSaveBank} noValidate>
            <div className="admin-grid-2">
              <AdminField label="Bank Name" htmlFor="bank-name">
                <input
                  id="bank-name"
                  value={settings.bank_name}
                  onChange={(e) => setSettings((s) => ({ ...s, bank_name: e.target.value }))}
                  placeholder="e.g. First Bank of Nigeria"
                />
              </AdminField>
              <AdminField label="Account Number" htmlFor="bank-number">
                <input
                  id="bank-number"
                  value={settings.account_number}
                  onChange={(e) => setSettings((s) => ({ ...s, account_number: e.target.value }))}
                  placeholder="e.g. 2012345678"
                />
              </AdminField>
              <AdminField label="Account Name" htmlFor="bank-account-name" className="admin-field--full">
                <input
                  id="bank-account-name"
                  value={settings.account_name}
                  onChange={(e) => setSettings((s) => ({ ...s, account_name: e.target.value }))}
                  placeholder="FAZAD INTERNATIONAL MODEL SCHOOL"
                />
              </AdminField>
              <AdminField label="Payment Instructions" htmlFor="bank-instructions" className="admin-field--full">
                <textarea
                  id="bank-instructions"
                  rows={3}
                  value={settings.payment_instructions}
                  onChange={(e) => setSettings((s) => ({ ...s, payment_instructions: e.target.value }))}
                  placeholder="Optional instructions shown above the bank details."
                />
              </AdminField>
            </div>
            <div className="admin-inline-actions" style={{ marginTop: 16 }}>
              <button type="submit" className="btn btn--gold" disabled={savingBank}>
                {savingBank ? <Spinner /> : <Save size={16} aria-hidden="true" />}
                {savingBank ? 'Saving…' : 'Save Bank Details'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Review Receipt Modal */}
      {selected &&
        createPortal(
          <div
            className="modal-backdrop"
            role="presentation"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget && !updatingPayment) setSelected(null);
            }}
          >
            <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="fee-review-title">
              <div className="admin-modal__head">
                <div>
                  <p className="eyebrow">{selected.fee_title} · {selected.reference}</p>
                  <h2 id="fee-review-title">{selected.student_name}</h2>
                </div>
                <button
                  type="button"
                  className="admin-icon-btn"
                  onClick={() => setSelected(null)}
                  aria-label="Close review modal"
                  disabled={updatingPayment}
                >
                  <X size={20} aria-hidden="true" />
                </button>
              </div>
              <div className="admin-modal__body">
                <div className="enquiry-detail-grid">
                  <div>
                    <span>Amount Paid</span>
                    <strong>{formatNaira(selected.amount_paid)}</strong>
                  </div>
                  <div>
                    <span>Status</span>
                    <span className={`status-badge status-badge--${selected.status}`}>{selected.status}</span>
                  </div>
                  <div>
                    <span>Class</span>
                    <strong>{selected.class_level}</strong>
                  </div>
                  <div>
                    <span>Admission No</span>
                    <strong>{selected.admission_number || '—'}</strong>
                  </div>
                  <div>
                    <span>Term / Session</span>
                    <strong>{selected.term} ({selected.session})</strong>
                  </div>
                  <div>
                    <span>Payment Date</span>
                    <strong>{formatDate(selected.payment_date)}</strong>
                  </div>
                  <div>
                    <span>Payer</span>
                    <strong>{selected.payer_name} ({selected.phone})</strong>
                  </div>
                  <div>
                    <span>Submitted</span>
                    <strong>{formatDateTime(selected.created_at || '')}</strong>
                  </div>
                </div>

                {selected.note && (
                  <div className="enquiry-notes" style={{ marginTop: 12 }}>
                    <span>Parent Note</span>
                    <p>{selected.note}</p>
                  </div>
                )}

                <div className="enquiry-notes" style={{ marginTop: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <span>Uploaded Payment Receipt</span>
                    {selectedReceiptUrl && (
                      <a href={selectedReceiptUrl} target="_blank" rel="noreferrer" className="btn btn--outline-navy btn--sm">
                        <ExternalLink size={13} aria-hidden="true" /> Open Full Size
                      </a>
                    )}
                  </div>
                  {selectedReceiptLoading ? (
                    <p style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10 }}>
                      <Spinner /> Loading receipt…
                    </p>
                  ) : selectedReceiptUrl ? (
                    selected.receipt_path.toLowerCase().endsWith('.pdf') ? (
                      <p style={{ marginTop: 10 }}>
                        PDF receipt ready — click <strong>Open Full Size</strong> above to view or download.
                      </p>
                    ) : (
                      <div className="receipt-preview-box">
                        <img src={selectedReceiptUrl} alt={`Payment receipt for ${selected.student_name}`} />
                      </div>
                    )
                  ) : (
                    <p style={{ marginTop: 10 }}>Could not load receipt file.</p>
                  )}
                </div>

                <div style={{ marginTop: 16 }}>
                  <AdminField label="Bursary Note (visible to parent via status check)" htmlFor="fee-admin-note">
                    <textarea
                      id="fee-admin-note"
                      rows={2}
                      value={adminNoteDraft}
                      onChange={(e) => setAdminNoteDraft(e.target.value)}
                      placeholder="e.g. Verified on school bank statement."
                    />
                  </AdminField>
                </div>
              </div>
              <div className="admin-modal__foot admin-modal__foot--between" style={{ flexWrap: 'wrap', gap: 10 }}>
                <div className="admin-row-actions">
                  <button
                    type="button"
                    className="btn btn--gold"
                    disabled={updatingPayment}
                    onClick={() => void handleUpdatePayment('verified')}
                  >
                    {updatingPayment ? <Spinner /> : <CheckCircle2 size={16} aria-hidden="true" />}
                    Verify Payment
                  </button>
                  <button
                    type="button"
                    className="btn btn--outline-navy"
                    disabled={updatingPayment}
                    onClick={() => void handleUpdatePayment('rejected')}
                  >
                    <XCircle size={16} aria-hidden="true" />
                    Reject
                  </button>
                </div>
                <button type="button" className="btn btn--outline-navy" onClick={() => setSelected(null)}>
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* Fee item editor modal */}
      {itemModalOpen &&
        createPortal(
          <div
            className="modal-backdrop"
            role="presentation"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget && !savingItem) setItemModalOpen(false);
            }}
          >
            <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="fee-item-title">
              <div className="admin-modal__head">
                <div>
                  <span className="eyebrow">Fee Structure</span>
                  <h2 id="fee-item-title">{itemForm.id ? 'Edit Fee Item' : 'Add Fee Item'}</h2>
                </div>
                <button
                  type="button"
                  className="admin-icon-btn"
                  onClick={() => setItemModalOpen(false)}
                  aria-label="Close modal"
                  disabled={savingItem}
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
              <form onSubmit={handleSaveItem} noValidate>
                <div className="admin-modal__body">
                  {itemError && <Alert tone="error">{itemError}</Alert>}
                  <div className="admin-grid-2">
                    <AdminField label="Fee Category" htmlFor="item-type">
                      <select
                        id="item-type"
                        value={itemForm.fee_type}
                        onChange={(e) => setItemForm((c) => ({ ...c, fee_type: e.target.value as FeeType }))}
                      >
                        {FEE_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {FEE_TYPE_LABELS[t]}
                          </option>
                        ))}
                      </select>
                    </AdminField>
                    <AdminField label="Amount (₦)" htmlFor="item-amount">
                      <input
                        id="item-amount"
                        type="number"
                        min="0"
                        step="any"
                        value={itemForm.amount}
                        onChange={(e) => setItemForm((c) => ({ ...c, amount: e.target.value }))}
                      />
                    </AdminField>
                    <AdminField label="Title" htmlFor="item-title" className="admin-field--full">
                      <input
                        id="item-title"
                        value={itemForm.title}
                        onChange={(e) => setItemForm((c) => ({ ...c, title: e.target.value }))}
                        placeholder="e.g. School Fee — Primary"
                        required
                      />
                    </AdminField>
                    <AdminField label="Class Level (optional)" htmlFor="item-class">
                      <select
                        id="item-class"
                        value={itemForm.class_level}
                        onChange={(e) => setItemForm((c) => ({ ...c, class_level: e.target.value }))}
                      >
                        <option value="">All Classes</option>
                        {SCHOOL_CLASSES.map((cls) => (
                          <option key={cls} value={cls}>
                            {cls}
                          </option>
                        ))}
                      </select>
                    </AdminField>
                    <AdminField label="Display Order" htmlFor="item-order">
                      <input
                        id="item-order"
                        type="number"
                        value={itemForm.sort_order}
                        onChange={(e) => setItemForm((c) => ({ ...c, sort_order: Number(e.target.value) || 0 }))}
                      />
                    </AdminField>
                    <AdminField label="Description" htmlFor="item-desc" className="admin-field--full">
                      <textarea
                        id="item-desc"
                        rows={2}
                        value={itemForm.description}
                        onChange={(e) => setItemForm((c) => ({ ...c, description: e.target.value }))}
                        placeholder="Short note shown to parents"
                      />
                    </AdminField>
                    <label className="admin-field--full" style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={itemForm.is_active}
                        onChange={(e) => setItemForm((c) => ({ ...c, is_active: e.target.checked }))}
                      />
                      Visible on public Fees page
                    </label>
                  </div>
                </div>
                <div className="admin-modal__foot">
                  <button type="button" className="btn btn--outline-navy" onClick={() => setItemModalOpen(false)} disabled={savingItem}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn--gold" disabled={savingItem}>
                    {savingItem ? <Spinner /> : <Save size={16} aria-hidden="true" />}
                    {savingItem ? 'Saving…' : 'Save Fee Item'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}

      <ConfirmDialog
        open={Boolean(deletePayTarget)}
        title="Delete this payment record?"
        message={deletePayTarget ? `Payment ${deletePayTarget.reference} for ${deletePayTarget.student_name} will be permanently removed.` : ''}
        confirmLabel="Delete Payment"
        loading={deletingPay}
        onConfirm={() => void handleDeletePayment()}
        onCancel={() => setDeletePayTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteItemTarget)}
        title="Delete this fee item?"
        message={deleteItemTarget ? `“${deleteItemTarget.title}” will be removed from the fee schedule.` : ''}
        confirmLabel="Delete Fee Item"
        loading={deletingItem}
        onConfirm={() => void handleDeleteItem()}
        onCancel={() => setDeleteItemTarget(null)}
      />
    </>
  );
}
