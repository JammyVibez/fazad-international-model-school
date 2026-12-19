import { useCallback, useEffect, useMemo, useState } from 'react';
import { CreditCard, Eye, Search, Users } from 'lucide-react';
import { Alert } from './Alert';
import { IdCardPrintOverlay } from './StudentIdCard';
import { fetchStudents } from '../lib/schoolApi';
import { getErrorMessage } from '../lib/utils';import { useRealtimeTables } from '../lib/useRealtime';

import type { StudentSummary } from '../types';
import { AdminEmpty, AdminLoading } from '../admin/AdminUi';

export function IdCardManager({ fixedClass, intro }: { fixedClass?: string; intro?: string }) {
  const [students, setStudents] = useState<StudentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState(fixedClass ?? 'all');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [preview, setPreview] = useState<StudentSummary[] | null>(null);

  const load = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
    setError(null);
    try {
      const rows = await fetchStudents();
      setStudents(rows);
      setClassFilter((current) => fixedClass ?? current);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }, [fixedClass]);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeTables(['results'], () => {
    void load(true);
  });

  useEffect(() => {
    setSelected(new Set());
  }, [classFilter]);

  const classes = useMemo(() => ['all', ...Array.from(new Set(students.map((student) => student.class_level))).sort()], [students]);
  const activeClass = fixedClass ?? classFilter;

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return students.filter((student) => {
      if (activeClass !== 'all' && student.class_level !== activeClass) return false;
      if (query && !`${student.student_name} ${student.admission_number} ${student.class_level}`.toLowerCase().includes(query)) return false;
      return true;
    });
  }, [students, search, activeClass]);

  const toggle = (admissionNumber: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(admissionNumber)) next.delete(admissionNumber);
      else next.add(admissionNumber);
      return next;
    });
  };

  const openPreview = () => {
    const rows = selected.size > 0
      ? filtered.filter((student) => selected.has(student.admission_number))
      : filtered;
    if (rows.length === 0) {
      setError('No students match the current filters.');
      return;
    }
    setPreview(rows);
  };

  if (loading) return <AdminLoading label="Loading students…" />;

  return (
    <div className="id-card-manager">
      {error && <Alert tone="error" title="ID card error">{error}</Alert>}
      {intro && <p className="id-card-manager__intro">{intro}</p>}

      <div className="admin-toolbar">
        <div className="admin-search">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            placeholder="Search student, admission number or class…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search students for ID cards"
          />
        </div>
        <div className="admin-toolbar__filters">
          {!fixedClass && (
            <select value={classFilter} onChange={(event) => setClassFilter(event.target.value)} aria-label="Filter students by class">
              {classes.map((item) => (
                <option key={item} value={item}>{item === 'all' ? 'All classes' : item}</option>
              ))}
            </select>
          )}
          <span className="admin-toolbar__count">
            {filtered.length} students{selected.size > 0 ? ` · ${selected.size} selected` : ''}
          </span>
          <button
            type="button"
            className="btn btn--outline-navy btn--sm"
            onClick={() => setSelected(new Set(filtered.map((student) => student.admission_number)))}
            disabled={filtered.length === 0}
          >
            Select All
          </button>
          {selected.size > 0 && (
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setSelected(new Set())}>
              Clear
            </button>
          )}
          <button type="button" className="btn btn--navy btn--sm" onClick={openPreview} disabled={filtered.length === 0}>
            <CreditCard size={15} aria-hidden="true" />
            Preview / Print ({selected.size || filtered.length})
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="admin-card">
          <AdminEmpty icon={<Users size={28} />} title="No students found" text="Students appear here when result records exist for their class." />
        </div>
      ) : (
        <div className="admin-card">
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th><span className="sr-only">Select</span></th>
                  <th>Student</th>
                  <th>Admission No</th>
                  <th>Class</th>
                  <th><span className="sr-only">Preview</span></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((student) => (
                  <tr key={student.admission_number}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selected.has(student.admission_number)}
                        onChange={() => toggle(student.admission_number)}
                        aria-label={`Select ${student.student_name} for ID card`}
                      />
                    </td>
                    <td><strong>{student.student_name}</strong></td>
                    <td>{student.admission_number}</td>
                    <td>{student.class_level}</td>
                    <td>
                      <button
                        type="button"
                        className="admin-icon-btn"
                        title="Preview ID card"
                        aria-label={`Preview ID card for ${student.student_name}`}
                        onClick={() => setPreview([student])}
                      >
                        <Eye size={16} aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="admin-table-note">
            Select students to print a subset, or leave the selection empty to print every student that matches the filters.
          </p>
        </div>
      )}

      {preview && <IdCardPrintOverlay students={preview} onClose={() => setPreview(null)} />}
    </div>
  );
}
