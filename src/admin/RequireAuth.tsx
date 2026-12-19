import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { PageLoader } from '../components/Spinner';
import { useAuth } from '../context/AuthContext';
import { homeForRole, ROLE_LABELS } from '../lib/roles';
import type { Role } from '../types';

export function RequireAuth({
  children,
  adminOnly = false,
  roles,
}: {
  children: ReactNode;
  adminOnly?: boolean;
  roles?: Role[];
}) {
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
    return <Navigate to={location.pathname.startsWith('/portal') ? '/portal/login' : '/admin/login'} replace state={{ from: location }} />;
  }

  const allowed = adminOnly ? user.role === 'admin' : !roles || roles.includes(user.role);

  if (!allowed) {
    return (
      <div className="admin-access-denied">
        <span className="admin-access-denied__icon" aria-hidden="true">
          <ShieldAlert size={30} />
        </span>
        <p className="eyebrow">Access Not Available</p>
        <h1>This page is not open to your account.</h1>
        <p>
          You are signed in as {ROLE_LABELS[user.role]}. This section is limited to another school role. Return to
          your own dashboard to continue.
        </p>
        <Link to={homeForRole(user.role)} className="btn btn--navy">
          <ArrowLeft size={17} aria-hidden="true" />
          Back to My Dashboard
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
