import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../lib/utils';

type AlertTone = 'success' | 'error' | 'info' | 'warning';

interface AlertProps {
  tone?: AlertTone;
  title?: string;
  children: ReactNode;
  onDismiss?: () => void;
  className?: string;
}

export function Alert({ tone = 'info', title, children, onDismiss, className }: AlertProps) {
  const Icon = tone === 'success' ? CheckCircle2 : tone === 'error' ? AlertCircle : tone === 'warning' ? TriangleAlert : Info;
  return (
    <div className={cn('alert', `alert--${tone}`, className)} role={tone === 'error' ? 'alert' : 'status'}>
      <Icon size={20} className="alert__icon" aria-hidden="true" />
      <div className="alert__body">
        {title && <strong className="alert__title">{title}</strong>}
        <div className="alert__text">{children}</div>
      </div>
      {onDismiss && (
        <button type="button" className="alert__close" onClick={onDismiss} aria-label="Dismiss message">
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
