import { useCallback, useEffect, useState } from 'react';
import { CalendarCheck } from 'lucide-react';
import { Alert } from '../components/Alert';
import { AttendanceManager } from '../components/AttendanceManager';
import { useAuth } from '../context/AuthContext';
import { attendanceForStudent, attendanceLabel, attendanceSummary } from '../lib/attendance';
import { fetchAttendance } from '../lib/schoolApi';
import { formatDate, getErrorMessage } from '../lib/utils';import { useRealtimeTables } from '../lib/useRealtime';

import type { AttendanceRecord } from '../types';
import { AdminEmpty, AdminLoading, AdminPageHeader } from '../admin/AdminUi';

export function PortalAttendancePage() {
  const { user } = useAuth();
  const isTeacher = user?.role === 'teacher';
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (silent = false) => {
    if (!user || isTeacher) return;
    if (!silent) setLoading(true);
    setError(null);
    try {
      setRecords(await fetchAttendance());
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }, [user, isTeacher]);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeTables(['attendance'], () => {
    void load(true);
  }, { enabled: !isTeacher });

  if (isTeacher) {
    return (
      <>
        <AdminPageHeader
          title="Class Attendance"
          description={`Take the daily register for ${user?.classLevel ?? 'your class'}. Select a date, mark each student and save.`}
        />
        <AttendanceManager
          userId={user?.id ?? ''}
          userName={user?.fullName ?? 'Teacher'}
          fixedClass={user?.classLevel ?? 'JSS 2A'}
        />
      </>
    );
  }

  const own = attendanceForStudent(records, user?.admissionNumber ?? '');
  const summary = attendanceSummary(own);

  return (
    <>
      <AdminPageHeader
        title="My Attendance"
        description={`Attendance records for ${user?.fullName ?? 'you'}${user?.admissionNumber ? ` · ${user.admissionNumber}` : ''}.`}
      />
      {error && <Alert tone="error" title="Could not load attendance">{error}</Alert>}
      {!user?.admissionNumber && (
        <Alert tone="info" title="Admission number missing">
          Your account is not linked to an admission number yet. Ask the school office to update your student profile.
        </Alert>
      )}
      {loading ? (
        <AdminLoading label="Loading your attendance…" />
      ) : (
        <>
          <div className="admin-stats-grid">
            <div className="admin-stat admin-stat--green">
              <span className="admin-stat__icon" aria-hidden="true"><CalendarCheck size={20} /></span>
              <strong className="admin-stat__value">{summary.present}</strong>
              <span className="admin-stat__label">Days Present</span>
            </div>
            <div className="admin-stat admin-stat--gold">
              <span className="admin-stat__icon" aria-hidden="true"><CalendarCheck size={20} /></span>
              <strong className="admin-stat__value">{summary.late}</strong>
              <span className="admin-stat__label">Days Late</span>
            </div>
            <div className="admin-stat admin-stat--navy">
              <span className="admin-stat__icon" aria-hidden="true"><CalendarCheck size={20} /></span>
              <strong className="admin-stat__value">{summary.absent}</strong>
              <span className="admin-stat__label">Days Absent</span>
            </div>
            <div className="admin-stat admin-stat--blue">
              <span className="admin-stat__icon" aria-hidden="true"><CalendarCheck size={20} /></span>
              <strong className="admin-stat__value">{summary.total ? `${summary.rate}%` : '—'}</strong>
              <span className="admin-stat__label">Attendance Rate</span>
            </div>
          </div>
          {own.length === 0 ? (
            <div className="admin-card">
              <AdminEmpty icon={<CalendarCheck size={28} />} title="No attendance records yet" text="Your class teacher will mark attendance during the school day." />
            </div>
          ) : (
            <div className="admin-card">
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Class</th>
                      <th>Status</th>
                      <th>Marked By</th>
                    </tr>
                  </thead>
                  <tbody>
                    {own.map((record) => (
                      <tr key={record.id}>
                        <td><strong>{formatDate(record.date)}</strong></td>
                        <td>{record.class_level}</td>
                        <td><span className={`attendance-pill attendance-pill--${record.status}`}>{attendanceLabel(record.status)}</span></td>
                        <td>{record.marked_by || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
}
