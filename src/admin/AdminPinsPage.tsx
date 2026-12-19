import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Ban, Check, Copy, KeyRound, RefreshCw, ShoppingBag } from 'lucide-react';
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
import { formatDate, getErrorMessage, todayISO } from '../lib/utils';import { useRealtimeTables } from '../lib/useRealtime';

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
  const [generating, setGenerating] = useState(false);
  const [generated, setGenerated] = useState<IssuedPin[]>([]);
  const [busyOrder, setBusyOrder] = useState<string | null>(null);
  const [busyPin, setBusyPin] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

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
    setGenerating(true);
    setError(null);
    setGenerated([]);
    try {
      const created = await generatePins({ type, quantity: count, expiresAt, studentEmail });
      setGenerated(created);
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

  const handleConfirmOrder = async (order: PinOrder) => {
    setBusyOrder(order.id);
    setError(null);
    try {
      const pin = await confirmPinOrder(order.id);
      await load();
      setSuccess(`Payment confirmed for ${order.reference}. PIN: ${pin.code}`);
    } catch (err) {
      setError(getErrorMessage(err));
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

      <AdminCard title="Generate PIN Codes" description="Administrator only. Generate up to 20 readable PINs at once. A PIN becomes usable immediately and expires on the date you choose.">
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
          <button type="submit" className="btn btn--gold" disabled={generating}>
            {generating ? <Spinner /> : <KeyRound size={17} aria-hidden="true" />}
            {generating ? 'Generating…' : 'Generate PINs'}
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
                          <button type="button" className="btn btn--gold btn--sm" onClick={() => void handleConfirmOrder(order)} disabled={busyOrder === order.id}>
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
    </>
  );
}
