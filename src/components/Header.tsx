import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ArrowRight, Award, BellRing, BookOpen, Briefcase, ChevronDown, ClipboardCheck, FileText, KeyRound, LogIn, MapPin, Menu, MessageCircle, Phone, Receipt, Store, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSiteData } from '../context/DataContext';
import { homeForRole } from '../lib/roles';
import { cn, phoneToTel } from '../lib/utils';
import { Logo } from './Logo';
import { SocialLinks } from './SocialLinks';

const NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'About Us', to: '/about' },
  { label: 'Academics', to: '/academics' },
  { label: 'Admissions', to: '/admissions' },
  { label: 'Gallery', to: '/gallery' },
  { label: 'News & Events', to: '/news' },
  { label: 'Contact', to: '/contact' },
];

const SERVICE_LINKS = [
  { label: 'Student Documents', to: '/student-documents', description: 'Admission form, letter & resumption items checklist', Icon: FileText },
  { label: 'WAEC & BECE Form', to: '/exam-registration', description: 'Register online for SSCE (SS 3) and BECE (JSS 3)', Icon: Award },
  { label: 'Staff Hub & Careers', to: '/staff-hub', description: 'Employment form & 7-level teacher career framework', Icon: Briefcase },
  { label: 'Fees & Receipts', to: '/fees', description: 'School, report card, software & sportswear fees', Icon: Receipt },
  { label: 'Online Exam', to: '/exam', description: 'Timed 5-subject exam with instant report card', Icon: ClipboardCheck },
  { label: 'Results Checker', to: '/results', description: 'Check and print a termly report card', Icon: Award },
  { label: 'Complaints Desk', to: '/complaints', description: 'Send a complaint directly to the owner on WhatsApp', Icon: MessageCircle },
  { label: 'PIN Shop', to: '/pin-shop', description: 'Request admission or result PINs', Icon: KeyRound },
  { label: 'Noticeboard', to: '/noticeboard', description: 'Current notices for students and parents', Icon: BellRing },
  { label: 'E-Learning', to: '/elearning', description: 'Learning resources and assignments', Icon: BookOpen },
  { label: 'School Store', to: '/marketplace', description: 'Reserve books, uniforms and stationery', Icon: Store },
];

export function Header() {
  const { content } = useSiteData();
  const { user } = useAuth();
  const portalHref = user ? homeForRole(user.role) : '/portal/login';
  const portalLabel = user ? 'Dashboard' : 'Portal Login';
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const location = useLocation();
  const closeRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const servicesRef = useRef<HTMLDivElement>(null);
  const serviceActive = SERVICE_LINKS.some((item) => location.pathname === item.to);

  const [firstWord, ...restWords] = content.school.name.split(' ');
  const restName = restWords.join(' ');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setServicesOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!servicesOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (servicesRef.current && !servicesRef.current.contains(event.target as Node)) setServicesOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setServicesOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [servicesOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    document.body.classList.add('no-scroll');
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        return;
      }
      if (event.key === 'Tab' && menuRef.current) {
        const focusable = menuRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.classList.remove('no-scroll');
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  return (
    <>
      <div className="topbar">
        <div className="container topbar__inner">
          <a
            className="topbar__item topbar__address"
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(content.contact.mapQuery)}`}
            target="_blank"
            rel="noreferrer"
          >
            <MapPin size={14} aria-hidden="true" />
            <span>{content.school.locationLine}</span>
          </a>
          <div className="topbar__right">
            <div className="topbar__phones">
              {content.contact.phones.map((phone) => (
                <a key={phone} className="topbar__item" href={`tel:${phoneToTel(phone)}`}>
                  <Phone size={13} aria-hidden="true" />
                  <span>{phone}</span>
                </a>
              ))}
            </div>
            <SocialLinks size={14} tone="light" className="topbar__socials" />
          </div>
        </div>
      </div>

      <header className={cn('site-header', scrolled && 'is-scrolled')}>
        <div className="container site-header__inner">
          <Link to="/" className="brand" aria-label={`${content.school.name} — home`}>
            <Logo className="brand__logo" />
            <span className="brand__text">
              <span className="brand__name">{firstWord}</span>
              <span className="brand__sub">{restName}</span>
            </span>
          </Link>

          <nav className="main-nav" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) => cn('main-nav__link', isActive && 'is-active')}
              >
                {item.label}
              </NavLink>
            ))}
            <div className="main-nav__services" ref={servicesRef}>
              <button
                type="button"
                className={cn('main-nav__link main-nav__services-toggle', (servicesOpen || serviceActive) && 'is-active')}
                aria-expanded={servicesOpen}
                aria-haspopup="true"
                onClick={() => setServicesOpen((open) => !open)}
              >
                Services
                <ChevronDown size={14} aria-hidden="true" />
              </button>
              {servicesOpen && (
                <div className="services-menu" role="menu" aria-label="School services">
                  {SERVICE_LINKS.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      role="menuitem"
                      className="services-menu__item"
                      onClick={() => setServicesOpen(false)}
                    >
                      <span className="services-menu__icon" aria-hidden="true"><item.Icon size={18} /></span>
                      <span>
                        <strong>{item.label}</strong>
                        <small>{item.description}</small>
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </nav>

          <div className="site-header__actions">
            <Link to={portalHref} className="btn btn--outline-navy btn--sm header-portal">
              <LogIn size={15} aria-hidden="true" />
              <span className="header-portal__label">{portalLabel}</span>
            </Link>
            <Link to="/admissions#enquiry" className="btn btn--gold btn--sm header-apply">
              Apply Now
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <button
              type="button"
              className="hamburger"
              aria-label="Open navigation menu"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen(true)}
            >
              <Menu size={26} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div
          id="mobile-menu"
          className="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          ref={menuRef}
        >
          <div className="mobile-menu__top">
            <Link to="/" className="brand brand--light" onClick={() => setMenuOpen(false)}>
              <span className="brand__logo-wrap brand__logo-wrap--light">
                <Logo className="brand__logo" />
              </span>
              <span className="brand__text">
                <span className="brand__name">{firstWord}</span>
                <span className="brand__sub">{restName}</span>
              </span>
            </Link>
            <button
              ref={closeRef}
              type="button"
              className="mobile-menu__close"
              onClick={() => setMenuOpen(false)}
              aria-label="Close navigation menu"
            >
              <X size={26} aria-hidden="true" />
            </button>
          </div>

          <nav className="mobile-nav" aria-label="Mobile primary navigation">
            {NAV_ITEMS.map((item, index) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) => cn('mobile-nav__link', isActive && 'is-active')}
                onClick={() => setMenuOpen(false)}
              >
                <span className="mobile-nav__index">{String(index + 1).padStart(2, '0')}</span>
                {item.label}
                <ArrowRight size={18} aria-hidden="true" />
              </NavLink>
            ))}
          </nav>

          <div className="mobile-services">
            <p className="mobile-services__title">School Services</p>
            <div className="mobile-services__grid">
              {SERVICE_LINKS.map((item) => (
                <Link key={item.to} to={item.to} className="mobile-services__link" onClick={() => setMenuOpen(false)}>
                  <item.Icon size={17} aria-hidden="true" />
                  {item.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="mobile-menu__footer">
            <Link to={portalHref} className="btn btn--outline-light btn--block" onClick={() => setMenuOpen(false)}>
              <LogIn size={17} aria-hidden="true" />
              {portalLabel}
            </Link>
            <Link to="/admissions#enquiry" className="btn btn--gold btn--block" onClick={() => setMenuOpen(false)}>
              Apply Now
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <div className="mobile-menu__contact">
              {content.contact.phones.map((phone) => (
                <a key={phone} href={`tel:${phoneToTel(phone)}`}>
                  <Phone size={15} aria-hidden="true" />
                  {phone}
                </a>
              ))}
            </div>
            <p className="mobile-menu__motto">{content.school.motto}</p>
            <SocialLinks size={17} tone="light" />
          </div>
        </div>
      )}
    </>
  );
}
