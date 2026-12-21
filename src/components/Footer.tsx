import { Link } from 'react-router-dom';
import { ArrowUpRight, Clock, Lock, MapPin, Phone } from 'lucide-react';
import { useSiteData } from '../context/DataContext';
import { phoneToTel } from '../lib/utils';
import { Logo } from './Logo';
import { SocialLinks } from './SocialLinks';

const QUICK_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'About Us', to: '/about' },
  { label: 'Academics', to: '/academics' },
  { label: 'Admissions', to: '/admissions' },
  { label: 'Gallery', to: '/gallery' },
  { label: 'News & Events', to: '/news' },
  { label: 'Noticeboard', to: '/noticeboard' },
  { label: 'E-Learning', to: '/elearning' },
  { label: 'Results Checker', to: '/results' },
  { label: 'Online Exam', to: '/exam' },
  { label: 'WAEC & BECE Form', to: '/exam-registration' },
  { label: 'Student Documents', to: '/student-documents' },
  { label: 'Staff Hub & Careers', to: '/staff-hub' },
  { label: 'Fees & Receipts', to: '/fees' },
  { label: 'Complaints Desk', to: '/complaints' },
  { label: 'PIN Shop', to: '/pin-shop' },
  { label: 'School Store', to: '/marketplace' },
  { label: 'Contact', to: '/contact' },
];

export function Footer() {
  const { content } = useSiteData();
  const [firstWord, ...restWords] = content.school.name.split(' ');

  return (
    <footer className="site-footer">
      <div className="site-footer__accent" aria-hidden="true" />
      <div className="container site-footer__grid">
        <div className="footer-brand">
          <div className="footer-brand__top">
            <span className="footer-brand__logo-wrap">
              <Logo className="footer-brand__logo" />
            </span>
            <div>
              <p className="footer-brand__name">{firstWord}</p>
              <p className="footer-brand__sub">{restWords.join(' ')}</p>
            </div>
          </div>
          <p className="footer-brand__motto">{content.school.motto}</p>
          <p className="footer-brand__desc">{content.school.footerDescription}</p>
          <SocialLinks size={17} tone="light" />
        </div>

        <div className="footer-col">
          <h2 className="footer-col__title">Quick Links</h2>
          <ul className="footer-links">
            {QUICK_LINKS.map((link) => (
              <li key={link.to}>
                <Link to={link.to}>{link.label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="footer-col">
          <h2 className="footer-col__title">Contact Us</h2>
          <ul className="footer-contact">
            <li>
              <MapPin size={17} aria-hidden="true" />
              <span>
                {content.contact.addressLines.map((line) => (
                  <span key={line} className="footer-contact__line">
                    {line}
                  </span>
                ))}
              </span>
            </li>
            {content.contact.phones.map((phone) => (
              <li key={phone}>
                <Phone size={17} aria-hidden="true" />
                <a href={`tel:${phoneToTel(phone)}`}>{phone}</a>
              </li>
            ))}
          </ul>
        </div>

        <div className="footer-col">
          <h2 className="footer-col__title">School Hours</h2>
          <ul className="footer-hours">
            {content.contact.hours.map((item) => (
              <li key={item.day}>
                <Clock size={16} aria-hidden="true" />
                <span>
                  <strong>{item.day}</strong>
                  <span>{item.time}</span>
                </span>
              </li>
            ))}
          </ul>
          <Link to="/admissions#enquiry" className="footer-apply">
            Begin an admission enquiry
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="site-footer__bottom">
        <div className="container site-footer__bottom-inner">
          <p>{content.footer.copyright}</p>
          <p className="site-footer__note">
            Photographs are illustrative placeholders until replaced with official school images.
          </p>
          <Link to="/portal/login" className="site-footer__admin">
            <Lock size={13} aria-hidden="true" />
            Staff & Portal Login
          </Link>
        </div>
      </div>
    </footer>
  );
}
