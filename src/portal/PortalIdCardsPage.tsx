import { useCallback, useEffect, useState } from 'react';
import { CreditCard, Printer } from 'lucide-react';
import { Alert } from '../components/Alert';
import { IdCardPrintOverlay, StudentIdCard } from '../components/StudentIdCard';
import { IdCardManager } from '../components/IdCardManager';
import { useAuth } from '../context/AuthContext';
import { normalizeAdmission } from '../lib/attendance';
import { fetchStudents } from '../lib/schoolApi';
import { getErrorMessage } from '../lib/utils';import { useRealtimeTables } from '../lib/useRealtime';

import type { StudentSummary } from '../types';
import { AdminEmpty, AdminLoading, AdminPageHeader } from '../admin/AdminUi';

export function PortalIdCardsPage() {
  const { user } = useAuth();
  const isTeacher = user?.role === 'teacher';
  const [students, setStudents] = useState<StudentSummary[]>([]);
  const [loading, setLoading] = useState(!isTeacher);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (isTeacher) return;
    if (!silent) setLoading(true);
    setError(null);
    try {
      setStudents(await fetchStudents());
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }, [isTeacher]);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeTables(['results'], () => {
    void load(true);
  }, { enabled: !isTeacher });

  if (isTeacher) {
    return (
      <>
        <AdminPageHeader
          title="Class ID Cards"
          description={`Preview and print student ID cards for ${user?.classLevel ?? 'your class'}. Select students or print the whole class.`}
        />
        <IdCardManager fixedClass={user?.classLevel ?? 'JSS 2A'} />
      </>
    );
  }

  const own = students.find(
    (student) => normalizeAdmission(student.admission_number) === normalizeAdmission(user?.admissionNumber ?? ''),
  );

  return (
    <>
      <AdminPageHeader
        title="My ID Card"
        description="This is your official school ID card. Print it at CR80 card size or save it as a PDF for your records."
      />
      {error && <Alert tone="error" title="Could not load your ID card">{error}</Alert>}
      {loading ? (
        <AdminLoading label="Loading your ID card…" />
      ) : own ? (
        <div className="portal-id-preview">
          <StudentIdCard student={own} />
          <div className="portal-id-preview__actions">
            <button type="button" className="btn btn--navy" onClick={() => setPreview(true)}>
              <Printer size={17} aria-hidden="true" />
              Print ID Card
            </button>
            <p>Keep your card safe and show it at the school gate and library.</p>
          </div>
        </div>
      ) : (
        <div className="admin-card">
          <AdminEmpty
            icon={<CreditCard size={28} />}
            title="ID card not available yet"
            text={user?.admissionNumber ? 'No student record matches your admission number yet.' : 'Your account is not linked to an admission number yet. Contact the school office.'}
          />
        </div>
      )}
      {preview && own && <IdCardPrintOverlay students={[own]} onClose={() => setPreview(false)} />}
    </>
  );
}
