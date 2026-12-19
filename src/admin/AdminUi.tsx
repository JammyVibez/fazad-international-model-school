import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, Image as ImageIcon, Loader2, Trash2, Upload, X } from 'lucide-react';
import { uploadMedia } from '../lib/api';
import { cn, getErrorMessage } from '../lib/utils';
import { Spinner } from '../components/Spinner';

export function AdminPageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="admin-page-header">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="admin-page-header__actions">{actions}</div>}
    </div>
  );
}

export function AdminCard({
  title,
  description,
  children,
  className,
  actions,
}: {
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
  actions?: ReactNode;
}) {
  return (
    <section className={cn('admin-card', className)}>
      {(title || actions) && (
        <div className="admin-card__head">
          <div>
            {title && <h2>{title}</h2>}
            {description && <p>{description}</p>}
          </div>
          {actions && <div className="admin-card__actions">{actions}</div>}
        </div>
      )}
      <div className="admin-card__body">{children}</div>
    </section>
  );
}

export function AdminField({
  label,
  hint,
  children,
  className,
  htmlFor,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
  htmlFor?: string;
}) {
  return (
    <div className={cn('admin-field', className)}>
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {hint && <p className="admin-field__hint">{hint}</p>}
    </div>
  );
}

export function ImageField({
  label,
  value,
  onChange,
  folder,
  help,
  maxWidth = 1400,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  folder: string;
  help?: string;
  maxWidth?: number;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const url = await uploadMedia(file, folder, maxWidth);
      onChange(url);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="image-field">
      <span className="image-field__label">{label}</span>
      <div className="image-field__row">
        <div className="image-field__preview">
          {value ? <img src={value} alt={`${label} preview`} /> : <ImageIcon size={26} aria-hidden="true" />}
        </div>
        <div className="image-field__controls">
          <div className="image-field__buttons">
            <button
              type="button"
              className="btn btn--outline-navy btn--sm"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? <Spinner /> : <Upload size={15} aria-hidden="true" />}
              {uploading ? 'Uploading…' : 'Upload Image'}
            </button>
            {value && (
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => onChange('')}>
                Remove
              </button>
            )}
          </div>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="sr-only"
            onChange={(event) => void handleFile(event.target.files?.[0])}
          />
          <input
            type="url"
            className="image-field__url"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder="Or paste an image URL"
            aria-label={`${label} image URL`}
          />
          {help && <p className="admin-field__hint">{help}</p>}
          {error && (
            <p className="field-error">
              <AlertCircle size={14} aria-hidden="true" /> {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminTabs({
  tabs,
  active,
  onChange,
}: {
  tabs: Array<{ id: string; label: string }>;
  active: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="admin-tabs" role="tablist" aria-label="Content sections">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={active === tab.id}
          className={cn('admin-tabs__tab', active === tab.id && 'is-active')}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export function AdminEmpty({
  icon,
  title,
  text,
  action,
}: {
  icon: ReactNode;
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="admin-empty">
      <span className="admin-empty__icon" aria-hidden="true">
        {icon}
      </span>
      <h3>{title}</h3>
      <p>{text}</p>
      {action}
    </div>
  );
}

export function AdminLoading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="admin-loading" role="status" aria-live="polite">
      <Loader2 size={24} className="spin" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  loading = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    cancelRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !loading) onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previous?.focus();
    };
  }, [open, loading, onCancel]);

  if (!open) return null;

  return createPortal(
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) onCancel();
      }}
    >
      <div className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
        <div className="confirm-dialog__icon" aria-hidden="true">
          <Trash2 size={22} />
        </div>
        <h2 id="confirm-title">{title}</h2>
        <p>{message}</p>
        <div className="confirm-dialog__actions">
          <button ref={cancelRef} type="button" className="btn btn--outline-navy" onClick={onCancel} disabled={loading}>
            Cancel
          </button>
          <button type="button" className="btn btn--danger" onClick={onConfirm} disabled={loading}>
            {loading ? <Spinner /> : <Trash2 size={16} aria-hidden="true" />}
            {loading ? 'Working…' : confirmLabel}
          </button>
        </div>
        <button type="button" className="confirm-dialog__close" onClick={onCancel} aria-label="Close dialog" disabled={loading}>
          <X size={18} aria-hidden="true" />
        </button>
      </div>
    </div>,
    document.body,
  );
}
