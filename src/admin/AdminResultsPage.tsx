import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Award, BookOpen, FileText, Layers, Pencil, Plus, Printer, Search, Trash2, TrendingUp, Users, X } from 'lucide-react';
import { Alert } from '../components/Alert';
import { BulkReportCards } from '../components/BulkReportCards';
import { ReportCard } from '../components/ReportCard';
import { Spinner } from '../components/Spinner';
import { attendanceForStudent, attendanceSummary, normalizeAdmission } from '../lib/attendance';
import { buildReportCard, gradeFor, resultTotal, type ReportCardData } from '../lib/results';
import { deleteResult, fetchAttendance, fetchResults, fetchStudents, saveResult } from '../lib/schoolApi';
import { getErrorMessage } from '../lib/utils';import { useRealtimeTables } from '../lib/useRealtime';

import { SCHOOL_CLASSES, type AttendanceRecord, type ResultRow, type StudentSummary } from '../types';
import { AdminEmpty, AdminField, AdminLoading, AdminPageHeader, ConfirmDialog } from './AdminUi';

const TERMS = ['First Term', 'Second Term', 'Third Term'];

interface ResultForm {
  id?: string;
  admission_number: string;
  student_name: string;
  class_level: string;
  subject: string;
  session: string;
  term: string;
  ca1: string;
  ca2: string;
  exam: string;
}

const EMPTY: ResultForm = {
  admission_number: '',
  student_name: '',
  class_level: 'JSS 2A',
  subject: '',
  session: '2026/2027',
  term: 'First Term',
  ca1: '',
  ca2: '',
  exam: '',
};

export function AdminResultsPage() {
  const [rows, setRows] = useState<ResultRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [sessionFilter, setSessionFilter] = useState('all');
  const [termFilter, setTermFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ResultForm>(EMPTY);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ResultRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [preview, setPreview] = useState<ReportCardData | null>(null);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [students, setStudents] = useState<StudentSummary[]>([]);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [bulkCards, setBulkCards] = useState<ReportCardData[] | null>(null);

  const load = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
    setError(null);
    try {
      const [nextRows, nextAttendance, nextStudents] = await Promise.all([
        fetchResults(),
        fetchAttendance(),
        fetchStudents().catch(() => [] as StudentSummary[]),
      ]);
      setRows(nextRows);
      setAttendance(nextAttendance);
      setStudents(nextStudents);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeTables(['results', 'attendance', 'students'], () => {
    void load(true);
  });

  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => setSuccess(null), 5000);
    return () => window.clearTimeout(timer);
  }, [success]);

  useEffect(() => {
    setSelectedKeys(new Set());
  }, [classFilter, sessionFilter, termFilter]);

  useEffect(() => {
    if (!modalOpen) return;
    document.body.classList.add('no-scroll');
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) setModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.classList.remove('no-scroll');
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [modalOpen, saving]);

  const classes = useMemo(() => ['all', ...Array.from(new Set(rows.map((row) => row.class_level))).sort()], [rows]);
  const sessions = useMemo(() => ['all', ...Array.from(new Set(rows.map((row) => row.session))).sort().reverse()], [rows]);
  const terms = useMemo(() => ['all', ...Array.from(new Set(rows.map((row) => row.term)))], [rows]);
  const subjects = useMemo(() => Array.from(new Set(rows.map((row) => row.subject))).sort(), [rows]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (classFilter !== 'all' && row.class_level !== classFilter) return false;
      if (sessionFilter !== 'all' && row.session !== sessionFilter) return false;
      if (termFilter !== 'all' && row.term !== termFilter) return false;
      if (query && !`${row.student_name} ${row.admission_number} ${row.subject}`.toLowerCase().includes(query)) return false;
      return true;
    });
  }, [rows, search, classFilter, sessionFilter, termFilter]);

  const stats = useMemo(() => {
    const students = new Set(rows.map((row) => row.admission_number));
    const average = rows.length ? rows.reduce((sum, row) => sum + resultTotal(row), 0) / rows.length : 0;
    return { students: students.size, rows: rows.length, average, subjects: subjects.length };
  }, [rows, subjects.length]);

  const formTotal = resultTotal({ ca1: Number(form.ca1) || 0, ca2: Number(form.ca2) || 0, exam: Number(form.exam) || 0 });
  const formGrade = gradeFor(formTotal);

  const openAdd = () => {
    setForm({ ...EMPTY, class_level: classFilter !== 'all' ? classFilter : EMPTY.class_level, session: sessionFilter !== 'all' ? sessionFilter : EMPTY.session, term: termFilter !== 'all' ? termFilter : EMPTY.term });
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (row: ResultRow) => {
    setForm({
      id: row.id,
      admission_number: row.admission_number,
      student_name: row.student_name,
      class_level: row.class_level,
      subject: row.subject,
      session: row.session,
      term: row.term,
      ca1: String(row.ca1),
      ca2: String(row.ca2),
      exam: String(row.exam),
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (form.admission_number.trim().length < 3) return setFormError('Enter the admission number.');
    if (form.student_name.trim().length < 2) return setFormError('Enter the student name.');
    if (!form.class_level.trim()) return setFormError('Enter or select the class.');
    if (form.subject.trim().length < 2) return setFormError('Enter the subject.');
    if (!form.session.trim()) return setFormError('Enter the academic session.');
    const ca1 = Number(form.ca1);
    const ca2 = Number(form.ca2);
    const exam = Number(form.exam);
    if ([ca1, ca2, exam].some((mark) => Number.isNaN(mark) || mark < 0)) return setFormError('Enter valid marks of zero or more.');
    if (ca1 > 20) return setFormError('CA1 cannot be more than 20.');
    if (ca2 > 20) return setFormError('CA2 cannot be more than 20.');
    if (exam > 60) return setFormError('Exam score cannot be more than 60.');
    setSaving(true);
    setFormError(null);
    try {
      await saveResult({
        id: form.id,
        admission_number: form.admission_number.trim().toUpperCase(),
        student_name: form.student_name.trim(),
        class_level: form.class_level.trim(),
        subject: form.subject.trim(),
        session: form.session.trim(),
        term: form.term,
        ca1,
        ca2,
        exam,
      });
      await load();
      setModalOpen(false);
      setSuccess(form.id ? 'Result updated.' : 'Result saved.');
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
      await deleteResult(deleteTarget.id);
      await load();
      setDeleteTarget(null);
      setSuccess('Result row deleted.');
    } catch (err) {
      setError(getErrorMessage(err));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const studentKey = (row: Pick<ResultRow, 'admission_number' | 'class_level' | 'session' | 'term'>) =>
    `${row.admission_number}|${row.class_level}|${row.session}|${row.term}`;

  const filteredStudents = useMemo(() => {
    const seen = new Map<string, { key: string; name: string; admission: string; className: string }>();
    for (const row of filtered) {
      const key = studentKey(row);
      if (!seen.has(key)) {
        seen.set(key, {
          key,
          name: row.student_name,
          admission: row.admission_number,
          className: row.class_level,
        });
      }
    }
    return [...seen.values()];
  }, [filtered]);

  const toggleStudent = (key: string) => {
    setSelectedKeys((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const cardFor = (admissionNumber: string, classLevel: string, session: string, term: string): ReportCardData | null => {
    const matches = rows.filter(
      (item) => normalizeAdmission(item.admission_number) === normalizeAdmission(admissionNumber) && item.session === session && item.term === term,
    );
    if (matches.length === 0) return null;
    const studentRows = [...matches].sort((a, b) => a.subject.localeCompare(b.subject));
    const classRows = rows.filter((item) => item.class_level === classLevel && item.session === session && item.term === term);
    const attendanceRows = attendanceForStudent(attendance, admissionNumber);
    const card = buildReportCard(studentRows, classRows, attendanceRows.length ? attendanceSummary(attendanceRows) : undefined);
    if (card) {
      const matched = students.find(
        (student) => normalizeAdmission(student.admission_number) === normalizeAdmission(admissionNumber),
      );
      if (matched) {
        card.passportUrl = matched.passport_url;
        card.passportPath = matched.passport_path;
      }
    }
    return card;
  };

  const openReport = (row: ResultRow) => {
    const card = cardFor(row.admission_number, row.class_level, row.session, row.term);
    if (!card) {
      setError('No result rows were found for this report card.');
      return;
    }
    setPreview(card);
    window.setTimeout(() => document.getElementById('report-preview')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
  };

  const openBulkReports = () => {
    const keys = selectedKeys.size > 0 ? [...selectedKeys] : filteredStudents.map((student) => student.key);
    const cards: ReportCardData[] = [];
    for (const key of keys) {
      const [admissionNumber, classLevel, session, term] = key.split('|');
      const card = cardFor(admissionNumber, classLevel, session, term);
      if (card) cards.push(card);
    }
    if (cards.length === 0) {
      setError('No report cards were found for the current filters.');
      return;
    }
    setBulkCards(cards);
  };

  return (
    <>
      <AdminPageHeader
        title="Results"
        description="Enter subject scores, review class performance and print official report cards. Scores are graded automatically."
        actions={
          <>
            <button type="button" className="btn btn--outline-navy" onClick={openBulkReports} disabled={filteredStudents.length === 0}>
              <FileText size={17} aria-hidden="true" /> Bulk Report Cards ({selectedKeys.size || filteredStudents.length})
            </button>
            <button type="button" className="btn btn--navy" onClick={openAdd}>
              <Plus size={17} aria-hidden="true" /> Add Result
            </button>
          </>
        }
      />

      {error && <Alert tone="error" title="Something went wrong">{error}</Alert>}
      {success && <Alert tone="success" onDismiss={() => setSuccess(null)}>{success}</Alert>}

      <div className="admin-stats-grid">
        <div className="admin-stat admin-stat--gold">
          <span className="admin-stat__icon" aria-hidden="true"><Users size={20} /></span>
          <strong className="admin-stat__value">{String(stats.students).padStart(2, '0')}</strong>
          <span className="admin-stat__label">Students with Results</span>
        </div>
        <div className="admin-stat admin-stat--blue">
          <span className="admin-stat__icon" aria-hidden="true"><BookOpen size={20} /></span>
          <strong className="admin-stat__value">{String(stats.rows).padStart(2, '0')}</strong>
          <span className="admin-stat__label">Subject Result Rows</span>
        </div>
        <div className="admin-stat admin-stat--green">
          <span className="admin-stat__icon" aria-hidden="true"><TrendingUp size={20} /></span>
          <strong className="admin-stat__value">{stats.average.toFixed(1)}%</strong>
          <span className="admin-stat__label">Average Score</span>
        </div>
        <div className="admin-stat admin-stat--navy">
          <span className="admin-stat__icon" aria-hidden="true"><Layers size={20} /></span>
          <strong className="admin-stat__value">{String(stats.subjects).padStart(2, '0')}</strong>
          <span className="admin-stat__label">Subjects Offered</span>
        </div>
      </div>

      {preview && (
        <section id="report-preview" className="admin-report-preview">
          <ReportCard data={preview} onClose={() => setPreview(null)} />
        </section>
      )}

      {bulkCards && <BulkReportCards cards={bulkCards} onClose={() => setBulkCards(null)} />}

      <div className="admin-toolbar">
        <div className="admin-search">
          <Search size={17} aria-hidden="true" />
          <input type="search" placeholder="Search student, admission number or subject…" value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Search results" />
        </div>
        <div className="admin-toolbar__filters">
          <select value={classFilter} onChange={(event) => setClassFilter(event.target.value)} aria-label="Filter by class">
            {classes.map((item) => <option key={item} value={item}>{item === 'all' ? 'All classes' : item}</option>)}
          </select>
          <select value={sessionFilter} onChange={(event) => setSessionFilter(event.target.value)} aria-label="Filter by session">
            {sessions.map((item) => <option key={item} value={item}>{item === 'all' ? 'All sessions' : item}</option>)}
          </select>
          <select value={termFilter} onChange={(event) => setTermFilter(event.target.value)} aria-label="Filter by term">
            {terms.map((item) => <option key={item} value={item}>{item === 'all' ? 'All terms' : item}</option>)}
          </select>
          <span className="admin-toolbar__count">
            {filtered.length} rows · {filteredStudents.length} students{selectedKeys.size > 0 ? ` · ${selectedKeys.size} selected` : ''}
          </span>
          {filteredStudents.length > 0 && (
            <button
              type="button"
              className="btn btn--outline-navy btn--sm"
              onClick={() => setSelectedKeys(new Set(filteredStudents.map((student) => student.key)))}
            >
              Select All
            </button>
          )}
          {selectedKeys.size > 0 && (
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setSelectedKeys(new Set())}>
              Clear Selection
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <AdminLoading label="Loading results…" />
      ) : filtered.length === 0 ? (
        <div className="admin-card">
          <AdminEmpty icon={<Award size={28} />} title="No results match your filters" text="Add a result row or change the class, session and term filters." action={<button type="button" className="btn btn--navy btn--sm" onClick={openAdd}><Plus size={15} aria-hidden="true" /> Add Result</button>} />
        </div>
      ) : (
        <div className="admin-card">
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Class</th>
                  <th>Subject</th>
                  <th>Session / Term</th>
                  <th>CA1</th>
                  <th>CA2</th>
                  <th>Exam</th>
                  <th>Total</th>
                  <th>Grade</th>
                  <th><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => {
                  const total = resultTotal(row);
                  const grade = gradeFor(total);
                  return (
                    <tr key={row.id}>
                      <td>
                        <div className="result-student-cell">
                          <input
                            type="checkbox"
                            checked={selectedKeys.has(studentKey(row))}
                            onChange={() => toggleStudent(studentKey(row))}
                            aria-label={`Select ${row.student_name} for bulk report cards`}
                          />
                          <div>
                            <strong>{row.student_name}</strong>
                            <span>{row.admission_number}</span>
                          </div>
                        </div>
                      </td>
                      <td>{row.class_level}</td>
                      <td>{row.subject}</td>
                      <td>{row.session}<span>{row.term}</span></td>
                      <td>{row.ca1}</td>
                      <td>{row.ca2}</td>
                      <td>{row.exam}</td>
                      <td><strong>{total}</strong></td>
                      <td><span className={`grade-badge grade-badge--${grade.grade}`}>{grade.grade}</span></td>
                      <td>
                        <div className="admin-row-actions">
                          <button type="button" className="admin-icon-btn" title="Preview report card" aria-label={`Preview report card for ${row.student_name}`} onClick={() => openReport(row)}>
                            <Printer size={16} aria-hidden="true" />
                          </button>
                          <button type="button" className="admin-icon-btn" title="Edit" aria-label={`Edit ${row.subject} result for ${row.student_name}`} onClick={() => openEdit(row)}>
                            <Pencil size={16} aria-hidden="true" />
                          </button>
                          <button type="button" className="admin-icon-btn admin-icon-btn--danger" title="Delete" aria-label={`Delete ${row.subject} result for ${row.student_name}`} onClick={() => setDeleteTarget(row)}>
                            <Trash2 size={16} aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="admin-table-note">Tip: select the printer icon on any row to build and print that student’s full report card for the same session and term.</p>
        </div>
      )}

      {modalOpen &&
        createPortal(
          <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setModalOpen(false); }}>
            <div className="admin-modal admin-modal--wide" role="dialog" aria-modal="true" aria-labelledby="result-modal-title">
              <div className="admin-modal__head">
                <div>
                  <p className="eyebrow">{form.id ? 'Edit Result' : 'New Result'}</p>
                  <h2 id="result-modal-title">{form.id ? 'Edit subject result' : 'Add subject result'}</h2>
                </div>
                <button type="button" className="admin-icon-btn" onClick={() => setModalOpen(false)} aria-label="Close dialog" disabled={saving}><X size={20} aria-hidden="true" /></button>
              </div>
              <form className="admin-form" onSubmit={handleSubmit} noValidate>
                <div className="admin-modal__body">
                  {formError && <Alert tone="error">{formError}</Alert>}
                  <div className="admin-grid-2">
                    <AdminField label="Admission Number" htmlFor="result-form-admission">
                      <input id="result-form-admission" value={form.admission_number} onChange={(event) => setForm((c) => ({ ...c, admission_number: event.target.value.toUpperCase() }))} placeholder="FIMS/JSS1A/2026/0001" required />
                    </AdminField>
                    <AdminField label="Student Name" htmlFor="result-form-name">
                      <input id="result-form-name" value={form.student_name} onChange={(event) => setForm((c) => ({ ...c, student_name: event.target.value }))} required />
                    </AdminField>
                    <AdminField label="Class" htmlFor="result-form-class">
                      <input id="result-form-class" list="result-class-list" value={form.class_level} onChange={(event) => setForm((c) => ({ ...c, class_level: event.target.value }))} required />
                      <datalist id="result-class-list">{SCHOOL_CLASSES.map((item) => <option key={item} value={item} />)}</datalist>
                    </AdminField>
                    <AdminField label="Subject" htmlFor="result-form-subject">
                      <input id="result-form-subject" value={form.subject} onChange={(event) => setForm((c) => ({ ...c, subject: event.target.value }))} required />
                    </AdminField>
                    <AdminField label="Academic Session" htmlFor="result-form-session">
                      <input id="result-form-session" value={form.session} onChange={(event) => setForm((c) => ({ ...c, session: event.target.value }))} placeholder="2026/2027" required />
                    </AdminField>
                    <AdminField label="Term" htmlFor="result-form-term">
                      <select id="result-form-term" value={form.term} onChange={(event) => setForm((c) => ({ ...c, term: event.target.value }))}>
                        {TERMS.map((item) => <option key={item} value={item}>{item}</option>)}
                      </select>
                    </AdminField>
                    <AdminField label="CA1 (out of 20)" htmlFor="result-form-ca1">
                      <input id="result-form-ca1" type="number" min={0} max={20} step="0.5" value={form.ca1} onChange={(event) => setForm((c) => ({ ...c, ca1: event.target.value }))} required />
                    </AdminField>
                    <AdminField label="CA2 (out of 20)" htmlFor="result-form-ca2">
                      <input id="result-form-ca2" type="number" min={0} max={20} step="0.5" value={form.ca2} onChange={(event) => setForm((c) => ({ ...c, ca2: event.target.value }))} required />
                    </AdminField>
                    <AdminField label="Exam (out of 60)" htmlFor="result-form-exam">
                      <input id="result-form-exam" type="number" min={0} max={60} step="0.5" value={form.exam} onChange={(event) => setForm((c) => ({ ...c, exam: event.target.value }))} required />
                    </AdminField>
                    <div className="result-live-total" aria-live="polite">
                      <span>Total</span>
                      <strong>{formTotal} / 100</strong>
                      <em>Grade {formGrade.grade} · {formGrade.remark}</em>
                    </div>
                  </div>
                </div>
                <div className="admin-modal__foot">
                  <button type="button" className="btn btn--outline-navy" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</button>
                  <button type="submit" className="btn btn--gold" disabled={saving}>{saving ? <Spinner /> : <Award size={17} aria-hidden="true" />}{saving ? 'Saving…' : 'Save Result'}</button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this result row?"
        message={deleteTarget ? `${deleteTarget.subject} result for ${deleteTarget.student_name} (${deleteTarget.session}, ${deleteTarget.term}) will be permanently removed.` : ''}
        confirmLabel="Delete Result"
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
