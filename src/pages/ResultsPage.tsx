import { useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, KeyRound, LockKeyhole, Search, ShieldCheck } from 'lucide-react';
import { Alert } from '../components/Alert';
import { PageHero } from '../components/PageHero';
import { ReportCard } from '../components/ReportCard';
import { Reveal } from '../components/Reveal';
import { SectionHeading } from '../components/SectionHeading';
import { Seo } from '../components/Seo';
import { Spinner } from '../components/Spinner';
import { checkResultWithPin, fetchAttendance, validateResultPin } from '../lib/schoolApi';
import { attendanceForStudent, attendanceSummary } from '../lib/attendance';
import { buildReportCard, type ReportCardData } from '../lib/results';
import { isSupabaseConfigured } from '../lib/supabase';
import { getErrorMessage } from '../lib/utils';

const SESSIONS = ['2026/2027', '2025/2026'];
const TERMS = ['First Term', 'Second Term', 'Third Term'];

export function ResultsPage() {
  const [pin, setPin] = useState('');
  const [unlockedPin, setUnlockedPin] = useState('');
  const [pinChecking, setPinChecking] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [admissionNumber, setAdmissionNumber] = useState('');
  const [session, setSession] = useState(SESSIONS[0]);
  const [term, setTerm] = useState(TERMS[0]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<ReportCardData | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const reportRef = useRef<HTMLDivElement>(null);

  const handleUnlock = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPinError(null);
    if (!pin.trim()) {
      setPinError('Enter the result PIN issued by the school.');
      return;
    }
    setPinChecking(true);
    try {
      const result = await validateResultPin(pin);
      setUnlockedPin(result.code);
      setPin(result.code);
      setReport(null);
      setError(null);
    } catch (err) {
      setPinError(getErrorMessage(err));
    } finally {
      setPinChecking(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (!unlockedPin) {
      setError('Unlock the results form with a result PIN first.');
      return;
    }
    if (!admissionNumber.trim()) {
      setError('Enter the student admission number, for example FZ/2026/001.');
      formRef.current?.querySelector<HTMLInputElement>('#result-admission')?.focus();
      return;
    }
    setSubmitting(true);
    try {
      const response = await checkResultWithPin(unlockedPin, admissionNumber, session, term);
      const attendance = !isSupabaseConfigured
        ? attendanceSummary(attendanceForStudent(await fetchAttendance(), response.student.admission_number))
        : undefined;
      const card = buildReportCard(response.rows, response.class_rows, attendance);
      if (!card) throw new Error('No results were found for these details.');
      setReport(card);
      setUnlockedPin('');
      setPin('');
      setAdmissionNumber('');
      window.setTimeout(() => reportRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
    } catch (err) {
      setError(getErrorMessage(err));
      setReport(null);
    } finally {
      setSubmitting(false);
    }
  };

  const useDifferentPin = () => {
    setUnlockedPin('');
    setPin('');
    setPinError(null);
    setError(null);
  };

  return (
    <>
      <Seo
        title="Results Checker"
        description="Check and print FAZAD International Model School termly results with a valid result PIN and admission number."
        image="/images/senior.webp"
      />
      <PageHero
        title="Results Checker"
        subtitle="View and print an official termly report card with a valid result PIN and the student admission number."
        image="/images/senior.webp"
        crumb="Results Checker"
      />

      <section className="section services-page" aria-labelledby="results-title">
        <div className="container services-grid">
          <Reveal>
            <SectionHeading
              eyebrow="Academic Records"
              title="Check a student result"
              intro="First unlock the checker with the result PIN issued by the school office. Then enter the admission number, session and term. Each result PIN can be used once."
            />
            <div className="checker-notes">
              <article>
                <span className="checker-notes__icon" aria-hidden="true"><ShieldCheck size={19} /></span>
                <div>
                  <strong>Secure and single-use</strong>
                  <p>Your PIN is checked and marked as used at the same time the result opens. Used or expired PINs will not work again.</p>
                </div>
              </article>
              <article>
                <span className="checker-notes__icon" aria-hidden="true"><LockKeyhole size={19} /></span>
                <div>
                  <strong>Report card details</strong>
                  <p>The report shows subject scores, class averages, position, GPA and the principal’s comment.</p>
                </div>
              </article>
              <article>
                <span className="checker-notes__icon" aria-hidden="true"><KeyRound size={19} /></span>
                <div>
                  <strong>No valid PIN?</strong>
                  <p>Request one on the PIN Shop page, then pay and collect it at the school office. Only the school administrator can generate result PINs.</p>
                </div>
              </article>
            </div>
            <div className="checker-links">
              <Link to="/pin-shop" className="btn btn--outline-navy btn--sm">
                Request a Result PIN
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <Link to="/contact" className="text-link">Contact the school office</Link>
            </div>
          </Reveal>

          <Reveal className="services-form-card" delay={100}>
            {!unlockedPin ? (
              <form className="form admission-pin-gate" onSubmit={handleUnlock} noValidate>
                <div className="form__header">
                  <span className="admission-pin-gate__icon" aria-hidden="true"><LockKeyhole size={24} /></span>
                  <h3>Enter Result PIN</h3>
                  <p>The results checker is protected. Enter the result PIN issued by the school office to unlock it.</p>
                </div>
                {pinError && (
                  <Alert tone="error" title="Could not unlock the results checker">
                    {pinError}
                  </Alert>
                )}
                <div className="field field--full">
                  <label htmlFor="result-pin">Result PIN <span className="req">*</span></label>
                  <div className="input-with-icon">
                    <KeyRound size={17} aria-hidden="true" />
                    <input
                      id="result-pin"
                      type="text"
                      value={pin}
                      onChange={(event) => setPin(event.target.value.toUpperCase())}
                      placeholder="e.g. FZAD-RES-XXXX-XXXX"
                      autoComplete="off"
                      aria-invalid={Boolean(pinError)}
                    />
                  </div>
                  <p className="field-hint">Each result PIN can be used for one result check. A PIN is marked used after the result opens.</p>
                </div>
                <button type="submit" className="btn btn--gold btn--lg btn--block" disabled={pinChecking}>
                  {pinChecking ? (
                    <><Spinner /> Checking PIN…</>
                  ) : (
                    <><LockKeyhole size={18} aria-hidden="true" /> Unlock Results Form</>
                  )}
                </button>
                <div className="checker-links">
                  <Link to="/pin-shop" className="btn btn--outline-navy btn--sm">
                    Request a Result PIN
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                  <Link to="/contact" className="text-link">Contact the school office</Link>
                </div>
                {!isSupabaseConfigured && (
                  <div className="demo-tip">
                    <strong>Preview demo details</strong>
                    <p>Result PIN: <code>FZAD-RES-2026</code> · Admission No: <code>FZ/2026/001</code> · Session: 2026/2027 · First Term</p>
                    <p className="demo-tip__note">A PIN is marked used after the first successful check. Only the administrator can create a new PIN in Admin → PIN Codes.</p>
                  </div>
                )}
              </form>
            ) : (
              <form ref={formRef} className="form" onSubmit={handleSubmit} noValidate>
                <div className="form__header">
                  <h3>Results Checker</h3>
                  <p>Student details are required.</p>
                </div>
                <div className="admission-pin-applied" role="status">
                  <ShieldCheck size={17} aria-hidden="true" />
                  <span>Result PIN <strong>{unlockedPin}</strong> applied</span>
                  <button type="button" className="text-link" onClick={useDifferentPin}>
                    Use a different PIN
                  </button>
                </div>
                {error && <Alert tone="error" title="Could not open the result">{error}</Alert>}
                <div className="form-grid">
                  <div className="field field--full">
                    <label htmlFor="result-admission">Admission Number <span className="req">*</span></label>
                    <input
                      id="result-admission"
                      type="text"
                      value={admissionNumber}
                      onChange={(event) => setAdmissionNumber(event.target.value.toUpperCase())}
                      placeholder="e.g. FZ/2026/001"
                      autoComplete="off"
                      aria-invalid={Boolean(error)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="result-session">Academic Session <span className="req">*</span></label>
                    <select id="result-session" value={session} onChange={(event) => setSession(event.target.value)}>
                      {SESSIONS.map((item) => <option key={item} value={item}>{item}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="result-term">Term <span className="req">*</span></label>
                    <select id="result-term" value={term} onChange={(event) => setTerm(event.target.value)}>
                      {TERMS.map((item) => <option key={item} value={item}>{item}</option>)}
                    </select>
                  </div>
                </div>
                <button type="submit" className="btn btn--gold btn--lg btn--block" disabled={submitting}>
                  {submitting ? (
                    <><Spinner /> Checking Result…</>
                  ) : (
                    <><Search size={18} aria-hidden="true" /> Check Result</>
                  )}
                </button>
                <p className="form__privacy">
                  By using a result PIN you agree to view the result for personal use only. Result records are issued by the
                  school and are valid without alteration.
                </p>
              </form>
            )}
          </Reveal>
        </div>

        {report && (
          <div className="container report-container" ref={reportRef}>
            <ReportCard data={report} onClose={() => setReport(null)} />
          </div>
        )}
      </section>
    </>
  );
}
