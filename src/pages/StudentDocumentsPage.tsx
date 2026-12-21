import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, CheckSquare, FileText, Mail, Printer } from 'lucide-react';
import { PageHero } from '../components/PageHero';
import {
  AdmissionFormDoc,
  AdmissionLetterDoc,
  ResumptionChecklistDoc,
} from '../components/SchoolDocuments';
import { Seo } from '../components/Seo';
import { useAuth } from '../context/AuthContext';
import { useSiteData } from '../context/DataContext';
import { fetchStudentRecords } from '../lib/schoolApi';
import { CURRENT_SESSION, SCHOOL_CLASSES, type StudentRecord } from '../types';

export function StudentDocumentsPage({ embedded = false }: { embedded?: boolean }) {
  const { content } = useSiteData();
  const { user } = useAuth();
  const [tab, setTab] = useState<'resumption' | 'form' | 'letter'>('resumption');
  const [selectedClass, setSelectedClass] = useState(user?.classLevel || 'JSS 1A');
  const [myStudent, setMyStudent] = useState<StudentRecord | null>(null);

  useEffect(() => {
    if (!user?.admissionNumber) return;
    let active = true;
    void fetchStudentRecords()
      .then((rows) => {
        if (!active) return;
        const match = rows.find(
          (s) => s.admission_number.toUpperCase() === (user.admissionNumber || '').toUpperCase(),
        );
        if (match) {
          setMyStudent(match);
          if (match.class_level) setSelectedClass(match.class_level);
        }
      })
      .catch(() => {
        // Non-admins may not list all student rows; fall back cleanly to profile fields.
      });
    return () => {
      active = false;
    };
  }, [user?.admissionNumber]);

  const previewStudent: StudentRecord = myStudent ?? {
    id: 'preview',
    admission_number: user?.admissionNumber || `FIMS/${selectedClass.replace(/\s+/g, '').toUpperCase()}/${new Date().getFullYear()}/0001`,
    full_name: user?.fullName || 'Sample Admitted Student',
    date_of_birth: null,
    gender: '',
    class_level: selectedClass,
    parent_name: 'Parent / Guardian',
    phone: '',
    email: user?.email || '',
    passport_path: '',
    passport_url: '',
    birth_cert_path: '',
    prev_report_path: '',
    transfer_cert_path: '',
    payment_proof_path: '',
    admission_id: null,
    profile_id: user?.id || null,
    status: 'active',
    created_at: new Date().toISOString(),
  };

  return (
    <>
      {!embedded && (
        <>
          <Seo
            title="Student Documents & Resumption Pack"
            description={`Download printable Admission Form, Admission Letter, automatic Items to Resume With & Learning Materials checklist, and WAEC/BECE registration for ${content.school.name}.`}
          />
          <PageHero
            title="Forms, Letters & Resumption Pack"
            subtitle="Print the official Admission Form, preview your Admission Offer Letter, generate your class-specific Items to Resume With & Learning Materials checklist, or register for WAEC SSCE & BECE."
            image={content.banners.admissions}
            crumb="Student Documents"
          />
        </>
      )}

      <section className={embedded ? '' : 'section'}>
        <div className={embedded ? '' : 'container'}>
          <div className="doc-tab-bar no-print" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'resumption'}
              className={`btn ${tab === 'resumption' ? 'btn--navy' : 'btn--outline-navy'}`}
              onClick={() => setTab('resumption')}
            >
              <CheckSquare size={17} aria-hidden="true" />
              Resumption Items & Materials
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'form'}
              className={`btn ${tab === 'form' ? 'btn--navy' : 'btn--outline-navy'}`}
              onClick={() => setTab('form')}
            >
              <FileText size={17} aria-hidden="true" />
              Admission Form
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'letter'}
              className={`btn ${tab === 'letter' ? 'btn--navy' : 'btn--outline-navy'}`}
              onClick={() => setTab('letter')}
            >
              <Mail size={17} aria-hidden="true" />
              Admission Letter
            </button>
            <Link to="/exam-registration" className="btn btn--gold">
              <Award size={17} aria-hidden="true" />
              WAEC / BECE Registration
            </Link>
          </div>

          <div className="doc-toolbar no-print">
            <div className="field" style={{ maxWidth: 280 }}>
              <label htmlFor="doc-class-select">Select Class Level</label>
              <select
                id="doc-class-select"
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
              >
                {SCHOOL_CLASSES.map((cls) => (
                  <option key={cls} value={cls}>{cls}</option>
                ))}
              </select>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <button type="button" className="btn btn--navy" onClick={() => window.print()}>
                <Printer size={17} aria-hidden="true" /> Print / Save as PDF
              </button>
              <Link to="/admissions#enquiry" className="btn btn--outline-navy">
                Apply Online with PIN
              </Link>
            </div>
          </div>

          {!myStudent && tab === 'letter' && (
            <p className="no-print" style={{ marginBottom: 14, color: '#334155', fontSize: '0.92rem' }}>
              Showing preview letter for <strong>{selectedClass}</strong> ({CURRENT_SESSION}). Approved students automatically receive their personalized official letter with passport photo and admission number from the Admin Students page.
            </p>
          )}

          <div className="doc-preview-frame">
            {tab === 'resumption' && (
              <ResumptionChecklistDoc
                classLevel={selectedClass}
                studentName={myStudent?.full_name || user?.fullName}
              />
            )}
            {tab === 'form' && (
              <AdmissionFormDoc
                student={myStudent ? myStudent : user?.role === 'student' ? previewStudent : { class_level: selectedClass }}
              />
            )}
            {tab === 'letter' && <AdmissionLetterDoc student={previewStudent} />}
          </div>
        </div>
      </section>
    </>
  );
}
