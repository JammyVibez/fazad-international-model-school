import { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  BookOpenCheck,
  CalendarCheck,
  ClipboardCheck,
  CreditCard,
  ExternalLink,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Receipt,
  X,
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { Seo } from '../components/Seo';
import { PageLoader } from '../components/Spinner';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS } from '../lib/roles';
import { cn, getErrorMessage, initials } from '../lib/utils';

const TEACHER_NAV = [
  { to: '/portal', label: 'Dashboard', Icon: LayoutDashboard, end: true },
  { to: '/portal/career', label: 'My Career & Letter', Icon: GraduationCap, end: false },
  { to: '/portal/workshop', label: 'Staff Workshop', Icon: Award, end: false },
  { to: '/portal/attendance', label: 'Class Attendance', Icon: CalendarCheck, end: false },
  { to: '/portal/results', label: 'Class Results', Icon: ClipboardCheck, end: false },
  { to: '/portal/assignments', label: 'Assignments', Icon: BookOpenCheck, end: false },
  { to: '/portal/id-cards', label: 'Class ID Cards', Icon: CreditCard, end: false },
  { to: '/portal/messages', label: 'Messages', Icon: Mail, end: false },
];

const STUDENT_NAV = [
  { to: '/portal', label: 'Dashboard', Icon: LayoutDashboard, end: true },
  { to: '/portal/documents', label: 'Forms & Resumption', Icon: FileText, end: false },
  { to: '/exam-registration', label: 'WAEC / BECE Form', Icon: Award, end: false },
  { to: '/portal/results', label: 'My Results', Icon: ClipboardCheck, end: false },
  { to: '/portal/attendance', label: 'My Attendance', Icon: CalendarCheck, end: false },
  { to: '/portal/assignments', label: 'Assignments', Icon: BookOpenCheck, end: false },
  { to: '/portal/id-cards', label: 'My ID Card', Icon: CreditCard, end: false },
  { to: '/portal/messages', label: 'Messages', Icon: Mail, end: false },
  { to: '/exam', label: 'Online Exam', Icon: ClipboardCheck, end: false },
  { to: '/fees', label: 'Fees & Receipts', Icon: Receipt, end: false },
];

const PAGE_TITLES: Record<string, string> = {
  '/portal': 'Dashboard',
  '/portal/career': 'My Career Profile',
  '/portal/workshop': 'Staff Workshop',
  '/portal/documents': 'Forms & Resumption Pack',
  '/portal/attendance': 'Attendance',
  '/portal/results': 'Results',
  '/portal/assignments': 'Assignments',
  '/portal/id-cards': 'Student ID Card',
  '/portal/messages': 'Messages',
};

export function PortalLayout() {
  const { user, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const isTeacher = user?.role === 'teacher';
  const navItems = isTeacher ? TEACHER_NAV : STUDENT_NAV;
  const pageTitle = PAGE_TITLES[location.pathname] ?? 'School Portal';

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen]);

  const handleSignOut = async () => {
    setSigningOut(true);
    setSignOutError(null);
    try {
      await signOut();
      navigate('/portal/login', { replace: true });
    } catch (error) {
      setSignOutError(getErrorMessage(error));
      setSigningOut(false);
    }
  };

  return (
    <div className="admin-shell portal-shell">
      <Seo title={`${pageTitle} | ${isTeacher ? 'Teacher' : 'Student'} Portal`} description="FAZAD INTERNATIONAL MODEL SCHOOL portal." />
      {sidebarOpen && (
        <button type="button" className="admin-sidebar-backdrop" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />
      )}

      <aside className={cn('admin-sidebar', sidebarOpen && 'is-open')} aria-label="Portal navigation">
        <div className="admin-sidebar__brand">
          <Link to="/portal" className="admin-brand">
            <span className="admin-brand__logo-wrap">
              <Logo className="admin-brand__logo" />
            </span>
            <span>
              <strong>FAZAD</strong>
              <span>{isTeacher ? 'Teacher Portal' : 'Student Portal'}</span>
            </span>
          </Link>
          <button type="button" className="admin-sidebar__close" onClick={() => setSidebarOpen(false)} aria-label="Close navigation menu">
            <X size={22} aria-hidden="true" />
          </button>
        </div>

        <div className="admin-sidebar__section-label">{isTeacher ? 'Manage Classes' : 'My School'}</div>
        <nav className="admin-nav" aria-label="Portal sections">
          {navItems.map(({ to, label, Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => cn('admin-nav__link', isActive && 'is-active')}
            >
              <Icon size={18} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="admin-sidebar__footer">
          <div className="admin-user-card">
            <span className="admin-avatar" aria-hidden="true">
              {initials(user?.fullName || user?.email || 'Member')}
            </span>
            <div className="admin-user-card__text">
              <strong>{user?.fullName || 'Portal member'}</strong>
              <span className="admin-role-badge">{ROLE_LABELS[user?.role ?? 'student']}</span>
            </div>
          </div>
          {signOutError && <p className="admin-sidebar__error">{signOutError}</p>}
          <button type="button" className="admin-signout" onClick={() => void handleSignOut()} disabled={signingOut}>
            <LogOut size={17} aria-hidden="true" />
            {signingOut ? 'Signing out…' : 'Sign Out'}
          </button>
        </div>
      </aside>

      <div className="admin-body">
        <header className="admin-topbar">
          <div className="admin-topbar__left">
            <button
              type="button"
              className="admin-menu-button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open portal navigation"
              aria-expanded={sidebarOpen}
            >
              <Menu size={22} aria-hidden="true" />
            </button>
            <div>
              <p className="admin-topbar__crumb">{isTeacher ? 'Teacher Portal' : 'Student Portal'}</p>
              <h2>{pageTitle}</h2>
            </div>
          </div>
          <div className="admin-topbar__right">
            <Link to="/" className="admin-topbar__link">
              <ExternalLink size={15} aria-hidden="true" />
              View Website
            </Link>
            <span className="admin-topbar__user">
              <span className="admin-avatar admin-avatar--sm" aria-hidden="true">
                {initials(user?.fullName || user?.email || 'Member')}
              </span>
              <span className="admin-topbar__user-text">
                <strong>{user?.fullName}</strong>
                <span>{ROLE_LABELS[user?.role ?? 'student']}</span>
              </span>
            </span>
          </div>
        </header>

        <main id="portal-main" className="admin-main">
          <div className="admin-content">
            <Suspense fallback={<PageLoader label="Loading portal page…" />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
}
