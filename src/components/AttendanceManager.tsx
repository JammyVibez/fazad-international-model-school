import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarCheck, Save, Users } from 'lucide-react';
import { Alert } from './Alert';
import { Spinner } from './Spinner';
import {
  attendanceSummary,
  attendanceForStudent,
  normalizeAdmission,
} from '../lib/attendance';
import { fetchAttendance, fetchStudents, saveAttendance } from '../lib/schoolApi';
import { getErrorMessage, todayISO } from '../lib/utils';import { useRealtimeTables } from '../lib/useRealtime';

import {
  ATTENDANCE_STATUSES,
  type AttendanceRecord,
  type AttendanceStatus,
  type StudentSummary,
} from '../types';
import { AdminEmpty, AdminLoading } from '../admin/AdminUi';

export function AttendanceManager({
  userId,
  userName,
  fixedClass,
}: {
  userId: string;
  userName: string;
  fixedClass?: string;
}) {
  const [students, setStudents] = useState<StudentSummary[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [selectedClass, setSelectedClass] = useState(fixedClass ?? '');
  const [date, setDate] = useState(todayISO());
  const [statuses, setStatuses] = useState<Record<string, AttendanceStatus>>({});

  const load = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
    setError(null);
    try {
      const [nextStudents, nextRecords] = await Promise.all([fetchStudents(), fetchAttendance()]);
      setStudents(nextStudents);
      setRecords(nextRecords);
      setSelectedClass((current) => fixedClass ?? (current || nextStudents[0]?.class_level || ''));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }, [fixedClass]);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeTables(['results', 'attendance'], () => {
    void load(true);
  });

  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => setSuccess(null), 4500);
    return () => window.clearTimeout(timer);
  }, [success]);

  const classes = useMemo(() => Array.from(new Set(students.map((student) => student.class_level))).sort(), [students]);
  const activeClass = fixedClass ?? selectedClass;
  const classStudents = useMemo(
    () => students.filter((student) => student.class_level === activeClass),
    [students, activeClass],
  );

  useEffect(() => {
    const next: Record<string, AttendanceStatus> = {};
    for (const student of classStudents) {
      const record = records.find(
        (row) =>
          normalizeAdmission(row.admission_number) === normalizeAdmission(student.admission_number) &&
          row.date === date,
      );
      next[student.admission_number] = record?.status ?? 'present';
    }
    setStatuses(next);
  }, [classStudents, records, date]);

  const summary = useMemo(() => {
    const rows = classStudents.map((student) => ({
      admission_number: student.admission_number,
      student_name: student.student_name,
      class_level: student.class_level,
      date,
      status: statuses[student.admission_number] ?? 'present',
      marked_by: userName,
    }));
    return attendanceSummary(rows.map((row, index) => ({ ...row, id: `draft-${index}`, marked_by: userName })));
  }, [classStudents, date, statuses, userName]);

  const existingForDate = classStudents.filter((student) =>
    records.some(
      (row) =>
        normalizeAdmission(row.admission_number) === normalizeAdmission(student.admission_number) &&
        row.date === date,
    ),
  ).length;

  const handleSave = async () => {
    if (classStudents.length === 0) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await saveAttendance(
        classStudents.map((student) => ({
          admission_number: student.admission_number,
          student_name: student.student_name,
          class_level: student.class_level,
          date,
          status: statuses[student.admission_number] ?? 'present',
          marked_by: userName,
        })),
      );
      await load();
      setSuccess(`Attendance saved for ${activeClass} on ${date}.`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const studentHistory = (admissionNumber: string) =>
    attendanceSummary(attendanceForStudent(records, admissionNumber));

  if (loading) return <AdminLoading label="Loading attendance…" />;

  return (
    <div className="attendance-manager">
      {error && <Alert tone="error" title="Attendance error">{error}</Alert>}
      {success && <Alert tone="success" onDismiss={() => setSuccess(null)}>{success}</Alert>}

      <div className="attendance-toolbar admin-card">
        <div className="attendance-toolbar__field">
          <label htmlFor="attendance-date">Date</label>
          <input id="attendance-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        </div>
        {!fixedClass && (
          <div className="attendance-toolbar__field">
            <label htmlFor="attendance-class">Class</label>
            <select id="attendance-class" value={activeClass} onChange={(event) => setSelectedClass(event.target.value)}>
              {classes.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </div>
        )}
        <div className="attendance-toolbar__summary">
          <span>Present <strong>{summary.present}</strong></span>
          <span>Late <strong>{summary.late}</strong></span>
          <span>Absent <strong>{summary.absent}</strong></span>
          <span>Saved <strong>{existingForDate}/{classStudents.length}</strong></span>
        </div>
        <button type="button" className="btn btn--gold" onClick={() => void handleSave()} disabled={saving || classStudents.length === 0}>
          {saving ? <Spinner /> : <Save size={17} aria-hidden="true" />}
          {saving ? 'Saving…' : 'Save Attendance'}
        </button>
      </div>

      {classStudents.length === 0 ? (
        <div className="admin-card">
          <AdminEmpty
            icon={<Users size={28} />}
            title="No students in this class"
            text="Students appear here when result records exist for their class."
          />
        </div>
      ) : (
        <div className="admin-card">
          <div className="admin-table-wrap">
            <table className="admin-table attendance-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Admission No</th>
                  <th>Status for {date}</th>
                  <th>Term Attendance</th>
                </tr>
              </thead>
              <tbody>
                {classStudents.map((student) => {
                  const status = statuses[student.admission_number] ?? 'present';
                  const history = studentHistory(student.admission_number);
                  return (
                    <tr key={student.admission_number}>
                      <td><strong>{student.student_name}</strong><span>{student.class_level}</span></td>
                      <td>{student.admission_number}</td>
                      <td>
                        <div className="attendance-options" role="group" aria-label={`Attendance for ${student.student_name}`}>
                          {ATTENDANCE_STATUSES.map((option) => (
                            <button
                              key={option}
                              type="button"
                              className={`attendance-option attendance-option--${option} ${status === option ? 'is-active' : ''}`}
                              aria-pressed={status === option}
                              onClick={() => setStatuses((current) => ({ ...current, [student.admission_number]: option }))}
                            >
                              {option.charAt(0).toUpperCase() + option.slice(1)}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td>
                        <span className="attendance-rate">
                          <CalendarCheck size={15} aria-hidden="true" />
                          {history.total ? `${history.rate}% (${history.present}P · ${history.late}L · ${history.absent}A)` : 'No records'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="admin-table-note">
            New students default to present. Choose a status for each student, then select Save Attendance. Existing records for the same date are updated.
          </p>
        </div>
      )}
      <p className="attendance-marked-by">Marked by {userName} · Account {userId}</p>
    </div>
  );
}
