import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Play,
  RotateCcw,
  Send,
} from 'lucide-react';
import { Alert } from '../components/Alert';
import { PageHero } from '../components/PageHero';
import { ReportCard } from '../components/ReportCard';
import { Reveal } from '../components/Reveal';
import { SectionHeading } from '../components/SectionHeading';
import { Seo } from '../components/Seo';
import { Spinner } from '../components/Spinner';
import { useAuth } from '../context/AuthContext';
import { useSiteData } from '../context/DataContext';
import { buildReportCard, type ReportCardData } from '../lib/results';
import { fetchExamSession, submitExamAttempt } from '../lib/schoolApi';
import { getErrorMessage } from '../lib/utils';
import {
  CURRENT_SESSION,
  EXAM_CORE_SUBJECTS,
  SCHOOL_CLASSES,
  SESSIONS,
  TERMS,
  type ExamAttemptResult,
  type ExamCoreSubject,
  type ExamOption,
  type PublicExamQuestion,
} from '../types';

type ExamStage = 'setup' | 'active' | 'result';

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function OnlineExamPage() {
  const { content } = useSiteData();
  const { user } = useAuth();

  const [stage, setStage] = useState<ExamStage>('setup');
  const [studentName, setStudentName] = useState(user?.role === 'student' ? user.fullName : '');
  const [admissionNumber, setAdmissionNumber] = useState(user?.admissionNumber || '');
  const [classLevel, setClassLevel] = useState(user?.classLevel || 'JSS 1A');
  const [session, setSession] = useState(CURRENT_SESSION);
  const [term, setTerm] = useState(TERMS[0]);

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [questions, setQuestions] = useState<PublicExamQuestion[]>([]);
  const [subjects, setSubjects] = useState<ExamCoreSubject[]>([...EXAM_CORE_SUBJECTS]);
  const [activeSubject, setActiveSubject] = useState<ExamCoreSubject>(EXAM_CORE_SUBJECTS[0]);
  const [answers, setAnswers] = useState<Record<string, ExamOption>>({});
  const [durationSeconds, setDurationSeconds] = useState(25 * 60);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);

  const [attempt, setAttempt] = useState<ExamAttemptResult | null>(null);
  const [reportCard, setReportCard] = useState<ReportCardData | null>(null);

  const autoSubmittedRef = useRef(false);
  const reportRef = useRef<HTMLDivElement>(null);

  const questionsBySubject = useMemo(() => {
    const map = new Map<ExamCoreSubject, PublicExamQuestion[]>();
    for (const subject of subjects) map.set(subject, []);
    for (const q of questions) {
      const list = map.get(q.subject) ?? [];
      list.push(q);
      map.set(q.subject, list);
    }
    return map;
  }, [questions, subjects]);

  const answeredCount = useMemo(
    () => questions.filter((q) => Boolean(answers[q.id])).length,
    [questions, answers],
  );

  const handleSubmitExam = useCallback(async () => {
    if (submitting || questions.length === 0) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await submitExamAttempt({
        student_name: studentName.trim(),
        admission_number: admissionNumber.trim().toUpperCase(),
        class_level: classLevel,
        session,
        term,
        duration_seconds: durationSeconds,
        time_taken_seconds: Math.max(0, durationSeconds - secondsLeft),
        question_ids: questions.map((q) => q.id),
        answers,
      });
      setAttempt(result);
      const card = buildReportCard(result.rows, result.rows);
      if (card) {
        card.title = 'ONLINE EXAMINATION REPORT CARD';
        card.passportUrl = result.passport_url || undefined;
        card.passportPath = result.passport_path || undefined;
        card.teacherComment = `Scored ${result.correct_count} out of ${result.total_questions} questions (${result.average_score.toFixed(1)}%) in ${formatClock(result.time_taken_seconds)}.`;
      }
      setReportCard(card);
      setStage('result');
      window.setTimeout(() => reportRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }, [submitting, questions, studentName, admissionNumber, classLevel, session, term, durationSeconds, secondsLeft, answers]);

  // Live countdown timer with automatic submission at 00:00
  useEffect(() => {
    if (stage !== 'active') return;
    if (secondsLeft <= 0) {
      if (!autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        void handleSubmitExam();
      }
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((current) => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [stage, secondsLeft, handleSubmitExam]);

  const handleStart = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (studentName.trim().length < 2) {
      setError('Enter the student’s full name to begin the exam.');
      return;
    }
    setLoading(true);
    try {
      const data = await fetchExamSession(classLevel, 5);
      if (!data.questions || data.questions.length === 0) {
        throw new Error('No active exam questions were found. Ask the school administrator to add questions.');
      }
      const nextSubjects = (data.subjects?.length ? data.subjects : [...EXAM_CORE_SUBJECTS]).filter((s) =>
        data.questions.some((q) => q.subject === s),
      );
      const totalSeconds = Math.max(5, data.duration_minutes || 25) * 60;
      setQuestions(data.questions);
      setSubjects(nextSubjects);
      setActiveSubject(nextSubjects[0] ?? EXAM_CORE_SUBJECTS[0]);
      setAnswers({});
      setDurationSeconds(totalSeconds);
      setSecondsLeft(totalSeconds);
      autoSubmittedRef.current = false;
      setAttempt(null);
      setReportCard(null);
      setStage('active');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const resetExam = () => {
    setStage('setup');
    setQuestions([]);
    setAnswers({});
    setAttempt(null);
    setReportCard(null);
    setError(null);
    autoSubmittedRef.current = false;
  };

  const activeSubjectIndex = subjects.indexOf(activeSubject);
  const currentQuestions = questionsBySubject.get(activeSubject) ?? [];
  const lowTime = secondsLeft <= 120;

  return (
    <>
      <Seo
        title="Online Timed Exam"
        description={`Take the timed 5-core-subject online examination at ${content.school.name} and receive an instant report card.`}
        image={content.banners.elearning || '/images/library.webp'}
      />
      <PageHero
        title="Online Examination"
        subtitle="Complete timed assessments across five core subjects and generate your official report card immediately."
        image={content.banners.elearning || '/images/library.webp'}
        crumb="Online Exam"
      />

      <section className="section section--sky">
        <div className="container">
          {stage === 'setup' && (
            <div className="admissions-form__grid">
              <Reveal className="admissions-form__info">
                <SectionHeading
                  eyebrow="5 Core Subjects · CBT"
                  title="Timed exam with instant report card"
                  intro="The system automatically picks questions across five core subjects and starts your countdown timer. When you finish — or when time runs out — your report card is generated automatically."
                />
                <div className="exam-subjects-list">
                  {EXAM_CORE_SUBJECTS.map((subj, idx) => (
                    <div key={subj} className="exam-subject-chip">
                      <span>{String(idx + 1).padStart(2, '0')}</span>
                      <strong>{subj}</strong>
                    </div>
                  ))}
                </div>
                <div className="checker-notes" style={{ marginTop: 22 }}>
                  <article>
                    <span className="checker-notes__icon" aria-hidden="true">
                      <Clock size={19} />
                    </span>
                    <div>
                      <strong>Automatic countdown timer</strong>
                      <p>25-minute live timer with automatic submission if the clock reaches 00:00.</p>
                    </div>
                  </article>
                  <article>
                    <span className="checker-notes__icon" aria-hidden="true">
                      <Award size={19} />
                    </span>
                    <div>
                      <strong>Instant Report Card</strong>
                      <p>Server-side grading computes CA1, CA2, Exam, GPA, grade and remarks into a printable report card with your student passport.</p>
                    </div>
                  </article>
                </div>
              </Reveal>

              <Reveal className="admissions-form__card" delay={80}>
                <form className="form" onSubmit={handleStart} noValidate>
                  <div className="form__header">
                    <h3>Candidate Details</h3>
                    <p>Enter your details to start the 5-subject online examination.</p>
                  </div>
                  {error && (
                    <Alert tone="error" title="Could not start exam">
                      {error}
                    </Alert>
                  )}
                  <div className="form-grid">
                    <div className="field field--full">
                      <label htmlFor="exam-name">
                        Student’s Full Name <span className="req">*</span>
                      </label>
                      <input
                        id="exam-name"
                        value={studentName}
                        onChange={(e) => setStudentName(e.target.value)}
                        placeholder="e.g. Amina Ibrahim Musa"
                        required
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="exam-adm">Admission Number (optional)</label>
                      <input
                        id="exam-adm"
                        value={admissionNumber}
                        onChange={(e) => setAdmissionNumber(e.target.value.toUpperCase())}
                        placeholder="e.g. FIMS/JSS1A/2026/0001"
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="exam-class">Class Level</label>
                      <select id="exam-class" value={classLevel} onChange={(e) => setClassLevel(e.target.value)}>
                        {SCHOOL_CLASSES.map((cls) => (
                          <option key={cls} value={cls}>
                            {cls}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="exam-session">Academic Session</label>
                      <select id="exam-session" value={session} onChange={(e) => setSession(e.target.value)}>
                        {SESSIONS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="exam-term">Term</label>
                      <select id="exam-term" value={term} onChange={(e) => setTerm(e.target.value)}>
                        {TERMS.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <button type="submit" className="btn btn--gold btn--lg btn--block" disabled={loading}>
                    {loading ? (
                      <>
                        <Spinner /> Loading Exam Questions…
                      </>
                    ) : (
                      <>
                        <Play size={18} aria-hidden="true" />
                        Start Timed Exam (5 Subjects)
                      </>
                    )}
                  </button>
                </form>
              </Reveal>
            </div>
          )}

          {stage === 'active' && (
            <div className="exam-workspace">
              <div className="exam-topbar">
                <div>
                  <span className="eyebrow">{classLevel} · {term} ({session})</span>
                  <h2>{studentName}</h2>
                </div>
                <div className="exam-topbar__right">
                  <div className="exam-progress-pill">
                    <BookOpen size={15} aria-hidden="true" />
                    <span>{answeredCount} / {questions.length} answered</span>
                  </div>
                  <div className={`exam-timer ${lowTime ? 'is-low' : ''}`} role="timer" aria-live="polite">
                    <Clock size={18} aria-hidden="true" />
                    <strong>{formatClock(secondsLeft)}</strong>
                  </div>
                </div>
              </div>

              {error && <Alert tone="error">{error}</Alert>}

              <div className="exam-subject-tabs" role="tablist" aria-label="Exam subjects">
                {subjects.map((subject) => {
                  const subQs = questionsBySubject.get(subject) ?? [];
                  const done = subQs.filter((q) => Boolean(answers[q.id])).length;
                  const isActive = subject === activeSubject;
                  return (
                    <button
                      key={subject}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      className={`exam-subject-tab ${isActive ? 'is-active' : ''}`}
                      onClick={() => setActiveSubject(subject)}
                    >
                      <span>{subject}</span>
                      <small>{done}/{subQs.length}</small>
                    </button>
                  );
                })}
              </div>

              <div className="exam-questions-list">
                {currentQuestions.map((q, index) => (
                  <article key={q.id} className="exam-question-card">
                    <p className="exam-question-card__num">
                      {activeSubject} · Question {index + 1} of {currentQuestions.length}
                    </p>
                    <h3>{q.question_text}</h3>
                    <div className="exam-options-grid">
                      {(['A', 'B', 'C', 'D'] as ExamOption[]).map((opt) => {
                        const text =
                          opt === 'A' ? q.option_a : opt === 'B' ? q.option_b : opt === 'C' ? q.option_c : q.option_d;
                        const checked = answers[q.id] === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            className={`exam-option ${checked ? 'is-selected' : ''}`}
                            onClick={() => setAnswers((curr) => ({ ...curr, [q.id]: opt }))}
                            aria-pressed={checked}
                          >
                            <span className="exam-option__key">{opt}</span>
                            <span className="exam-option__text">{text}</span>
                          </button>
                        );
                      })}
                    </div>
                  </article>
                ))}
              </div>

              <div className="exam-footer-nav">
                <button
                  type="button"
                  className="btn btn--outline-navy"
                  disabled={activeSubjectIndex <= 0}
                  onClick={() => setActiveSubject(subjects[Math.max(0, activeSubjectIndex - 1)])}
                >
                  <ChevronLeft size={16} aria-hidden="true" />
                  Previous Subject
                </button>
                <div className="exam-footer-nav__right">
                  {activeSubjectIndex < subjects.length - 1 ? (
                    <button
                      type="button"
                      className="btn btn--navy"
                      onClick={() => setActiveSubject(subjects[activeSubjectIndex + 1])}
                    >
                      Next Subject
                      <ChevronRight size={16} aria-hidden="true" />
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="btn btn--gold"
                    disabled={submitting}
                    onClick={() => void handleSubmitExam()}
                  >
                    {submitting ? <Spinner /> : <Send size={16} aria-hidden="true" />}
                    {submitting ? 'Grading Exam…' : 'Submit & Generate Report Card'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {stage === 'result' && attempt && (
            <div ref={reportRef} className="exam-result-shell">
              <div className="exam-result-banner">
                <div>
                  <span className="eyebrow eyebrow--light">
                    <CheckCircle2 size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} aria-hidden="true" />
                    Exam Completed &amp; Graded
                  </span>
                  <h2>
                    {attempt.student_name} — {attempt.average_score.toFixed(1)}% (Grade {attempt.overall_grade})
                  </h2>
                  <p>
                    Answered {attempt.correct_count} of {attempt.total_questions} questions correctly across 5 core
                    subjects in {formatClock(attempt.time_taken_seconds)}.
                  </p>
                </div>
                <button type="button" className="btn btn--outline-light" onClick={resetExam}>
                  <RotateCcw size={16} aria-hidden="true" />
                  Take Another Exam
                </button>
              </div>

              {reportCard && <ReportCard data={reportCard} />}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
