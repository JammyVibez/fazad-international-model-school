import { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  BarChart3,
  BellRing,
  BookOpen,
  BookOpenCheck,
  CalendarCheck,
  ChevronRight,
  ClipboardCheck,
  CreditCard,
  ExternalLink,
  FileText,
  GraduationCap,
  Images,
  Inbox,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Newspaper,
  Receipt,
  ShoppingBag,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { Seo } from '../components/Seo';
import { PageLoader } from '../components/Spinner';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS } from '../lib/roles';
import { cn, getErrorMessage, initials } from '../lib/utils';

const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', Icon: LayoutDashboard, end: true, adminOnly: false },
  { to: '/admin/content', label: 'Website Content', Icon: FileText, end: false, adminOnly: false },
  { to: '/admin/gallery', label: 'Gallery', Icon: Images, end: false, adminOnly: false },
  { to: '/admin/news', label: 'News & Events', Icon: Newspaper, end: false, adminOnly: false },
  { to: '/admin/statistics', label: 'Statistics', Icon: BarChart3, end: false, adminOnly: false },
  { to: '/admin/notices', label: 'Noticeboard', Icon: BellRing, end: false, adminOnly: false },
  { to: '/admin/elearning', label: 'E-Learning', Icon: BookOpenCheck, end: false, adminOnly: false },
  { to: '/admin/attendance', label: 'Attendance', Icon: CalendarCheck, end: false, adminOnly: true },
  { to: '/admin/admissions', label: 'Admissions', Icon: GraduationCap, end: false, adminOnly: true },
  { to: '/admin/students', label: 'Students', Icon: Users, end: false, adminOnly: true },
  { to: '/admin/teachers', label: 'Teachers', Icon: BookOpen, end: false, adminOnly: true },
  { to: '/admin/results', label: 'Results', Icon: ClipboardCheck, end: false, adminOnly: true },
  { to: '/admin/exams', label: 'Online Exams', Icon: BookOpenCheck, end: false, adminOnly: false },
  { to: '/admin/waec', label: 'WAEC & BECE', Icon: Award, end: false, adminOnly: true },
  { to: '/admin/fees', label: 'Fees & Receipts', Icon: Receipt, end: false, adminOnly: true },
  { to: '/admin/id-cards', label: 'ID Cards', Icon: CreditCard, end: false, adminOnly: true },
  { to: '/admin/pins', label: 'PIN Codes', Icon: KeyRound, end: false, adminOnly: true },
  { to: '/admin/marketplace', label: 'School Store', Icon: ShoppingBag, end: false, adminOnly: true },
  { to: '/admin/inbox', label: 'Internal Mail', Icon: Mail, end: false, adminOnly: false },
  { to: '/admin/messages', label: 'Contact Messages', Icon: Inbox, end: false, adminOnly: true },
  { to: '/admin/team', label: 'Team & Roles', Icon: UserCog, end: false, adminOnly: true },
];

const PAGE_TITLES: Record<string, string> = {
  '/admin': 'Dashboard',
  '/admin/content': 'Website Content',
  '/admin/gallery': 'Gallery Manager',
  '/admin/news': 'News & Events',
  '/admin/statistics': 'Homepage Statistics',
  '/admin/notices': 'Noticeboard',
  '/admin/elearning': 'E-Learning',
  '/admin/attendance': 'Attendance',
  '/admin/id-cards': 'Student ID Cards',
  '/admin/inbox': 'Internal Mail',
  '/admin/results': 'Results',
  '/admin/exams': 'Online Exams',
  '/admin/waec': 'WAEC & BECE',
  '/admin/fees': 'Fees & Receipts',
  '/admin/pins': 'PIN Codes',
  '/admin/marketplace': 'School Store',
  '/admin/admissions': 'Admissions',
  '/admin/students': 'Students Directory',
  '/admin/teachers': 'Teachers Directory',
  '/admin/messages': 'Contact Messages',
  '/admin/team': 'Team & Roles',
};

export function AdminLayout() {
  const { user, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  const visibleItems = NAV_ITEMS.filter((item) => !item.adminOnly || user?.role === 'admin');
  const pageTitle = PAGE_TITLES[location.pathname] ?? 'Admin Console';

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
      navigate('/admin/login', { replace: true });
    } catch (error) {
      setSignOutError(getErrorMessage(error));
      setSigningOut(false);
    }
  };

  return (
    <div className="admin-shell">
      <Seo title={`${pageTitle} | Admin`} description="Secure administration console for FAZAD INTERNATIONAL MODEL SCHOOL." />
      <a className="skip-link" href="#admin-main">
        Skip to admin content
      </a>

      {sidebarOpen && (
        <button
          type="button"
          className="admin-sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={cn('admin-sidebar', sidebarOpen && 'is-open')} aria-label="Admin navigation">
        <div className="admin-sidebar__brand">
          <Link to="/admin" className="admin-brand">
            <span className="admin-brand__logo-wrap">
              <Logo className="admin-brand__logo" />
            </span>
            <span>
              <strong>FAZAD</strong>
              <span>Admin Console</span>
            </span>
          </Link>
          <button
            type="button"
            className="admin-sidebar__close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={22} aria-hidden="true" />
          </button>
        </div>

        <div className="admin-sidebar__section-label">Manage School</div>
        <nav className="admin-nav" aria-label="Admin sections">
          {visibleItems.map(({ to, label, Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => cn('admin-nav__link', isActive && 'is-active')}
            >
              <Icon size={18} aria-hidden="true" />
              <span>{label}</span>
              {to === '/admin' && <ChevronRight size={15} className="admin-nav__chevron" aria-hidden="true" />}
            </NavLink>
          ))}
        </nav>

        <div className="admin-sidebar__footer">
          <div className="admin-user-card">
            <span className="admin-avatar" aria-hidden="true">
              {initials(user?.fullName || user?.email || 'Staff')}
            </span>
            <div className="admin-user-card__text">
              <strong>{user?.fullName || 'Staff member'}</strong>
              <span className="admin-role-badge">{ROLE_LABELS[user?.role ?? 'editor']}</span>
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
              aria-label="Open admin navigation"
              aria-expanded={sidebarOpen}
            >
              <Menu size={22} aria-hidden="true" />
            </button>
            <div>
              <p className="admin-topbar__crumb">Admin Console</p>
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
                {initials(user?.fullName || user?.email || 'Staff')}
              </span>
              <span className="admin-topbar__user-text">
                <strong>{user?.fullName}</strong>
                <span>{ROLE_LABELS[user?.role ?? 'editor']}</span>
              </span>
            </span>
          </div>
        </header>

        <main id="admin-main" className="admin-main">
          <div className="admin-content">
            <Suspense fallback={<PageLoader label="Loading admin page…" />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
}
