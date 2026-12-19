import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

interface PageHeroProps {
  title: string;
  subtitle?: string;
  image: string;
  crumb: string;
}

export function PageHero({ title, subtitle, image, crumb }: PageHeroProps) {
  return (
    <section className="page-hero" aria-labelledby="page-hero-title">
      <img className="page-hero__bg" src={image} alt="" aria-hidden="true" fetchPriority="high" />
      <div className="page-hero__overlay" aria-hidden="true" />
      <div className="container page-hero__content">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <span aria-current="page">{crumb}</span>
        </nav>
        <h1 id="page-hero-title" className="page-hero__title">
          {title}
        </h1>
        {subtitle && <p className="page-hero__subtitle">{subtitle}</p>}
      </div>
    </section>
  );
}
