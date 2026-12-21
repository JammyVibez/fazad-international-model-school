import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Award, BookOpen, ExternalLink, Pencil, Plus, Save, Search, Trash2, X } from 'lucide-react';
import { Alert } from '../components/Alert';
import { Spinner } from '../components/Spinner';
import {
  deleteExamQuestion,
  fetchExamAttempts,
  fetchExamQuestions,
  saveExamQuestion,
} from '../lib/schoolApi';
import { useRealtimeTables } from '../lib/useRealtime';
import { formatDateTime, getErrorMessage } from '../lib/utils';
import {
  EXAM_CORE_SUBJECTS,
  SCHOOL_CLASSES,
  type ExamAttemptRecord,
  type ExamCoreSubject,
  type ExamOption,
  type ExamQuestion,
} from '../types';
import { AdminEmpty, AdminField, AdminLoading, AdminPageHeader, ConfirmDialog } from './AdminUi';

type ExamAdminTab = 'questions' | 'attempts';

interface QuestionForm {
  id?: string;
  subject: ExamCoreSubject;
  class_level: string;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: ExamOption;
  is_active: boolean;
}

const EMPTY_Q: QuestionForm = {
  subject: 'Mathematics',
  class_level: '',
  question_text: '',
  option_a: '',
  option_b: '',
  option_c: '',
  option_d: '',
  correct_option: 'A',
  is_active: true,
};

export function AdminExamsPage() {
  const [tab, setTab] = useState<ExamAdminTab>('questions');
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [attempts, setAttempts] = useState<ExamAttemptRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState<'all' | ExamCoreSubject>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<QuestionForm>(EMPTY_Q);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ExamQuestion | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const [qs, atts] = await Promise.all([fetchExamQuestions(), fetchExamAttempts()]);
      setQuestions(qs);
      setAttempts(atts);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(false);
  }, [load]);

  useRealtimeTables(['exam_questions', 'exam_attempts'], () => {
    void load(true);
  });

  useEffect(() => {
    if (!success) return;
    const t = window.setTimeout(() => setSuccess(null), 5000);
    return () => window.clearTimeout(t);
  }, [success]);

  const filteredQuestions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return questions.filter((item) => {
      const matchSubj = subjectFilter === 'all' || item.subject === subjectFilter;
      const matchQuery = !q || `${item.question_text} ${item.subject} ${item.class_level}`.toLowerCase().includes(q);
      return matchSubj && matchQuery;
    });
  }, [questions, search, subjectFilter]);

  const filteredAttempts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return attempts.filter(
      (a) => !q || `${a.student_name} ${a.admission_number} ${a.class_level}`.toLowerCase().includes(q),
    );
  }, [attempts, search]);

  const openAdd = () => {
    setForm(EMPTY_Q);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (item: ExamQuestion) => {
    setForm({
      id: item.id,
      subject: item.subject,
      class_level: item.class_level,
      question_text: item.question_text,
      option_a: item.option_a,
      option_b: item.option_b,
      option_c: item.option_c,
      option_d: item.option_d,
      correct_option: item.correct_option,
      is_active: item.is_active,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    if (form.question_text.trim().length < 5) {
      setFormError('Enter the exam question text.');
      return;
    }
    if (!form.option_a.trim() || !form.option_b.trim() || !form.option_c.trim() || !form.option_d.trim()) {
      setFormError('Provide all four options (A, B, C and D).');
      return;
    }
    setSaving(true);
    try {
      const saved = await saveExamQuestion({
        id: form.id,
        subject: form.subject,
        class_level: form.class_level,
        question_text: form.question_text.trim(),
        option_a: form.option_a.trim(),
        option_b: form.option_b.trim(),
        option_c: form.option_c.trim(),
        option_d: form.option_d.trim(),
        correct_option: form.correct_option,
        is_active: form.is_active,
      });
      setQuestions((curr) => (form.id ? curr.map((q) => (q.id === saved.id ? saved : q)) : [saved, ...curr]));
      setModalOpen(false);
      setSuccess(form.id ? 'Question updated.' : 'Question added to the exam bank.');
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteExamQuestion(deleteTarget.id);
      setQuestions((curr) => curr.filter((q) => q.id !== deleteTarget.id));
      setDeleteTarget(null);
      setSuccess('Exam question deleted.');
    } catch (err) {
      setError(getErrorMessage(err));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <AdminPageHeader
        title="Online Exams"
        description="Manage the 5-core-subject CBT question bank and monitor student exam attempts in real time."
        actions={
          <>
            <a href="/exam" target="_blank" rel="noreferrer" className="btn btn--outline-navy btn--sm">
              Open Exam Page <ExternalLink size={14} aria-hidden="true" />
            </a>
            <button type="button" className="btn btn--gold btn--sm" onClick={openAdd}>
              <Plus size={16} aria-hidden="true" /> Add Question
            </button>
          </>
        }
      />

      {error && <Alert tone="error" title="Something went wrong">{error}</Alert>}
      {success && <Alert tone="success" onDismiss={() => setSuccess(null)}>{success}</Alert>}

      <div className="admin-status-tabs" role="tablist" aria-label="Online exam sections">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'questions'}
          className={`admin-status-tab ${tab === 'questions' ? 'is-active' : ''}`}
          onClick={() => setTab('questions')}
        >
          Question Bank <span>{questions.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'attempts'}
          className={`admin-status-tab ${tab === 'attempts' ? 'is-active' : ''}`}
          onClick={() => setTab('attempts')}
        >
          Student Attempts <span>{attempts.length}</span>
        </button>
      </div>

      <div className="admin-toolbar">
        <div className="admin-search">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            placeholder={tab === 'questions' ? 'Search question text or subject…' : 'Search student, admission no or class…'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {tab === 'questions' && (
          <div className="admin-toolbar__filters">
            <select
              className="admin-role-select"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value as 'all' | ExamCoreSubject)}
            >
              <option value="all">All 5 Core Subjects</option>
              {EXAM_CORE_SUBJECTS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <span className="admin-toolbar__count">{filteredQuestions.length} questions</span>
          </div>
        )}
      </div>

      {loading ? (
        <AdminLoading label="Loading online exam records…" />
      ) : tab === 'questions' ? (
        filteredQuestions.length === 0 ? (
          <div className="admin-card">
            <AdminEmpty
              icon={<BookOpen size={28} />}
              title="No exam questions found"
              text="Add questions across Mathematics, English Language, Basic Science, Civic Education and Computer Studies."
            />
          </div>
        ) : (
          <div className="admin-card">
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Subject</th>
                    <th>Question</th>
                    <th>Answer</th>
                    <th>Class</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredQuestions.map((q) => (
                    <tr key={q.id}>
                      <td><strong>{q.subject}</strong></td>
                      <td style={{ maxWidth: 420 }}>{q.question_text}</td>
                      <td><span className="grade-badge grade-badge--A">{q.correct_option}</span></td>
                      <td>{q.class_level || 'All Classes'}</td>
                      <td>
                        <span className={`status-badge status-badge--${q.is_active ? 'active' : 'inactive'}`}>
                          {q.is_active ? 'Active' : 'Hidden'}
                        </span>
                      </td>
                      <td>
                        <div className="admin-row-actions">
                          <button type="button" className="admin-icon-btn" onClick={() => openEdit(q)} aria-label="Edit question">
                            <Pencil size={15} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="admin-icon-btn admin-icon-btn--danger"
                            onClick={() => setDeleteTarget(q)}
                            aria-label="Delete question"
                          >
                            <Trash2 size={15} aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : filteredAttempts.length === 0 ? (
        <div className="admin-card">
          <AdminEmpty
            icon={<Award size={28} />}
            title="No exam attempts yet"
            text="Completed student online exams will appear here automatically."
          />
        </div>
      ) : (
        <div className="admin-card">
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Class / Term</th>
                  <th>Score</th>
                  <th>Average</th>
                  <th>Grade</th>
                  <th>Submitted</th>
                </tr>
              </thead>
              <tbody>
                {filteredAttempts.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <strong>{a.student_name}</strong>
                      <span>{a.admission_number}</span>
                    </td>
                    <td>
                      <strong>{a.class_level}</strong>
                      <span>{a.term} · {a.session}</span>
                    </td>
                    <td>{a.correct_count} / {a.total_questions}</td>
                    <td><strong>{Number(a.average_score).toFixed(1)}%</strong></td>
                    <td><span className={`grade-badge grade-badge--${a.overall_grade}`}>{a.overall_grade}</span></td>
                    <td>{formatDateTime(a.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalOpen &&
        createPortal(
          <div
            className="modal-backdrop"
            role="presentation"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget && !saving) setModalOpen(false);
            }}
          >
            <div className="admin-modal admin-modal--wide" role="dialog" aria-modal="true" aria-labelledby="exam-q-title">
              <div className="admin-modal__head">
                <div>
                  <span className="eyebrow">Question Bank</span>
                  <h2 id="exam-q-title">{form.id ? 'Edit Exam Question' : 'Add Exam Question'}</h2>
                </div>
                <button type="button" className="admin-icon-btn" onClick={() => setModalOpen(false)} disabled={saving}>
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
              <form onSubmit={handleSave} noValidate>
                <div className="admin-modal__body">
                  {formError && <Alert tone="error">{formError}</Alert>}
                  <div className="admin-grid-2">
                    <AdminField label="Core Subject" htmlFor="eq-subj">
                      <select
                        id="eq-subj"
                        value={form.subject}
                        onChange={(e) => setForm((c) => ({ ...c, subject: e.target.value as ExamCoreSubject }))}
                      >
                        {EXAM_CORE_SUBJECTS.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </AdminField>
                    <AdminField label="Class Level (optional)" htmlFor="eq-class">
                      <select
                        id="eq-class"
                        value={form.class_level}
                        onChange={(e) => setForm((c) => ({ ...c, class_level: e.target.value }))}
                      >
                        <option value="">All Classes</option>
                        {SCHOOL_CLASSES.map((cls) => (
                          <option key={cls} value={cls}>{cls}</option>
                        ))}
                      </select>
                    </AdminField>
                    <AdminField label="Question Text" htmlFor="eq-text" className="admin-field--full">
                      <textarea
                        id="eq-text"
                        rows={3}
                        value={form.question_text}
                        onChange={(e) => setForm((c) => ({ ...c, question_text: e.target.value }))}
                        required
                      />
                    </AdminField>
                    <AdminField label="Option A" htmlFor="eq-a">
                      <input id="eq-a" value={form.option_a} onChange={(e) => setForm((c) => ({ ...c, option_a: e.target.value }))} required />
                    </AdminField>
                    <AdminField label="Option B" htmlFor="eq-b">
                      <input id="eq-b" value={form.option_b} onChange={(e) => setForm((c) => ({ ...c, option_b: e.target.value }))} required />
                    </AdminField>
                    <AdminField label="Option C" htmlFor="eq-c">
                      <input id="eq-c" value={form.option_c} onChange={(e) => setForm((c) => ({ ...c, option_c: e.target.value }))} required />
                    </AdminField>
                    <AdminField label="Option D" htmlFor="eq-d">
                      <input id="eq-d" value={form.option_d} onChange={(e) => setForm((c) => ({ ...c, option_d: e.target.value }))} required />
                    </AdminField>
                    <AdminField label="Correct Option" htmlFor="eq-correct">
                      <select
                        id="eq-correct"
                        value={form.correct_option}
                        onChange={(e) => setForm((c) => ({ ...c, correct_option: e.target.value as ExamOption }))}
                      >
                        <option value="A">Option A</option>
                        <option value="B">Option B</option>
                        <option value="C">Option C</option>
                        <option value="D">Option D</option>
                      </select>
                    </AdminField>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', marginTop: 22 }}>
                      <input
                        type="checkbox"
                        checked={form.is_active}
                        onChange={(e) => setForm((c) => ({ ...c, is_active: e.target.checked }))}
                      />
                      Active in student exams
                    </label>
                  </div>
                </div>
                <div className="admin-modal__foot">
                  <button type="button" className="btn btn--outline-navy" onClick={() => setModalOpen(false)} disabled={saving}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn--gold" disabled={saving}>
                    {saving ? <Spinner /> : <Save size={16} aria-hidden="true" />}
                    {saving ? 'Saving…' : 'Save Question'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this exam question?"
        message="This question will be removed from the online exam question bank."
        confirmLabel="Delete Question"
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
