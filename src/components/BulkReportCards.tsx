import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { FileText, Printer, X } from 'lucide-react';
import type { ReportCardData } from '../lib/results';
import { ReportCard } from './ReportCard';

export function BulkReportCards({
  cards,
  onClose,
  label = 'Bulk report cards',
}: {
  cards: ReportCardData[];
  onClose: () => void;
  label?: string;
}) {
  useEffect(() => {
    document.body.classList.add('no-scroll');
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.classList.remove('no-scroll');
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  return createPortal(
    <div className="bulk-print-portal" role="dialog" aria-modal="true" aria-label={label}>
      <div className="bulk-print-toolbar no-print">
        <div>
          <p className="eyebrow">Bulk Report Cards</p>
          <h2>
            <FileText size={20} aria-hidden="true" /> {cards.length} student {cards.length === 1 ? 'report' : 'reports'} ready
          </h2>
          <p>Each student prints on a separate A4 page. Use “Save as PDF” in the print dialog for one multi-page PDF.</p>
        </div>
        <div className="bulk-print-toolbar__actions">
          <button type="button" className="btn btn--navy" onClick={() => window.print()}>
            <Printer size={17} aria-hidden="true" />
            Print / Save as PDF
          </button>
          <button type="button" className="btn btn--outline-navy" onClick={onClose}>
            <X size={17} aria-hidden="true" />
            Close
          </button>
        </div>
      </div>
      <div className="bulk-print-list">
        {cards.map((card) => (
          <div className="bulk-report-item" key={`${card.admissionNumber}-${card.session}-${card.term}`}>
            <ReportCard data={card} showActions={false} />
          </div>
        ))}
      </div>
    </div>,
    document.body,
  );
}
