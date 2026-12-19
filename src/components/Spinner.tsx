import { Loader2 } from 'lucide-react';
import { cn } from '../lib/utils';

export function Spinner({ className, label = 'Loading' }: { className?: string; label?: string }) {
  return (
    <span className={cn('spinner', className)} role="status" aria-label={label}>
      <Loader2 size={18} aria-hidden="true" />
    </span>
  );
}

export function PageLoader({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="page-loader" role="status" aria-live="polite">
      <Loader2 size={28} className="spin" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
