import { AttendanceManager } from '../components/AttendanceManager';
import { useAuth } from '../context/AuthContext';
import { AdminPageHeader } from './AdminUi';

export function AdminAttendancePage() {
  const { user } = useAuth();
  return (
    <>
      <AdminPageHeader
        title="Attendance"
        description="Mark daily attendance by class and date. Teachers can also mark attendance for their own class from the teacher portal."
      />
      <AttendanceManager
        userId={user?.id ?? ''}
        userName={user?.fullName ?? 'Administrator'}
      />
    </>
  );
}
