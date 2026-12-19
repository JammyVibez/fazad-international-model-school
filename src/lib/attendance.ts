import type { AttendanceRecord, AttendanceStatus } from '../types';

export interface AttendanceSummary {
  present: number;
  absent: number;
  late: number;
  total: number;
  rate: number;
}

export function normalizeAdmission(value: string): string {
  return value.toUpperCase().replace(/\s+/g, '');
}

export function attendanceSummary(records: AttendanceRecord[]): AttendanceSummary {
  const present = records.filter((row) => row.status === 'present').length;
  const absent = records.filter((row) => row.status === 'absent').length;
  const late = records.filter((row) => row.status === 'late').length;
  const total = present + absent + late;
  const rate = total ? Math.round(((present + late) / total) * 100) : 0;
  return { present, absent, late, total, rate };
}

export function attendanceForStudent(records: AttendanceRecord[], admissionNumber: string): AttendanceRecord[] {
  const target = normalizeAdmission(admissionNumber);
  return records
    .filter((row) => normalizeAdmission(row.admission_number) === target)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function attendanceLabel(status: AttendanceStatus): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}
