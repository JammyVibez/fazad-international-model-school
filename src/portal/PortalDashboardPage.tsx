import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  CalendarCheck,
  ClipboardCheck,
  CreditCard,
  FileText,
  GraduationCap,
  Mail,
  Users,
} from 'lucide-react';
import { Alert } from '../components/Alert';
import { useAuth } from '../context/AuthContext';
import { attendanceForStudent, attendanceSummary, normalizeAdmission } from '../lib/attendance';
import { computeCompensation, formatNaira } from '../lib/careerFramework';
import { buildReportCard, resultTotal } from '../lib/results';
import {
  fetchAssignments,
  fetchAttendance,
  fetchDirectMessages,
  fetchMyTeacherProfile,
  fetchResults,
  fetchStudents,
} from '../lib/schoolApi';
import { formatDate, getErrorMessage, todayISO } from '../lib/utils';import { useRealtimeTables } from '../lib/useRealtime';

import type { Assignment, AttendanceRecord, DirectMessage, ResultRow, StudentSummary, TeacherRecord } from '../types';
import { AdminLoading, AdminPageHeader } from '../admin/AdminUi';

export function PortalDashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [students, setStudents] = useState<StudentSummary[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [results, setResults] = useState<ResultRow[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [teacherProfile, setTeacherProfile] = useState<TeacherRecord | null>(null);

  const load = useCallback(async (silent = false) => {
    if (!user) return;
    if (!silent) setLoading(true);
    setError(null);
    try {
      const [nextStudents, nextAttendance, nextResults, nextAssignments, nextMessages, nextTeacher] = await Promise.all([
        fetchStudents(),
        fetchAttendance(),
        fetchResults(),
        fetchAssignments(),
        fetchDirectMessages(user.id),
        user.role === 'teacher' ? fetchMyTeacherProfile().catch(() => null) : Promise.resolve(null),
      ]);
      setStudents(nextStudents);
      setAttendance(nextAttendance);
      setResults(nextResults);
      setAssignments(nextAssignments);
      setMessages(nextMessages);
      setTeacherProfile(nextTeacher);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeTables(['results', 'attendance', 'assignments', 'direct_messages'], () => {
    void load(true);
  });

  const isTeacher = user?.role === 'teacher';
  const classLevel = user?.classLevel ?? (isTeacher ? students[0]?.class_level ?? 'JSS 2A' : '');
  const admission = user?.admissionNumber ?? '';

  const teacherStats = useMemo(() => {
    const classStudents = students.filter((student) => student.class_level === classLevel);
    const today = attendance.filter((row) => row.date === todayISO() && row.class_level === classLevel);
    const present = today.filter((row) => row.status === 'present' || row.status === 'late').length;
    return {
      students: classStudents.length,
      todayMarked: today.length,
      todayPresent: present,
      assignments: assignments.filter((item) => item.class_level === classLevel || item.class_level === 'All Classes').length,
    };
  }, [students, attendance, assignments, classLevel]);

  const studentStats = useMemo(() => {
    const ownRows = results.filter((row) => normalizeAdmission(row.admission_number) === normalizeAdmission(admission));
    const latest = ownRows[0];
    const termRows = latest
      ? ownRows.filter((row) => row.session === latest.session && row.term === latest.term)
      : [];
    const classRows = latest
      ? results.filter((row) => row.class_level === latest.class_level && row.session === latest.session && row.term === latest.term)
      : [];
    const card = buildReportCard(termRows, classRows);
    const ownAttendance = attendanceSummary(attendanceForStudent(attendance, admission));
    const total = termRows.reduce((sum, row) => sum + resultTotal(row), 0);
    return {
      card,
      average: termRows.length ? total / termRows.length : 0,
      attendance: ownAttendance,
      assignments: assignments.filter((item) => item.class_level === classLevel || item.class_level === 'All Classes').length,
    };
  }, [results, attendance, assignments, admission, classLevel]);

  const unread = messages.filter((message) => message.recipient_id === user?.id && !message.is_read).length;

  if (loading) return <AdminLoading label="Loading your dashboard…" />;

  return (
    <>
      <AdminPageHeader
        title={`Welcome, ${user?.fullName?.split(' ')[0] ?? 'there'}`}
        description={
          isTeacher
            ? `Your class dashboard for ${classLevel}. Check attendance, results, assignments and messages.`
            : `Your student dashboard${admission ? ` · ${admission}` : ''}. View results, attendance, assignments and your ID card.`
        }
      />
      {error && <Alert tone="error" title="Could not load dashboard">{error}</Alert>}

      {isTeacher ? (
        <div className="admin-stats-grid">
          <div className="admin-stat admin-stat--navy">
            <span className="admin-stat__icon" aria-hidden="true"><Users size={20} /></span>
            <strong className="admin-stat__value">{String(teacherStats.students).padStart(2, '0')}</strong>
            <span className="admin-stat__label">Students in {classLevel}</span>
          </div>
          <div className="admin-stat admin-stat--green">
            <span className="admin-stat__icon" aria-hidden="true"><CalendarCheck size={20} /></span>
            <strong className="admin-stat__value">{teacherStats.todayMarked ? `${teacherStats.todayPresent}/${teacherStats.todayMarked}` : '—'}</strong>
            <span className="admin-stat__label">Present Today</span>
          </div>
          <div className="admin-stat admin-stat--blue">
            <span className="admin-stat__icon" aria-hidden="true"><BookOpenCheck size={20} /></span>
            <strong className="admin-stat__value">{String(teacherStats.assignments).padStart(2, '0')}</strong>
            <span className="admin-stat__label">Class Assignments</span>
          </div>
          <div className="admin-stat admin-stat--gold">
            <span className="admin-stat__icon" aria-hidden="true"><Mail size={20} /></span>
            <strong className="admin-stat__value">{String(unread).padStart(2, '0')}</strong>
            <span className="admin-stat__label">Unread Messages</span>
          </div>
        </div>
      ) : (
        <div className="admin-stats-grid">
          <div className="admin-stat admin-stat--gold">
            <span className="admin-stat__icon" aria-hidden="true"><ClipboardCheck size={20} /></span>
            <strong className="admin-stat__value">{studentStats.card ? `${studentStats.average.toFixed(1)}%` : '—'}</strong>
            <span className="admin-stat__label">Latest Term Average</span>
          </div>
          <div className="admin-stat admin-stat--green">
            <span className="admin-stat__icon" aria-hidden="true"><CalendarCheck size={20} /></span>
            <strong className="admin-stat__value">{studentStats.attendance.total ? `${studentStats.attendance.rate}%` : '—'}</strong>
            <span className="admin-stat__label">Attendance Rate</span>
          </div>
          <div className="admin-stat admin-stat--blue">
            <span className="admin-stat__icon" aria-hidden="true"><BookOpenCheck size={20} /></span>
            <strong className="admin-stat__value">{String(studentStats.assignments).padStart(2, '0')}</strong>
            <span className="admin-stat__label">Assignments</span>
          </div>
          <div className="admin-stat admin-stat--navy">
            <span className="admin-stat__icon" aria-hidden="true"><Mail size={20} /></span>
            <strong className="admin-stat__value">{String(unread).padStart(2, '0')}</strong>
            <span className="admin-stat__label">Unread Messages</span>
          </div>
        </div>
      )}

      {isTeacher && teacherProfile && (
        <div className="admin-card" style={{ marginBottom: 20 }}>
          <div className="admin-card__head" style={{ flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h2>Career Grade & Staff Status</h2>
              <p>
                Staff ID: {teacherProfile.staff_id} · Level {teacherProfile.career_level}:{' '}
                {computeCompensation(teacherProfile.career_level, teacherProfile.career_step, teacherProfile.duty_allowance).spec.title} (Step {teacherProfile.career_step}/4)
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Link to="/portal/career" className="btn btn--navy btn--sm">My Career Profile</Link>
              <Link to="/portal/workshop" className="btn btn--gold btn--sm">
                {teacherProfile.workshop_completed ? 'Workshop Passed ✓' : 'Complete Workshop'}
              </Link>
            </div>
          </div>
          <div className="admin-card__body">
            <div className="enquiry-detail-grid">
              <div><span>Duty Post</span><strong>{teacherProfile.duty_post || 'None'}</strong></div>
              <div><span>Duty Allowance</span><strong>{formatNaira(teacherProfile.duty_allowance)}/mo</strong></div>
              <div><span>Appraisal Score</span><strong>{teacherProfile.appraisal_score}%</strong></div>
              <div><span>Uniform Auto-Pay</span><strong style={{ textTransform: 'uppercase' }}>{teacherProfile.uniform_status} ({formatNaira(Math.max(0, teacherProfile.uniform_fee_amount - teacherProfile.uniform_paid_amount))} left)</strong></div>
            </div>
          </div>
        </div>
      )}

      <div className="portal-quick-grid">
        {(isTeacher
          ? [
              { to: '/portal/career', title: 'My Career & Letter', text: 'Level, Step, allowances, bank account & Appointment Letter.', Icon: GraduationCap },
              { to: '/portal/workshop', title: 'Staff Workshop Course', text: 'Complete the 6-module course & quiz before step increment.', Icon: Award },
              { to: '/portal/attendance', title: 'Mark Class Attendance', text: 'Take the daily register for your class.', Icon: CalendarCheck },
              { to: '/portal/results', title: 'Class Results', text: 'Review scores and print report cards.', Icon: ClipboardCheck },
              { to: '/portal/assignments', title: 'Assignments', text: 'Create and review class assignments.', Icon: BookOpenCheck },
              { to: '/portal/id-cards', title: 'Class ID Cards', text: 'Preview and print student ID cards.', Icon: CreditCard },
              { to: '/portal/messages', title: 'Messages', text: 'Talk with staff, students and parents.', Icon: Mail },
            ]
          : [
              { to: '/portal/documents', title: 'Forms & Resumption Pack', text: 'Admission Form, Letter & class resumption items checklist.', Icon: FileText },
              { to: '/exam-registration', title: 'WAEC / BECE Form', text: 'Register online for SSCE (SS 3) or BECE (JSS 3).', Icon: Award },
              { to: '/portal/results', title: 'My Results', text: 'View your termly report card.', Icon: ClipboardCheck },
              { to: '/portal/attendance', title: 'My Attendance', text: 'See your present, late and absent days.', Icon: CalendarCheck },
              { to: '/portal/assignments', title: 'Assignments', text: 'Check your class tasks and due dates.', Icon: BookOpenCheck },
              { to: '/portal/id-cards', title: 'My ID Card', text: 'Preview and print your student ID card.', Icon: CreditCard },
              { to: '/portal/messages', title: 'Messages', text: 'Read and send school messages.', Icon: Mail },
            ]
        ).map((item) => (
          <Link key={item.to} to={item.to} className="portal-quick-card">
            <span className="portal-quick-card__icon" aria-hidden="true"><item.Icon size={22} /></span>
            <strong>{item.title}</strong>
            <p>{item.text}</p>
            <span className="portal-quick-card__link">Open <ArrowRight size={15} aria-hidden="true" /></span>
          </Link>
        ))}
      </div>

      {!isTeacher && !studentStats.card && (
        <Alert tone="info" title="No results found yet">
          Your result records will appear here when the school publishes them. Check that your account is linked to your admission number.
        </Alert>
      )}

      {!isTeacher && studentStats.card && (
        <div className="admin-card">
          <div className="admin-card__head">
            <div>
              <h2>Latest Result Summary</h2>
              <p>{studentStats.card.session} · {studentStats.card.term} · {studentStats.card.className}</p>
            </div>
          </div>
          <div className="admin-card__body">
            <div className="enquiry-detail-grid">
              <div><span>Average Score</span><strong>{studentStats.card.average.toFixed(2)}%</strong></div>
              <div><span>Grade</span><strong>{studentStats.card.overallGrade} · {studentStats.card.overallRemark}</strong></div>
              <div><span>Class Position</span><strong>{studentStats.card.classPosition}</strong></div>
              <div><span>Next Assignment Due</span><strong>{assignments[0] ? formatDate(assignments[0].due_date) : '—'}</strong></div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
