import type { Role } from '../types';

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'Administrator',
  editor: 'Editor',
  teacher: 'Teacher',
  student: 'Student',
};

export function isStaffRole(role?: Role | null): boolean {
  return role === 'admin' || role === 'editor';
}

export function isPortalRole(role?: Role | null): boolean {
  return role === 'teacher' || role === 'student';
}

export function homeForRole(role?: Role | null): string {
  if (role === 'teacher' || role === 'student') return '/portal';
  return '/admin';
}

export function mapRole(value: unknown, fallback: Role = 'editor'): Role {
  if (value === 'admin' || value === 'editor' || value === 'teacher' || value === 'student') return value;
  return fallback;
}
