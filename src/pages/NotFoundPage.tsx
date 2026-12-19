import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { Seo } from '../components/Seo';

export function NotFoundPage() {
  return (
    <>
      <Seo title="Page Not Found" description="The page you requested could not be found." />
      <section className="section not-found">
        <div className="container narrow not-found__inner">
          <span className="not-found__icon" aria-hidden="true">
            <Compass size={34} />
          </span>
          <p className="eyebrow">Error 404</p>
          <h1 className="section-title">This page could not be found.</h1>
          <p className="section-intro">
            The page may have been moved or removed. Return to the homepage or explore our school website.
          </p>
          <div className="not-found__actions">
            <Link to="/" className="btn btn--navy">
              <ArrowLeft size={17} aria-hidden="true" />
              Back to Home
            </Link>
            <Link to="/contact" className="btn btn--outline-navy">
              Contact Us
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
