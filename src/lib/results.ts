import type { ResultRow } from '../types';

export interface GradeInfo {
  grade: string;
  remark: string;
  point: number;
}

export interface ComputedSubject {
  subject: string;
  ca1: number;
  ca2: number;
  exam: number;
  total: number;
  grade: string;
  remark: string;
  point: number;
  minimum: number;
  maximum: number;
  classAverage: number;
  position: string;
}

export interface ReportCardData {
  admissionNumber: string;
  studentName: string;
  className: string;
  session: string;
  term: string;
  subjects: ComputedSubject[];
  total: number;
  average: number;
  gpa: number;
  overallGrade: string;
  overallRemark: 'PASS' | 'FAIL';
  principalComment: string;
  teacherComment: string;
  classPosition: string;
  classLowest: number;
  classHighest: number;
  classSize: number;
  attendance: { present: number; absent: number; late: number };
  conduct: string;
  title: string;
  passportPath?: string;
  passportUrl?: string;
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function gradeFor(total: number): GradeInfo {
  if (total >= 80) return { grade: 'A', remark: 'Excellent', point: 5 };
  if (total >= 70) return { grade: 'B', remark: 'Very Good', point: 4 };
  if (total >= 60) return { grade: 'C', remark: 'Good', point: 3 };
  if (total >= 50) return { grade: 'D', remark: 'Pass', point: 2 };
  if (total >= 40) return { grade: 'E', remark: 'Fair', point: 1 };
  return { grade: 'F', remark: 'Fail', point: 0 };
}

export function reportTitleForTerm(term: string): string {
  if (term === 'First Term') return 'NEW TERM RESULT';
  if (term === 'Second Term') return 'MID TERM RESULT';
  return 'END OF TERM RESULT';
}

export function resultTotal(row: Pick<ResultRow, 'ca1' | 'ca2' | 'exam'>): number {
  return round2(Number(row.ca1 || 0) + Number(row.ca2 || 0) + Number(row.exam || 0));
}

function competitionRank(value: number, values: number[]): number {
  const sorted = [...values].sort((a, b) => b - a);
  return sorted.findIndex((item) => item === value) + 1;
}

function ordinal(position: number, total: number): string {
  if (!position || !total) return '—';
  const mod10 = position % 10;
  const mod100 = position % 100;
  const suffix = mod10 === 1 && mod100 !== 11 ? 'st' : mod10 === 2 && mod100 !== 12 ? 'nd' : mod10 === 3 && mod100 !== 13 ? 'rd' : 'th';
  return `${position}${suffix} / ${total}`;
}

function principalComment(average: number, overallGrade: string): string {
  if (average >= 70) return 'A Very Good Result, keep it up.';
  if (average >= 50) return 'A Good Result. Work harder for higher scores.';
  if (overallGrade === 'F' || average < 40) return 'Poor Result. Extra effort is required next term.';
  return 'Fair Result. Improve in weaker subjects.';
}

function overallGradeFromGpa(gpa: number): string {
  if (gpa >= 4.5) return 'A';
  if (gpa >= 3.5) return 'B';
  if (gpa >= 2.5) return 'C';
  if (gpa >= 1.5) return 'D';
  return 'F';
}

/**
 * Build a full report card from one student's rows and all class rows for the
 * same class, session and term. Classmates are grouped by admission number.
 */
export function buildReportCard(
  studentRows: ResultRow[],
  classRows: ResultRow[],
  attendance?: { present: number; absent: number; late: number },
): ReportCardData | null {
  if (studentRows.length === 0) return null;
  const first = studentRows[0];

  // One total per classmate for overall ranking.
  const totalsByStudent = new Map<string, number>();
  for (const row of classRows) {
    totalsByStudent.set(row.admission_number, (totalsByStudent.get(row.admission_number) ?? 0) + resultTotal(row));
  }
  const classTotals = [...totalsByStudent.values()];
  const total = round2(studentRows.reduce((sum, row) => sum + resultTotal(row), 0));
  const average = round2(total / studentRows.length);

  const subjects: ComputedSubject[] = studentRows.map((row) => {
    const rowTotal = resultTotal(row);
    const info = gradeFor(rowTotal);
    const peers = classRows.filter((item) => item.subject.toLowerCase() === row.subject.toLowerCase());
    const peerTotals = peers.map(resultTotal);
    const min = peerTotals.length ? Math.min(...peerTotals) : rowTotal;
    const max = peerTotals.length ? Math.max(...peerTotals) : rowTotal;
    const avg = peerTotals.length ? round2(peerTotals.reduce((a, b) => a + b, 0) / peerTotals.length) : rowTotal;
    return {
      subject: row.subject,
      ca1: Number(row.ca1),
      ca2: Number(row.ca2),
      exam: Number(row.exam),
      total: rowTotal,
      grade: info.grade,
      remark: info.remark,
      point: info.point,
      minimum: min,
      maximum: max,
      classAverage: avg,
      position: ordinal(competitionRank(rowTotal, peerTotals), peerTotals.length),
    };
  });

  const gpa = round2(subjects.reduce((sum, item) => sum + item.point, 0) / subjects.length);
  const overallGrade = overallGradeFromGpa(gpa);
  const position = competitionRank(total, classTotals);
  const classSize = totalsByStudent.size;

  return {
    admissionNumber: first.admission_number,
    studentName: first.student_name,
    className: first.class_level,
    session: first.session,
    term: first.term,
    subjects,
    total,
    average,
    gpa,
    overallGrade,
    overallRemark: average >= 50 ? 'PASS' : 'FAIL',
    principalComment: principalComment(average, overallGrade),
    teacherComment: 'Satisfactory progress this term.',
    classPosition: ordinal(position, classSize),
    classLowest: classTotals.length ? Math.min(...classTotals) : total,
    classHighest: classTotals.length ? Math.max(...classTotals) : total,
    classSize,
    attendance: attendance ?? { present: 0, absent: 0, late: 0 },
    conduct: 'Good',
    title: reportTitleForTerm(first.term),
  };
}
