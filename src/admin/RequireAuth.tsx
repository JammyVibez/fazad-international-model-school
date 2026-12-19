import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { PageLoader } from '../components/Spinner';
import { useAuth } from '../context/AuthContext';

export function RequireAuth({ children, adminOnly = false }: { children: ReactNode; adminOnly?: boolean }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="admin-gate">
        <PageLoader label="Checking your session…" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" replace state={{ from: location }} />;
  }

  if (adminOnly && user.role !== 'admin') {
    return (
      <div className="admin-access-denied">
        <span className="admin-access-denied__icon" aria-hidden="true">
          <ShieldAlert size={30} />
        </span>
        <p className="eyebrow">Administrator Access Required</p>
        <h1>You do not have permission to view this page.</h1>
        <p>
          This section is limited to school administrators. Your account has editor access, which allows you to manage
          website content, gallery photos, news, and statistics.
        </p>
        <Link to="/admin" className="btn btn--navy">
          <ArrowLeft size={17} aria-hidden="true" />
          Back to Dashboard
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
