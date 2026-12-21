import { useEffect, useState } from 'react';
import { Printer, X } from 'lucide-react';
import { useSiteData } from '../context/DataContext';
import { getAdmissionDocumentUrl } from '../lib/schoolApi';
import { formatDate, initials, todayISO } from '../lib/utils';
import type { ReportCardData } from '../lib/results';

export function ReportCard({
  data,
  onClose,
  showActions = true,
}: {
  data: ReportCardData;
  onClose?: () => void;
  showActions?: boolean;
}) {
  const { content } = useSiteData();
  const printedDate = formatDate(todayISO());
  const logo = content.school.logoUrl || '/logo.png';
  const stampName = content.school.shortName || content.school.name;
  const hasAttendance = data.attendance.present + data.attendance.absent + data.attendance.late > 0;
  const attendanceText = hasAttendance
    ? `${data.attendance.present} present · ${data.attendance.absent} absent · ${data.attendance.late} late`
    : '—';
  const [photoUrl, setPhotoUrl] = useState<string | null>(data.passportUrl || null);

  useEffect(() => {
    let active = true;
    if (data.passportUrl) {
      setPhotoUrl(data.passportUrl);
      return;
    }
    if (!data.passportPath) {
      setPhotoUrl(null);
      return;
    }
    void getAdmissionDocumentUrl(data.passportPath, 3600).then((url) => {
      if (active) setPhotoUrl(url);
    });
    return () => {
      active = false;
    };
  }, [data.passportUrl, data.passportPath]);

  return (
    <div className="report-shell">
      {showActions && (
        <div className="report-actions no-print">
          <button type="button" className="btn btn--navy" onClick={() => window.print()}>
            <Printer size={17} aria-hidden="true" />
            Print / Save as PDF
          </button>
          {onClose && (
            <button type="button" className="btn btn--outline-navy" onClick={onClose}>
              <X size={17} aria-hidden="true" />
              Close
            </button>
          )}
        </div>
      )}

      <article className="sheet" aria-label={`Report card for ${data.studentName}`}>
        <span className="sheet__frame sheet__frame--gold" aria-hidden="true" />
        <span className="sheet__frame sheet__frame--navy" aria-hidden="true" />
        <div className="sheet__watermark-wrap" aria-hidden="true">
          <img className="sheet__watermark" src={logo} alt="" />
        </div>

        <div className="sheet__content">
          <header className="report-masthead">
            <div className="report-masthead__crest">
              <img src={logo} alt={`${content.school.name} crest`} />
            </div>
            <div className="report-masthead__school">
              <h2>{content.school.name}</h2>
              <span className="report-rule" aria-hidden="true" />
              <p className="report-masthead__address">{content.contact.address}</p>
              <p className="report-masthead__phones">TEL: {content.contact.phones.join(' · ')}</p>
              <p className="report-masthead__motto">{content.school.motto}</p>
            </div>
            <div className="report-term-card">
              <div>
                <span>Session</span>
                <strong>{data.session}</strong>
              </div>
              <div>
                <span>Term</span>
                <strong>{data.term}</strong>
              </div>
            </div>
          </header>

          <div className="report-banner">
            <span aria-hidden="true" />
            <strong>{data.title}</strong>
            <span aria-hidden="true" />
          </div>

          <section className="report-identity">
            <div className="report-facts">
              <div><span>Student’s Name</span><strong>{data.studentName}</strong></div>
              <div><span>Admission No</span><strong>{data.admissionNumber}</strong></div>
              <div><span>Class</span><strong>{data.className}</strong></div>
              <div><span>Class Position</span><strong>{data.classPosition}</strong></div>
              <div><span>School Closed</span><strong>—</strong></div>
              <div><span>Next Term Begins</span><strong>—</strong></div>
            </div>
            <div className="report-photo" aria-label={photoUrl ? `Passport photograph of ${data.studentName}` : 'Student photograph placeholder'}>
              {photoUrl ? (
                <img src={photoUrl} alt={data.studentName} />
              ) : (
                <span className="report-photo__fallback">
                  <strong>{initials(data.studentName)}</strong>
                  <small>Passport</small>
                </span>
              )}
            </div>
          </section>

          <section className="report-metrics" aria-label="Result summary">
            <div className="report-metric">
              <span>Total Final Score</span>
              <strong>{data.total}</strong>
            </div>
            <div className="report-metric">
              <span>Average Score</span>
              <strong>{data.average.toFixed(2)}%</strong>
            </div>
            <div className="report-metric">
              <span>GPA · Grade</span>
              <strong>{data.gpa.toFixed(1)} · {data.overallGrade}</strong>
            </div>
            <div className={`report-metric report-metric--remark ${data.overallRemark === 'PASS' ? 'is-pass' : 'is-fail'}`}>
              <span>Overall Remark</span>
              <strong>{data.overallRemark}</strong>
            </div>
          </section>

          <section className="report-strip">
            <div><span>Class Lowest</span><strong>{data.classLowest}</strong></div>
            <div><span>Class Highest</span><strong>{data.classHighest}</strong></div>
            <div><span>Attendance</span><strong>{attendanceText}</strong></div>
            <div><span>Conduct</span><strong>{data.conduct}</strong></div>
            <span className={`report-pill ${data.overallRemark === 'PASS' ? 'is-pass' : 'is-fail'}`}>{data.overallRemark}</span>
          </section>

          <div className="report-table-wrap">
            <table className="report-table">
              <thead>
                <tr>
                  <th>Subjects</th>
                  <th>CA1<br />/20</th>
                  <th>CA2<br />/20</th>
                  <th>Exam<br />/60</th>
                  <th>Total<br />/100</th>
                  <th>Min</th>
                  <th>Max</th>
                  <th>Class Avg</th>
                  <th>Pos</th>
                  <th>Remark</th>
                  <th>Grade</th>
                </tr>
              </thead>
              <tbody>
                {data.subjects.length === 0 ? (
                  <tr>
                    <td colSpan={11}>No subject results recorded for this term.</td>
                  </tr>
                ) : (
                  data.subjects.map((item) => (
                    <tr key={item.subject}>
                      <td className="report-table__subject">{item.subject}</td>
                      <td>{item.ca1}</td>
                      <td>{item.ca2}</td>
                      <td>{item.exam}</td>
                      <td className="report-table__total">{item.total}</td>
                      <td>{item.minimum}</td>
                      <td>{item.maximum}</td>
                      <td>{item.classAverage}</td>
                      <td>{item.position}</td>
                      <td>{item.remark}</td>
                      <td>
                        <span className={`grade-badge grade-badge--${item.grade}`}>{item.grade}</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="report-lower">
            <div className="report-key">
              <strong>Key to Ratings</strong>
              <p>A 80–100 · B 70–79 · C 60–69 · D 50–59 · E 40–49 · F 0–39</p>
            </div>
            <div className="report-comments">
              <div>
                <span>Class Teacher’s Comment</span>
                <p>{data.teacherComment}</p>
              </div>
              <div>
                <span>Principal’s Comment</span>
                <p>{data.principalComment}</p>
              </div>
            </div>
          </div>

          <footer className="report-foot">
            <div className="report-signatures">
              <div className="report-signature-col"><span>Class Teacher</span></div>
              <div className="report-stamp" aria-hidden="true">
                <strong>{stampName}</strong>
                <span>Official</span>
                <em>{printedDate}</em>
              </div>
              <div className="report-signature-col"><span>Principal — Signed</span></div>
            </div>
            <p className="report-footer-line">
              This result is issued by {content.school.name} and is valid without alteration · Printed {printedDate}
            </p>
          </footer>
        </div>
      </article>
    </div>
  );
}
