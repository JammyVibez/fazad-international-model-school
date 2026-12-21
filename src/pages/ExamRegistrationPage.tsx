import { useState, type FormEvent } from 'react';
import { Award, CheckCircle2, FileText, Printer, Search, Upload } from 'lucide-react';
import { Alert } from '../components/Alert';
import { PageHero } from '../components/PageHero';
import { DocumentPrintModal, WaecSlipDoc } from '../components/SchoolDocuments';
import { Seo } from '../components/Seo';
import { useSiteData } from '../context/DataContext';
import { BECE_CORE, BECE_ELECTIVES, WAEC_SSCE_CORE, WAEC_SSCE_ELECTIVES } from '../lib/resumptionItems';
import { lookupWaecStatus, submitWaecRegistration, uploadStudentPassport } from '../lib/schoolApi';
import { formatDate, getErrorMessage } from '../lib/utils';
import {
  CURRENT_SESSION,
  SESSIONS,
  type WaecExamType,
  type WaecRegistration,
  type WaecStatusLookup,
} from '../types';

export function ExamRegistrationPage() {
  const { content } = useSiteData();
  const [tab, setTab] = useState<'register' | 'status'>('register');
  const [examType, setExamType] = useState<WaecExamType>('SSCE');
  const [studentName, setStudentName] = useState('');
  const [admissionNumber, setAdmissionNumber] = useState('');
  const [classLevel, setClassLevel] = useState('SS 3A');
  const [examSession, setExamSession] = useState(CURRENT_SESSION);
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female'>('Male');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [stateOfOrigin, setStateOfOrigin] = useState('');
  const [lga, setLga] = useState('');
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [electives, setElectives] = useState<string[]>(['Physics', 'Chemistry', 'Biology', 'Economics', 'Agricultural Science']);
  const [passportFile, setPassportFile] = useState<File | null>(null);
  const [passportPreview, setPassportPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedSlip, setSubmittedSlip] = useState<WaecRegistration | null>(null);
  const [printOpen, setPrintOpen] = useState(false);

  // Status lookup
  const [lookupRef, setLookupRef] = useState('');
  const [lookupPhone, setLookupPhone] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupResult, setLookupResult] = useState<WaecStatusLookup | null>(null);

  const coreSubjects = examType === 'SSCE' ? WAEC_SSCE_CORE : BECE_CORE;
  const availableElectives = examType === 'SSCE' ? WAEC_SSCE_ELECTIVES : BECE_ELECTIVES;
  const allSubjects = [...coreSubjects, ...electives];

  const handleExamTypeChange = (next: WaecExamType) => {
    setExamType(next);
    setClassLevel(next === 'SSCE' ? 'SS 3A' : 'JSS 3A');
    setElectives(
      next === 'SSCE'
        ? ['Physics', 'Chemistry', 'Biology', 'Economics', 'Agricultural Science']
        : ['Cultural & Creative Arts', 'CRS'],
    );
    setError(null);
  };

  const toggleElective = (subject: string) => {
    setElectives((prev) => {
      if (prev.includes(subject)) return prev.filter((s) => s !== subject);
      const maxTotal = examType === 'SSCE' ? 9 : 10;
      if (coreSubjects.length + prev.length >= maxTotal) {
        setError(`You can select up to ${maxTotal} subjects total for ${examType}.`);
        return prev;
      }
      setError(null);
      return [...prev, subject];
    });
  };

  const handlePassportChange = (file: File | null) => {
    setPassportFile(file);
    if (!file) {
      setPassportPreview(null);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setPassportPreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!passportFile) {
      setError('Please upload a clear white-background passport photograph.');
      return;
    }
    if (examType === 'SSCE' && allSubjects.length < 8) {
      setError('WAEC SSCE requires at least 8 subjects (4 core + 4–5 electives).');
      return;
    }
    if (examType === 'BECE' && allSubjects.length < 8) {
      setError('BECE requires at least 8 subjects (7 core + 1–3 electives).');
      return;
    }

    setSubmitting(true);
    try {
      const uploaded = await uploadStudentPassport(passportFile);
      const res = await submitWaecRegistration({
        exam_type: examType,
        student_name: studentName.trim(),
        admission_number: admissionNumber.trim().toUpperCase(),
        class_level: classLevel,
        exam_session: examSession,
        date_of_birth: dob,
        gender,
        phone: phone.trim(),
        email: email.trim().toLowerCase(),
        state_of_origin: stateOfOrigin.trim(),
        lga: lga.trim(),
        parent_name: parentName.trim(),
        parent_phone: parentPhone.trim(),
        passport_path: uploaded.path,
        passport_url: uploaded.url,
        subjects: allSubjects,
      });

      setSubmittedSlip({
        id: res.id,
        reference: res.reference,
        exam_type: examType,
        student_name: studentName.trim(),
        admission_number: admissionNumber.trim().toUpperCase(),
        class_level: classLevel,
        exam_session: examSession,
        date_of_birth: dob,
        gender,
        phone: phone.trim(),
        email: email.trim().toLowerCase(),
        state_of_origin: stateOfOrigin.trim(),
        lga: lga.trim(),
        parent_name: parentName.trim(),
        parent_phone: parentPhone.trim(),
        passport_path: uploaded.path,
        passport_url: uploaded.url,
        subjects: allSubjects,
        status: 'pending',
        admin_note: '',
        created_at: new Date().toISOString(),
      });
      setPrintOpen(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e: FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    setLookupResult(null);
    setLookupLoading(true);
    try {
      const data = await lookupWaecStatus(lookupRef, lookupPhone);
      setLookupResult(data);
    } catch (err) {
      setLookupError(getErrorMessage(err));
    } finally {
      setLookupLoading(false);
    }
  };

  return (
    <>
      <Seo
        title="WAEC SSCE & BECE Registration"
        description={`Online WAEC SSCE and BECE examination registration portal for ${content.school.name}.`}
      />
      <PageHero
        title="WAEC SSCE & BECE Registration"
        subtitle="Register candidates online for Senior Secondary WAEC (SSCE) or Junior Secondary BECE, upload passport photos, select subjects, and print the official registration slip."
        image={content.banners.academics}
        crumb="WAEC & BECE"
      />

      <section className="section">
        <div className="container">
          <div className="doc-tab-bar" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'register'}
              className={`btn ${tab === 'register' ? 'btn--navy' : 'btn--outline-navy'}`}
              onClick={() => setTab('register')}
            >
              <FileText size={17} aria-hidden="true" />
              Register Candidate
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'status'}
              className={`btn ${tab === 'status' ? 'btn--navy' : 'btn--outline-navy'}`}
              onClick={() => setTab('status')}
            >
              <Search size={17} aria-hidden="true" />
              Check Registration Status
            </button>
          </div>

          {tab === 'status' ? (
            <div className="form-card" style={{ maxWidth: 680, marginInline: 'auto' }}>
              <h2 className="form-card__title">Track Your Registration</h2>
              <p className="form-card__intro">Enter your registration reference (e.g. FZ-SSCE-2026-XXXXXX) and registered phone number.</p>
              <form className="form" onSubmit={(e) => void handleLookup(e)}>
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="waec-ref">Registration Reference</label>
                    <input
                      id="waec-ref"
                      required
                      value={lookupRef}
                      onChange={(e) => setLookupRef(e.target.value.toUpperCase())}
                      placeholder="FZ-SSCE-2026-XXXXXX"
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="waec-phone">Phone Number</label>
                    <input
                      id="waec-phone"
                      required
                      value={lookupPhone}
                      onChange={(e) => setLookupPhone(e.target.value)}
                      placeholder="080..."
                    />
                  </div>
                </div>
                {lookupError && <Alert tone="error" title="Not found">{lookupError}</Alert>}
                <button type="submit" className="btn btn--gold" disabled={lookupLoading}>
                  {lookupLoading ? 'Checking…' : 'Check Status'}
                </button>
              </form>

              {lookupResult && (
                <div className="status-result-card" style={{ marginTop: 24 }}>
                  <div className="enquiry-detail-grid">
                    <div><span>Reference</span><strong>{lookupResult.reference}</strong></div>
                    <div><span>Examination</span><strong>{lookupResult.exam_type === 'SSCE' ? 'WAEC SSCE' : 'BECE (Junior)'}</strong></div>
                    <div><span>Candidate</span><strong>{lookupResult.student_name}</strong></div>
                    <div><span>Status</span><strong style={{ textTransform: 'uppercase' }}>{lookupResult.status.replace(/_/g, ' ')}</strong></div>
                    <div><span>Class / Session</span><strong>{lookupResult.class_level} · {lookupResult.exam_session}</strong></div>
                    <div><span>Submitted</span><strong>{formatDate(lookupResult.created_at)}</strong></div>
                  </div>
                  <div style={{ marginTop: 14 }}>
                    <span className="field-label-small">Registered Subjects ({lookupResult.subjects.length}):</span>
                    <div className="doc-subjects-grid" style={{ marginTop: 6 }}>
                      {lookupResult.subjects.map((s) => (
                        <span className="doc-subject-chip" key={s}>{s}</span>
                      ))}
                    </div>
                  </div>
                  {lookupResult.admin_note && (
                    <Alert tone="info" title="Exam Office Note">{lookupResult.admin_note}</Alert>
                  )}
                </div>
              )}
            </div>
          ) : submittedSlip ? (
            <div className="form-card" style={{ maxWidth: 760, marginInline: 'auto', textAlign: 'center' }}>
              <CheckCircle2 size={46} style={{ color: '#0ea5e9', margin: '0 auto 12px' }} aria-hidden="true" />
              <h2 className="form-card__title">Registration Submitted Successfully</h2>
              <p className="form-card__intro">
                Your <strong>{submittedSlip.exam_type}</strong> reference code is{' '}
                <strong style={{ color: '#0f2957' }}>{submittedSlip.reference}</strong>. Keep this code to track approval
                status or reprint your slip.
              </p>
              <div className="flex-center-gap" style={{ marginTop: 20, justifyContent: 'center', display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <button type="button" className="btn btn--gold" onClick={() => setPrintOpen(true)}>
                  <Printer size={17} aria-hidden="true" /> View / Print Registration Slip
                </button>
                <button
                  type="button"
                  className="btn btn--outline-navy"
                  onClick={() => {
                    setSubmittedSlip(null);
                    setStudentName('');
                    setPassportFile(null);
                    setPassportPreview(null);
                  }}
                >
                  Register Another Candidate
                </button>
              </div>
            </div>
          ) : (
            <div className="form-card">
              <div className="exam-type-switcher" role="group" aria-label="Select examination type">
                <button
                  type="button"
                  className={`exam-type-card ${examType === 'SSCE' ? 'is-active' : ''}`}
                  onClick={() => handleExamTypeChange('SSCE')}
                >
                  <Award size={22} aria-hidden="true" />
                  <div>
                    <strong>WAEC SSCE (Senior)</strong>
                    <small>For SS 3 candidates · 4 core + 4–5 electives (max 9 subjects)</small>
                  </div>
                </button>
                <button
                  type="button"
                  className={`exam-type-card ${examType === 'BECE' ? 'is-active' : ''}`}
                  onClick={() => handleExamTypeChange('BECE')}
                >
                  <Award size={22} aria-hidden="true" />
                  <div>
                    <strong>BECE (Junior WAEC)</strong>
                    <small>For JSS 3 candidates · 7 core + 1–3 electives (max 10 subjects)</small>
                  </div>
                </button>
              </div>

              <form className="form" onSubmit={(e) => void handleSubmit(e)}>
                {error && <Alert tone="error" title="Check your entries">{error}</Alert>}

                <h3 className="doc-form-heading">1. Candidate Particulars</h3>
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="cand-name">Candidate Full Name (Surname First) *</label>
                    <input id="cand-name" required value={studentName} onChange={(e) => setStudentName(e.target.value)} placeholder="e.g. ADEBAYO Zainab O." />
                  </div>
                  <div className="field">
                    <label htmlFor="cand-adm">Admission Number (optional)</label>
                    <input id="cand-adm" value={admissionNumber} onChange={(e) => setAdmissionNumber(e.target.value.toUpperCase())} placeholder="FIMS/SS3A/2026/0001" />
                  </div>
                  <div className="field">
                    <label htmlFor="cand-class">Class *</label>
                    <select id="cand-class" value={classLevel} onChange={(e) => setClassLevel(e.target.value)}>
                      {examType === 'SSCE' ? (
                        <>
                          <option value="SS 3A">SS 3A</option>
                          <option value="SS 3B">SS 3B</option>
                        </>
                      ) : (
                        <>
                          <option value="JSS 3A">JSS 3A</option>
                          <option value="JSS 3B">JSS 3B</option>
                        </>
                      )}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="cand-session">Examination Session *</label>
                    <select id="cand-session" value={examSession} onChange={(e) => setExamSession(e.target.value)}>
                      {SESSIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="cand-dob">Date of Birth *</label>
                    <input id="cand-dob" type="date" required value={dob} onChange={(e) => setDob(e.target.value)} />
                  </div>
                  <div className="field">
                    <label htmlFor="cand-gender">Gender *</label>
                    <select id="cand-gender" value={gender} onChange={(e) => setGender(e.target.value as 'Male' | 'Female')}>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="cand-state">State of Origin</label>
                    <input id="cand-state" value={stateOfOrigin} onChange={(e) => setStateOfOrigin(e.target.value)} placeholder="e.g. Lagos" />
                  </div>
                  <div className="field">
                    <label htmlFor="cand-lga">Local Government Area (LGA)</label>
                    <input id="cand-lga" value={lga} onChange={(e) => setLga(e.target.value)} placeholder="e.g. Alimosho" />
                  </div>
                </div>

                <h3 className="doc-form-heading">2. Contact & Parent / Guardian</h3>
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="cand-phone">Candidate / Contact Phone *</label>
                    <input id="cand-phone" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="080..." />
                  </div>
                  <div className="field">
                    <label htmlFor="cand-email">Email Address</label>
                    <input id="cand-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
                  </div>
                  <div className="field">
                    <label htmlFor="cand-parent">Parent / Guardian Name *</label>
                    <input id="cand-parent" required value={parentName} onChange={(e) => setParentName(e.target.value)} />
                  </div>
                  <div className="field">
                    <label htmlFor="cand-parent-phone">Parent / Guardian Phone *</label>
                    <input id="cand-parent-phone" required value={parentPhone} onChange={(e) => setParentPhone(e.target.value)} />
                  </div>
                </div>

                <h3 className="doc-form-heading">3. Candidate Passport Photograph (Compulsory)</h3>
                <div className="passport-upload-row">
                  <div className="passport-upload-preview">
                    {passportPreview ? (
                      <img src={passportPreview} alt="Passport preview" />
                    ) : (
                      <span>Passport<br />Preview</span>
                    )}
                  </div>
                  <div className="field" style={{ flex: 1 }}>
                    <label htmlFor="waec-passport">Upload clear JPG, PNG or WebP passport photo (max 5 MB) *</label>
                    <input
                      id="waec-passport"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => handlePassportChange(e.target.files?.[0] ?? null)}
                    />
                  </div>
                </div>

                <h3 className="doc-form-heading">
                  4. Subject Selection ({allSubjects.length} selected · {examType === 'SSCE' ? 'max 9' : 'max 10'})
                </h3>
                <p className="form-note" style={{ marginBottom: 10 }}>
                  Core subjects are pre-selected automatically. Click elective subjects below to include or remove them.
                </p>
                <div className="subject-picker-grid">
                  {coreSubjects.map((sub) => (
                    <button key={sub} type="button" className="subject-chip is-core" disabled>
                      ✓ {sub} <small>Core</small>
                    </button>
                  ))}
                  {availableElectives.map((sub) => {
                    const selected = electives.includes(sub);
                    return (
                      <button
                        key={sub}
                        type="button"
                        className={`subject-chip ${selected ? 'is-selected' : ''}`}
                        onClick={() => toggleElective(sub)}
                      >
                        {selected ? '✓ ' : '+ '}{sub}
                      </button>
                    );
                  })}
                </div>

                <div style={{ marginTop: 24 }}>
                  <button type="submit" className="btn btn--gold btn--lg" disabled={submitting}>
                    <Upload size={18} aria-hidden="true" />
                    {submitting ? 'Submitting Registration…' : `Submit ${examType} Registration`}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </section>

      {printOpen && submittedSlip && (
        <DocumentPrintModal title={`${submittedSlip.exam_type} Registration Slip — ${submittedSlip.reference}`} onClose={() => setPrintOpen(false)}>
          <WaecSlipDoc reg={submittedSlip} />
        </DocumentPrintModal>
      )}
    </>
  );
}
