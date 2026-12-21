import { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, Printer } from 'lucide-react';
import { Alert } from '../components/Alert';
import { ReportCard } from '../components/ReportCard';
import { useAuth } from '../context/AuthContext';
import { attendanceForStudent, attendanceSummary, normalizeAdmission } from '../lib/attendance';
import { buildReportCard, resultTotal, type ReportCardData } from '../lib/results';
import { fetchAttendance, fetchResults, fetchStudents } from '../lib/schoolApi';
import { getErrorMessage } from '../lib/utils';import { useRealtimeTables } from '../lib/useRealtime';

import { SESSIONS, TERMS, type AttendanceRecord, type ResultRow, type StudentSummary } from '../types';
import { AdminEmpty, AdminLoading, AdminPageHeader } from '../admin/AdminUi';

export function PortalResultsPage() {
  const { user } = useAuth();
  const isTeacher = user?.role === 'teacher';
  const [rows, setRows] = useState<ResultRow[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [students, setStudents] = useState<StudentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<ReportCardData | null>(null);
  const [session, setSession] = useState(SESSIONS[0]);
  const [term, setTerm] = useState(TERMS[0]);

  const load = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
    setError(null);
    try {
      const [nextRows, nextAttendance, nextStudents] = await Promise.all([
        fetchResults(),
        fetchAttendance(),
        fetchStudents().catch(() => [] as StudentSummary[]),
      ]);
      setRows(nextRows);
      setAttendance(nextAttendance);
      setStudents(nextStudents);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeTables(['results', 'attendance', 'students'], () => {
    void load(true);
  });

  const classLevel = user?.classLevel ?? 'JSS 2A';
  const admission = user?.admissionNumber ?? '';

  const availableSessions = useMemo(
    () => ['all', ...Array.from(new Set(rows.filter((row) => isTeacher ? row.class_level === classLevel : normalizeAdmission(row.admission_number) === normalizeAdmission(admission)).map((row) => row.session))).sort().reverse()],
    [rows, isTeacher, classLevel, admission],
  );
  const availableTerms = useMemo(
    () => ['all', ...Array.from(new Set(rows.filter((row) => isTeacher ? row.class_level === classLevel : normalizeAdmission(row.admission_number) === normalizeAdmission(admission)).map((row) => row.term)))],
    [rows, isTeacher, classLevel, admission],
  );

  const cardFor = (admissionNumber: string, rowClass: string, rowSession: string, rowTerm: string) => {
    const studentRows = rows
      .filter(
        (item) =>
          normalizeAdmission(item.admission_number) === normalizeAdmission(admissionNumber) &&
          item.session === rowSession &&
          item.term === rowTerm,
      )
      .sort((a, b) => a.subject.localeCompare(b.subject));
    if (studentRows.length === 0) return null;
    const classRows = rows.filter((item) => item.class_level === rowClass && item.session === rowSession && item.term === rowTerm);
    const att = attendanceSummary(attendanceForStudent(attendance, admissionNumber));
    const card = buildReportCard(studentRows, classRows, att.total ? att : undefined);
    if (card) {
      const matched = students.find(
        (student) => normalizeAdmission(student.admission_number) === normalizeAdmission(admissionNumber),
      );
      if (matched) {
        card.passportUrl = matched.passport_url;
        card.passportPath = matched.passport_path;
      }
    }
    return card;
  };

  const teacherStudents = useMemo(() => {
    const filtered = rows.filter(
      (row) =>
        row.class_level === classLevel &&
        (session === 'all' || row.session === session) &&
        (term === 'all' || row.term === term),
    );
    const map = new Map<string, { admission: string; name: string; session: string; term: string; rows: ResultRow[] }>();
    for (const row of filtered) {
      const key = `${normalizeAdmission(row.admission_number)}|${row.session}|${row.term}`;
      const existing = map.get(key);
      if (existing) existing.rows.push(row);
      else map.set(key, { admission: row.admission_number, name: row.student_name, session: row.session, term: row.term, rows: [row] });
    }
    return [...map.values()]
      .map((student) => {
        const total = student.rows.reduce((sum, row) => sum + resultTotal(row), 0);
        return { ...student, average: student.rows.length ? total / student.rows.length : 0 };
      })
      .sort((a, b) => b.average - a.average);
  }, [rows, classLevel, session, term]);

  const studentCard = useMemo(() => {
    if (isTeacher || !admission) return null;
    const ownRows = rows.filter((row) => normalizeAdmission(row.admission_number) === normalizeAdmission(admission));
    const latest = ownRows[0];
    if (!latest) return null;
    const targetSession = session === 'all' ? latest.session : session;
    const targetTerm = term === 'all' ? latest.term : term;
    const studentRows = ownRows.filter((row) => row.session === targetSession && row.term === targetTerm);
    if (studentRows.length === 0) return null;
    const classRows = rows.filter((row) => row.class_level === latest.class_level && row.session === targetSession && row.term === targetTerm);
    const att = attendanceSummary(attendanceForStudent(attendance, admission));
    const card = buildReportCard(studentRows, classRows, att.total ? att : undefined);
    if (card) {
      const matched = students.find(
        (student) => normalizeAdmission(student.admission_number) === normalizeAdmission(admission),
      );
      if (matched) {
        card.passportUrl = matched.passport_url;
        card.passportPath = matched.passport_path;
      }
    }
    return card;
  }, [isTeacher, admission, rows, attendance, students, session, term]);

  if (loading) return <AdminLoading label="Loading results…" />;

  return (
    <>
      <AdminPageHeader
        title={isTeacher ? `Class Results — ${classLevel}` : 'My Results'}
        description={
          isTeacher
            ? 'Review the class results for each term and open any student report card.'
            : 'Your signed-in student account can view its report card without a result PIN. A valid PIN is still required on the public Results Checker page.'
        }
      />
      {error && <Alert tone="error" title="Could not load results">{error}</Alert>}

      <div className="admin-toolbar">
        <div className="admin-toolbar__filters">
          <select value={session} onChange={(event) => setSession(event.target.value)} aria-label="Filter by session">
            {availableSessions.map((item) => (
              <option key={item} value={item}>{item === 'all' ? 'All sessions' : item}</option>
            ))}
          </select>
          <select value={term} onChange={(event) => setTerm(event.target.value)} aria-label="Filter by term">
            {availableTerms.map((item) => (
              <option key={item} value={item}>{item === 'all' ? 'All terms' : item}</option>
            ))}
          </select>
          {isTeacher && <span className="admin-toolbar__count">{teacherStudents.length} students</span>}
        </div>
      </div>

      {isTeacher ? (
        teacherStudents.length === 0 ? (
          <div className="admin-card">
            <AdminEmpty icon={<Award size={28} />} title="No class results found" text="No result rows match this class, session and term." />
          </div>
        ) : (
          <div className="admin-card">
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Admission No</th>
                    <th>Session / Term</th>
                    <th>Subjects</th>
                    <th>Average</th>
                    <th><span className="sr-only">Report card</span></th>
                  </tr>
                </thead>
                <tbody>
                  {teacherStudents.map((student) => (
                    <tr key={`${student.admission}-${student.session}-${student.term}`}>
                      <td><strong>{student.name}</strong></td>
                      <td>{student.admission}</td>
                      <td>{student.session}<span>{student.term}</span></td>
                      <td>{student.rows.length}</td>
                      <td><strong>{student.average.toFixed(1)}%</strong></td>
                      <td>
                        <button
                          type="button"
                          className="admin-icon-btn"
                          title="Open report card"
                          aria-label={`Open report card for ${student.name}`}
                          onClick={() => {
                            const card = cardFor(student.admission, classLevel, student.session, student.term);
                            if (card) setPreview(card);
                          }}
                        >
                          <Printer size={16} aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="admin-table-note">Class teachers can enter results from the admin console. School administrators manage final score entry and bulk report cards.</p>
          </div>
        )
      ) : studentCard ? (
        <div className="portal-report-wrap">
          <ReportCard data={studentCard} />
        </div>
      ) : (
        <div className="admin-card">
          <AdminEmpty
            icon={<Award size={28} />}
            title="No results found yet"
            text={admission ? 'No result rows were found for your admission number, session and term.' : 'Your account is not linked to an admission number yet. Contact the school office.'}
          />
        </div>
      )}

      {preview && (
        <section id="portal-report-preview" className="admin-report-preview">
          <ReportCard data={preview} onClose={() => setPreview(null)} />
        </section>
      )}
    </>
  );
}
