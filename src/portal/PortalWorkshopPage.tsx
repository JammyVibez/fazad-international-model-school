import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronRight,
  Printer,
} from 'lucide-react';
import { Alert } from '../components/Alert';
import { DocumentPrintModal, WorkshopCertificateDoc } from '../components/SchoolDocuments';
import { useAuth } from '../context/AuthContext';
import {
  CAREER_LEVELS,
  DUTY_POSTS,
  WORKSHOP_MODULES,
  WORKSHOP_QUIZ,
  computeCompensation,
  formatNaira,
} from '../lib/careerFramework';
import { completeStaffWorkshop, fetchMyTeacherProfile } from '../lib/schoolApi';
import { getErrorMessage } from '../lib/utils';
import type { TeacherRecord } from '../types';
import { AdminLoading, AdminPageHeader } from '../admin/AdminUi';

export function PortalWorkshopPage() {
  const { user } = useAuth();
  const [teacher, setTeacher] = useState<TeacherRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Module progression
  const [activeIdx, setActiveIdx] = useState(0);
  const [completedModules, setCompletedModules] = useState<number[]>([1]);
  const [showQuiz, setShowQuiz] = useState(false);

  // Interactive Career Simulator
  const [simLevel, setSimLevel] = useState(2);
  const [simStep, setSimStep] = useState(1);
  const [simPost, setSimPost] = useState('Form Teacher');

  // Quiz state
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [quizResult, setQuizResult] = useState<{ score: number; passed: boolean } | null>(null);
  const [showCert, setShowCert] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const profile = await fetchMyTeacherProfile();
      setTeacher(profile);
      if (profile) {
        setSimLevel(profile.career_level);
        setSimStep(profile.career_step);
        if (profile.duty_post) setSimPost(profile.duty_post);
        if (profile.workshop_completed) {
          setCompletedModules(WORKSHOP_MODULES.map((m) => m.id));
        }
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const activeModule = WORKSHOP_MODULES[activeIdx];
  const simAllowance = DUTY_POSTS.find((d) => d.post === simPost)?.defaultAllowance ?? 0;
  const simComp = computeCompensation(simLevel, simStep, simAllowance);

  const markModuleDoneAndNext = () => {
    setCompletedModules((prev) => (prev.includes(activeModule.id) ? prev : [...prev, activeModule.id]));
    if (activeIdx < WORKSHOP_MODULES.length - 1) {
      const next = activeIdx + 1;
      setActiveIdx(next);
      setCompletedModules((prev) => (prev.includes(WORKSHOP_MODULES[next].id) ? prev : [...prev, WORKSHOP_MODULES[next].id]));
    } else {
      setShowQuiz(true);
    }
  };

  const handleSubmitQuiz = async () => {
    if (Object.keys(answers).length < WORKSHOP_QUIZ.length) {
      setError('Please answer all 6 workshop assessment questions before submitting.');
      return;
    }
    setError(null);
    let correct = 0;
    for (const q of WORKSHOP_QUIZ) {
      if (answers[q.id] === q.correctIndex) correct += 1;
    }
    const score = Math.round((correct / WORKSHOP_QUIZ.length) * 100);
    const passed = score >= 70;
    setQuizResult({ score, passed });

    if (teacher) {
      setSubmittingQuiz(true);
      try {
        const res = await completeStaffWorkshop(score, completedModules.length);
        setTeacher(res.teacher);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setSubmittingQuiz(false);
      }
    }
  };

  if (loading) return <AdminLoading label="Loading Staff Workshop…" />;

  const alreadyPassed = Boolean(teacher?.workshop_completed) || Boolean(quizResult?.passed);
  const displayScore = quizResult?.score ?? teacher?.workshop_score ?? 0;

  return (
    <>
      <AdminPageHeader
        title="Interactive Staff Workshop Course"
        description="Complete all 6 modules and score ≥ 70% in the Knowledge Check to unlock your annual step increment."
        actions={
          alreadyPassed ? (
            <button type="button" className="btn btn--gold btn--sm" onClick={() => setShowCert(true)}>
              <Printer size={15} /> Print Certificate
            </button>
          ) : undefined
        }
      />

      {error && <Alert tone="error" title="Notice">{error}</Alert>}

      {alreadyPassed && (
        <Alert tone="success" title="Workshop Requirement Completed">
          You have passed the Staff Workshop ({Math.round(displayScore)}%). Your record is now eligible for annual step increment approval by the School Administrator.
        </Alert>
      )}

      {/* Module Stepper */}
      <div className="workshop-layout">
        <aside className="workshop-sidebar">
          <h3><BookOpen size={17} aria-hidden="true" /> Course Modules ({completedModules.length}/{WORKSHOP_MODULES.length})</h3>
          <div className="workshop-stepper">
            {WORKSHOP_MODULES.map((m, i) => {
              const done = completedModules.includes(m.id);
              const active = !showQuiz && i === activeIdx;
              return (
                <button
                  key={m.id}
                  type="button"
                  className={`workshop-step-btn ${active ? 'is-active' : ''} ${done ? 'is-done' : ''}`}
                  onClick={() => {
                    setShowQuiz(false);
                    setActiveIdx(i);
                  }}
                >
                  <span className="workshop-step-num">{done ? <CheckCircle2 size={15} /> : m.id}</span>
                  <span>
                    <strong>{m.title}</strong>
                    <small>{m.duration}</small>
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              className={`workshop-step-btn ${showQuiz ? 'is-active' : ''} ${alreadyPassed ? 'is-done' : ''}`}
              onClick={() => setShowQuiz(true)}
            >
              <span className="workshop-step-num"><Award size={15} /></span>
              <span>
                <strong>Knowledge Check Quiz</strong>
                <small>6 questions · Pass ≥ 70%</small>
              </span>
            </button>
          </div>
        </aside>

        <div className="workshop-content">
          {!showQuiz ? (
            <div className="admin-card">
              <div className="admin-card__head">
                <div>
                  <p style={{ color: '#0ea5e9', fontWeight: 700, fontSize: '0.8rem', marginBottom: 4 }}>
                    MODULE {activeModule.id} OF {WORKSHOP_MODULES.length} · {activeModule.duration}
                  </p>
                  <h2>{activeModule.title}</h2>
                </div>
              </div>
              <div className="admin-card__body">
                <p style={{ fontSize: '1.02rem', color: '#1e293b', lineHeight: 1.65, marginBottom: 16 }}>
                  {activeModule.summary}
                </p>
                <ul className="workshop-points">
                  {activeModule.keyPoints.map((pt) => (
                    <li key={pt}>
                      <CheckCircle2 size={18} aria-hidden="true" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
                <div className="workshop-takeaway">
                  <strong>Key Takeaway:</strong> {activeModule.takeaway}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 22, flexWrap: 'wrap', gap: 10 }}>
                  <button
                    type="button"
                    className="btn btn--outline-navy"
                    disabled={activeIdx === 0}
                    onClick={() => setActiveIdx((p) => Math.max(0, p - 1))}
                  >
                    Previous Module
                  </button>
                  <button type="button" className="btn btn--gold" onClick={markModuleDoneAndNext}>
                    {activeIdx < WORKSHOP_MODULES.length - 1 ? 'Mark Complete & Next Module' : 'Proceed to Knowledge Check Quiz'}
                    <ChevronRight size={17} />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="admin-card">
              <div className="admin-card__head">
                <div>
                  <h2>Workshop Knowledge Check Quiz</h2>
                  <p>Answer all 6 questions. Score at least 70% (5/6) to unlock your annual step increment.</p>
                </div>
              </div>
              <div className="admin-card__body">
                {WORKSHOP_QUIZ.map((q, idx) => (
                  <div key={q.id} className="quiz-card">
                    <p className="quiz-card__question"><strong>{idx + 1}.</strong> {q.question}</p>
                    <div className="quiz-options">
                      {q.options.map((opt, optIdx) => {
                        const selected = answers[q.id] === optIdx;
                        const showFeedback = Boolean(quizResult);
                        const isRight = optIdx === q.correctIndex;
                        return (
                          <button
                            key={opt}
                            type="button"
                            className={`quiz-option ${selected ? 'is-selected' : ''} ${showFeedback && isRight ? 'is-correct' : ''} ${showFeedback && selected && !isRight ? 'is-wrong' : ''}`}
                            onClick={() => !quizResult && setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {quizResult && (
                      <p className="quiz-explanation"><strong>Explanation:</strong> {q.explanation}</p>
                    )}
                  </div>
                ))}

                {quizResult && (
                  <Alert
                    tone={quizResult.passed ? 'success' : 'error'}
                    title={quizResult.passed ? `Passed! Score: ${quizResult.score}%` : `Score: ${quizResult.score}% — Try Again`}
                  >
                    {quizResult.passed
                      ? 'Your workshop completion has been recorded. You may now print your official certificate below.'
                      : 'You need at least 70% (5 of 6 correct) to unlock your annual step increment. Review the modules and retake.'}
                  </Alert>
                )}

                <div style={{ display: 'flex', gap: 12, marginTop: 18, flexWrap: 'wrap' }}>
                  {!quizResult ? (
                    <button type="button" className="btn btn--gold" disabled={submittingQuiz} onClick={() => void handleSubmitQuiz()}>
                      {submittingQuiz ? 'Recording Result…' : 'Submit Quiz'}
                    </button>
                  ) : (
                    <>
                      {quizResult.passed && (
                        <button type="button" className="btn btn--gold" onClick={() => setShowCert(true)}>
                          <Printer size={16} /> Print Certificate
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn--outline-navy"
                        onClick={() => {
                          setAnswers({});
                          setQuizResult(null);
                        }}
                      >
                        Retake Quiz
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Interactive Career Level/Step Pay Simulator */}
          <div className="admin-card" style={{ marginTop: 20 }}>
            <div className="admin-card__head">
              <div>
                <h2><Calculator size={18} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} /> Interactive Career & Pay Simulator</h2>
                <p>Explore how progressing across Levels 1–7, Steps 1–4, and Duty Posts impacts monthly compensation.</p>
              </div>
            </div>
            <div className="admin-card__body">
              <div className="form-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
                <div className="field">
                  <label htmlFor="sim-level">Career Level</label>
                  <select id="sim-level" value={simLevel} onChange={(e) => setSimLevel(Number(e.target.value))}>
                    {CAREER_LEVELS.map((l) => (
                      <option key={l.level} value={l.level}>Level {l.level}: {l.title}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="sim-step">Annual Step</label>
                  <select id="sim-step" value={simStep} onChange={(e) => setSimStep(Number(e.target.value))}>
                    {[1, 2, 3, 4].map((s) => <option key={s} value={s}>Step {s}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="sim-post">Duty Post</label>
                  <select id="sim-post" value={simPost} onChange={(e) => setSimPost(e.target.value)}>
                    {DUTY_POSTS.map((d) => <option key={d.post} value={d.post}>{d.post} (+{formatNaira(d.defaultAllowance)})</option>)}
                  </select>
                </div>
              </div>
              <div className="enquiry-detail-grid" style={{ marginTop: 16 }}>
                <div><span>Monthly Basic Salary</span><strong>{formatNaira(simComp.basicSalary)}</strong></div>
                <div><span>Duty-Post Allowance</span><strong>{formatNaira(simComp.allowance)}</strong></div>
                <div><span>Projected Gross Monthly</span><strong style={{ color: '#0ea5e9' }}>{formatNaira(simComp.grossMonthly)}</strong></div>
                <div><span>Min Appraisal Target</span><strong>{simComp.spec.minAppraisalScore}% · {simComp.spec.trcnRequired ? 'TRCN Required' : 'TRCN Optional'}</strong></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showCert && (
        <DocumentPrintModal title="Staff Workshop Completion Certificate" onClose={() => setShowCert(false)}>
          <WorkshopCertificateDoc
            teacherName={teacher?.full_name || user?.fullName || 'Staff Member'}
            staffId={teacher?.staff_id || 'STAFF'}
            levelTitle={`Level ${teacher?.career_level ?? simLevel}: ${CAREER_LEVELS[(teacher?.career_level ?? simLevel) - 1]?.title}`}
            score={displayScore || 100}
            completedAt={teacher?.workshop_completed_at}
          />
        </DocumentPrintModal>
      )}
    </>
  );
}
