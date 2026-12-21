import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CreditCard, Printer, X } from 'lucide-react';
import { useSiteData } from '../context/DataContext';
import { getAdmissionDocumentUrl } from '../lib/schoolApi';
import { initials } from '../lib/utils';
import { CURRENT_SESSION, type StudentSummary } from '../types';

function barcodeBars(value: string): number[] {
  const bars: number[] = [];
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    bars.push(1 + (code % 3), 1 + ((code >> 2) % 2), 1 + ((code >> 3) % 3));
  }
  return bars;
}

export function StudentIdCard({ student, session = CURRENT_SESSION }: { student: StudentSummary; session?: string }) {
  const { content } = useSiteData();
  const [photoUrl, setPhotoUrl] = useState<string | null>(student.passport_url || null);
  const logo = content.school.logoUrl || '/logo.png';
  const bars = barcodeBars(`${student.admission_number}-${session}`);

  useEffect(() => {
    let active = true;
    if (student.passport_url) {
      setPhotoUrl(student.passport_url);
      return;
    }
    if (!student.passport_path) {
      setPhotoUrl(null);
      return;
    }
    void getAdmissionDocumentUrl(student.passport_path, 3600).then((url) => {
      if (active) setPhotoUrl(url);
    });
    return () => {
      active = false;
    };
  }, [student.passport_url, student.passport_path]);

  return (
    <article className="id-card" aria-label={`Student ID card for ${student.student_name}`}>
      <div className="id-card__top">
        <span className="id-card__crest">
          <img src={logo} alt="" aria-hidden="true" />
        </span>
        <div className="id-card__school">
          <strong>{content.school.name}</strong>
          <span>{content.school.motto}</span>
        </div>
        <span className="id-card__chip" aria-hidden="true" />
      </div>

      <div className="id-card__body">
        <div className="id-card__photo" aria-hidden={photoUrl ? undefined : true}>
          {photoUrl ? (
            <img src={photoUrl} alt={student.student_name} />
          ) : (
            <>
              <span>{initials(student.student_name)}</span>
              <small>Photo</small>
            </>
          )}
        </div>
        <div className="id-card__details">
          <span className="id-card__label">Student</span>
          <h3>{student.student_name}</h3>
          <dl>
            <div><dt>Admission No</dt><dd>{student.admission_number}</dd></div>
            <div><dt>Class</dt><dd>{student.class_level}</dd></div>
            <div><dt>Session</dt><dd>{session}</dd></div>
          </dl>
        </div>
      </div>

      <div className="id-card__bottom">
        <div className="id-card__barcode" aria-hidden="true">
          {bars.map((width, index) => (
            <span key={index} style={{ width: `${width}px` }} />
          ))}
        </div>
        <div className="id-card__foot">
          <span>{student.admission_number}</span>
          <span>Valid for {session}</span>
        </div>
      </div>
      <span className="id-card__stripe" aria-hidden="true" />
    </article>
  );
}

export function IdCardPrintOverlay({
  students,
  onClose,
  session = CURRENT_SESSION,
}: {
  students: StudentSummary[];
  onClose: () => void;
  session?: string;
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
    <div className="id-card-print-portal" role="dialog" aria-modal="true" aria-label="Student ID card preview">
      <div className="bulk-print-toolbar no-print">
        <div>
          <p className="eyebrow">Student ID Cards</p>
          <h2>
            <CreditCard size={20} aria-hidden="true" /> {students.length} ID {students.length === 1 ? 'card' : 'cards'} ready
          </h2>
          <p>Each card prints at CR80 card size (85.6 mm × 54 mm) and starts on a new page.</p>
        </div>
        <div className="bulk-print-toolbar__actions">
          <button type="button" className="btn btn--navy" onClick={() => window.print()}>
            <Printer size={17} aria-hidden="true" />
            Print ID Cards
          </button>
          <button type="button" className="btn btn--outline-navy" onClick={onClose}>
            <X size={17} aria-hidden="true" />
            Close
          </button>
        </div>
      </div>
      <div className="id-card-print-list">
        {students.map((student) => (
          <StudentIdCard key={student.admission_number} student={student} session={session} />
        ))}
      </div>
    </div>,
    document.body,
  );
}
