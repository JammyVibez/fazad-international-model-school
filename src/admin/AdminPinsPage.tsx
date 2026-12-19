import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Ban, Check, Copy, Eye, EyeOff, KeyRound, Lock, RefreshCw, ShoppingBag, X } from 'lucide-react';
import { Alert } from '../components/Alert';
import { Spinner } from '../components/Spinner';
import { useAuth } from '../context/AuthContext';
import {
  cancelPinOrder,
  confirmPinOrder,
  fetchPinOrders,
  fetchPins,
  generatePins,
  revokePin,
} from '../lib/schoolApi';
import { useRealtimeTables } from '../lib/useRealtime';
import { formatDate, getErrorMessage, todayISO } from '../lib/utils';
import type { IssuedPin, PinOrder, PinType } from '../types';
import { AdminCard, AdminEmpty, AdminField, AdminLoading, AdminPageHeader } from './AdminUi';

const pinStatus = (pin: IssuedPin): string => {
  if (pin.status === 'active' && pin.expires_at < todayISO()) return 'expired';
  return pin.status;
};

export function AdminPinsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [pins, setPins] = useState<IssuedPin[]>([]);
  const [orders, setOrders] = useState<PinOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [type, setType] = useState<PinType>('result');
  const [quantity, setQuantity] = useState('5');
  const [expiresAt, setExpiresAt] = useState(`${new Date().getFullYear() + 1}-12-31`);
  const [studentEmail, setStudentEmail] = useState('');
  const [pinPassword, setPinPassword] = useState('');
  const [showPinPassword, setShowPinPassword] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [generated, setGenerated] = useState<IssuedPin[]>([]);
  const [busyOrder, setBusyOrder] = useState<string | null>(null);
  const [busyPin, setBusyPin] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  // Confirm order password modal
  const [confirmTarget, setConfirmTarget] = useState<PinOrder | null>(null);
  const [orderPassword, setOrderPassword] = useState('');
  const [showOrderPassword, setShowOrderPassword] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const [nextPins, nextOrders] = await Promise.all([fetchPins(), fetchPinOrders()]);
      setPins(nextPins);
      setOrders(nextOrders);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeTables(['issued_pins', 'pin_orders'], () => {
    void load(true);
  });

  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => setSuccess(null), 6000);
    return () => window.clearTimeout(timer);
  }, [success]);

  const stats = useMemo(() => {
    const count = (status: string) => pins.filter((pin) => pinStatus(pin) === status).length;
    return {
      total: pins.length,
      active: count('active'),
      used: count('used'),
      inactive: count('expired') + count('revoked'),
      pendingOrders: orders.filter((order) => order.status === 'pending').length,
    };
  }, [pins, orders]);

  const handleGenerate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const count = Number(quantity);
    if (!Number.isFinite(count) || count < 1 || count > 20) {
      setError('Choose a quantity between 1 and 20.');
      return;
    }
    if (!expiresAt) {
      setError('Choose an expiry date.');
      return;
    }
    if (!pinPassword.trim()) {
      setError('Enter the PIN generation authorization password before generating PINs.');
      return;
    }
    setGenerating(true);
    setError(null);
    setGenerated([]);
    try {
      const created = await generatePins({
        type,
        quantity: count,
        expiresAt,
        studentEmail,
        authPassword: pinPassword,
      });
      setGenerated(created);
      setPinPassword('');
      setSuccess(`${created.length} ${type} PIN${created.length > 1 ? 's' : ''} generated.`);
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setGenerating(false);
    }
  };

  const handleRevoke = async (pin: IssuedPin) => {
    setBusyPin(pin.id);
    setError(null);
    try {
      await revokePin(pin.id);
      await load();
      setSuccess('PIN revoked.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyPin(null);
    }
  };

  const openConfirmOrderModal = (order: PinOrder) => {
    setConfirmTarget(order);
    setOrderPassword('');
    setShowOrderPassword(false);
    setConfirmError(null);
  };

  const handleConfirmOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!confirmTarget) return;
    if (!orderPassword.trim()) {
      setConfirmError('Enter the PIN generation password to authorize issuing this PIN.');
      return;
    }
    setBusyOrder(confirmTarget.id);
    setConfirmError(null);
    setError(null);
    try {
      const pin = await confirmPinOrder(confirmTarget.id, orderPassword);
      const ref = confirmTarget.reference;
      setConfirmTarget(null);
      setOrderPassword('');
      await load();
      setSuccess(`Payment confirmed for ${ref}. PIN: ${pin.code}`);
    } catch (err) {
      setConfirmError(getErrorMessage(err));
    } finally {
      setBusyOrder(null);
    }
  };

  const handleCancelOrder = async (order: PinOrder) => {
    setBusyOrder(order.id);
    setError(null);
    try {
      await cancelPinOrder(order.id);
      await load();
      setSuccess('Order cancelled.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyOrder(null);
    }
  };

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      setError('Could not copy automatically. Select the code and copy it manually.');
    }
  };

  if (!isAdmin) {
    return (
      <>
        <AdminPageHeader title="PIN Codes" description="PIN generation is restricted to administrators." />
        <AdminCard title="Administrator access required">
          <p className="admin-field__hint">Only an administrator can generate, revoke or confirm admission and result PINs. Ask a school administrator for help.</p>
        </AdminCard>
      </>
    );
  }

  return (
    <>
      <AdminPageHeader
        title="PIN Codes"
        description="Administrator only: generate admission and result PINs, confirm PIN requests after payment, and revoke active PINs."
        actions={
          <button type="button" className="btn btn--outline-navy btn--sm" onClick={() => void load()}>
            <RefreshCw size={15} aria-hidden="true" /> Refresh
          </button>
        }
      />

      {error && <Alert tone="error" title="Something went wrong">{error}</Alert>}
      {success && <Alert tone="success" onDismiss={() => setSuccess(null)}>{success}</Alert>}

      <div className="admin-stats-grid">
        <div className="admin-stat admin-stat--gold">
          <span className="admin-stat__icon" aria-hidden="true"><KeyRound size={20} /></span>
          <strong className="admin-stat__value">{String(stats.total).padStart(2, '0')}</strong>
          <span className="admin-stat__label">Total PINs</span>
        </div>
        <div className="admin-stat admin-stat--green">
          <span className="admin-stat__icon" aria-hidden="true"><Check size={20} /></span>
          <strong className="admin-stat__value">{String(stats.active).padStart(2, '0')}</strong>
          <span className="admin-stat__label">Active PINs</span>
        </div>
        <div className="admin-stat admin-stat--blue">
          <span className="admin-stat__icon" aria-hidden="true"><Ban size={20} /></span>
          <strong className="admin-stat__value">{String(stats.used).padStart(2, '0')}</strong>
          <span className="admin-stat__label">Used PINs</span>
        </div>
        <div className="admin-stat admin-stat--navy">
          <span className="admin-stat__icon" aria-hidden="true"><ShoppingBag size={20} /></span>
          <strong className="admin-stat__value">{String(stats.pendingOrders).padStart(2, '0')}</strong>
          <span className="admin-stat__label">Pending PIN Requests</span>
        </div>
      </div>

      <AdminCard
        title="Generate PIN Codes"
        description="Administrator only. Enter the PIN authorization password to generate up to 20 readable result or admission PINs."
      >
        <form className="admin-inline-form" onSubmit={handleGenerate} noValidate>
          <AdminField label="PIN Type" htmlFor="pin-gen-type">
            <select id="pin-gen-type" value={type} onChange={(event) => setType(event.target.value as PinType)}>
              <option value="result">Result PIN</option>
              <option value="admission">Admission PIN</option>
            </select>
          </AdminField>
          <AdminField label="Quantity (1–20)" htmlFor="pin-gen-quantity">
            <input id="pin-gen-quantity" type="number" min={1} max={20} value={quantity} onChange={(event) => setQuantity(event.target.value)} />
          </AdminField>
          <AdminField label="Expiry Date" htmlFor="pin-gen-expiry">
            <input id="pin-gen-expiry" type="date" min={todayISO()} value={expiresAt} onChange={(event) => setExpiresAt(event.target.value)} />
          </AdminField>
          <AdminField label="Student Email (optional)" htmlFor="pin-gen-email">
            <input id="pin-gen-email" type="email" value={studentEmail} onChange={(event) => setStudentEmail(event.target.value)} placeholder="student@email.com" />
          </AdminField>
          <AdminField label="Authorization Password" htmlFor="pin-gen-password">
            <div className="admin-row-actions">
              <input
                id="pin-gen-password"
                type={showPinPassword ? 'text' : 'password'}
                value={pinPassword}
                onChange={(event) => setPinPassword(event.target.value)}
                placeholder="Required to generate"
                autoComplete="off"
                required
              />
              <button
                type="button"
                className="btn btn--outline-navy btn--sm"
                onClick={() => setShowPinPassword((v) => !v)}
                aria-label={showPinPassword ? 'Hide password' : 'Show password'}
              >
                {showPinPassword ? <EyeOff size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />}
              </button>
            </div>
          </AdminField>
          <button type="submit" className="btn btn--gold" disabled={generating}>
            {generating ? <Spinner /> : <Lock size={16} aria-hidden="true" />}
            {generating ? 'Verifying…' : 'Generate PINs'}
          </button>
        </form>

        {generated.length > 0 && (
          <div className="generated-pins">
            <p className="generated-pins__title">Newly generated PINs — copy and share them safely.</p>
            <div className="generated-pins__grid">
              {generated.map((pin) => (
                <button key={pin.id} type="button" className="pin-code" onClick={() => void copyCode(pin.code)} title="Copy PIN">
                  <span>{pin.code}</span>
                  {copied === pin.code ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                </button>
              ))}
            </div>
          </div>
        )}
      </AdminCard>

      <AdminCard title="PIN Requests" description="Requests submitted from the PIN Shop page. Confirm payment at the school office before you generate a PIN.">
        {loading ? (
          <AdminLoading label="Loading PIN requests…" />
        ) : orders.length === 0 ? (
          <AdminEmpty icon={<ShoppingBag size={28} />} title="No PIN requests yet" text="Requests from the public PIN Shop page will appear here." />
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Customer</th>
                  <th>PIN Type</th>
                  <th>Requested</th>
                  <th>Status</th>
                  <th>PIN Code</th>
                  <th><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td><strong>{order.reference}</strong></td>
                    <td><strong>{order.full_name}</strong><span>{order.email} · {order.phone}</span></td>
                    <td><span className="admin-category-tag">{order.pin_type}</span></td>
                    <td>{formatDate(order.created_at)}</td>
                    <td>
                      <span className={`status-badge status-badge--${order.status === 'paid' ? 'enrolled' : order.status === 'pending' ? 'new' : 'closed'}`}>
                        {order.status}
                      </span>
                    </td>
                    <td>
                      {order.pin_code ? (
                        <button type="button" className="pin-code pin-code--small" onClick={() => void copyCode(order.pin_code || '')} title="Copy PIN">
                          <span>{order.pin_code}</span>
                          {copied === order.pin_code ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                        </button>
                      ) : '—'}
                    </td>
                    <td>
                      {order.status === 'pending' ? (
                        <div className="admin-row-actions">
                          <button type="button" className="btn btn--gold btn--sm" onClick={() => openConfirmOrderModal(order)} disabled={busyOrder === order.id}>
                            {busyOrder === order.id ? <Spinner /> : <Check size={15} aria-hidden="true" />}
                            Confirm Paid
                          </button>
                          <button type="button" className="btn btn--outline-navy btn--sm" onClick={() => void handleCancelOrder(order)} disabled={busyOrder === order.id}>
                            Cancel
                          </button>
                        </div>
                      ) : order.status === 'paid' ? (
                        <span className="admin-field__hint">Completed {formatDate(order.paid_at)}</span>
                      ) : (
                        <span className="admin-field__hint">No action needed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>

      <AdminCard title="Issued PIN Codes" description="All generated PINs, including active, used, expired and revoked codes.">
        {loading ? (
          <AdminLoading label="Loading PIN codes…" />
        ) : pins.length === 0 ? (
          <AdminEmpty icon={<KeyRound size={28} />} title="No PIN codes yet" text="Generate a batch of PINs above." />
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>PIN Code</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Expires</th>
                  <th>Student Email</th>
                  <th>Used</th>
                  <th><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {pins.map((pin) => {
                  const status = pinStatus(pin);
                  return (
                    <tr key={pin.id}>
                      <td>
                        <button type="button" className="pin-code pin-code--small" onClick={() => void copyCode(pin.code)} title="Copy PIN">
                          <span>{pin.code}</span>
                          {copied === pin.code ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                        </button>
                      </td>
                      <td><span className="admin-category-tag">{pin.type}</span></td>
                      <td>
                        <span className={`status-badge ${status === 'active' ? 'status-badge--enrolled' : status === 'used' ? 'status-badge--contacted' : 'status-badge--closed'}`}>
                          {status}
                        </span>
                      </td>
                      <td>{formatDate(pin.expires_at)}</td>
                      <td>{pin.student_email || '—'}</td>
                      <td>{pin.used_at ? formatDate(pin.used_at) : '—'}</td>
                      <td>
                        {status === 'active' && (
                          <button type="button" className="btn btn--outline-navy btn--sm" onClick={() => void handleRevoke(pin)} disabled={busyPin === pin.id}>
                            {busyPin === pin.id ? <Spinner /> : <Ban size={15} aria-hidden="true" />}
                            Revoke
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>

      {/* Authorization modal for confirming a PIN request */}
      {confirmTarget &&
        createPortal(
          <div
            className="modal-backdrop"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !busyOrder) setConfirmTarget(null);
            }}
          >
            <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="confirm-pin-title">
              <div className="admin-modal__head">
                <div>
                  <span className="eyebrow">PIN Authorization</span>
                  <h2 id="confirm-pin-title">Confirm & Issue PIN</h2>
                </div>
                <button
                  type="button"
                  className="admin-icon-btn"
                  onClick={() => setConfirmTarget(null)}
                  aria-label="Close modal"
                  disabled={Boolean(busyOrder)}
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
              <form onSubmit={handleConfirmOrder} noValidate>
                <div className="admin-modal__body">
                  {confirmError && <Alert tone="error">{confirmError}</Alert>}
                  <p className="admin-field__hint" style={{ marginBottom: 14 }}>
                    Enter the PIN generation authorization password to mark <strong>{confirmTarget.reference}</strong> ({confirmTarget.full_name}) as paid and generate a <strong>{confirmTarget.pin_type}</strong> PIN.
                  </p>
                  <AdminField label="Authorization Password" htmlFor="order-auth-password">
                    <div className="admin-row-actions">
                      <input
                        id="order-auth-password"
                        type={showOrderPassword ? 'text' : 'password'}
                        value={orderPassword}
                        onChange={(event) => setOrderPassword(event.target.value)}
                        placeholder="Enter PIN generation password"
                        autoComplete="off"
                        autoFocus
                        required
                      />
                      <button
                        type="button"
                        className="btn btn--outline-navy btn--sm"
                        onClick={() => setShowOrderPassword((v) => !v)}
                        aria-label={showOrderPassword ? 'Hide password' : 'Show password'}
                      >
                        {showOrderPassword ? <EyeOff size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />}
                      </button>
                    </div>
                  </AdminField>
                </div>
                <div className="admin-modal__foot">
                  <button type="button" className="btn btn--outline-navy" onClick={() => setConfirmTarget(null)} disabled={Boolean(busyOrder)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn--gold" disabled={Boolean(busyOrder)}>
                    {busyOrder ? <Spinner /> : <Lock size={16} aria-hidden="true" />}
                    {busyOrder ? 'Verifying…' : 'Confirm & Issue PIN'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
