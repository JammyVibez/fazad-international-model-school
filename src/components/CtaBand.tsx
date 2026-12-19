import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useSiteData } from '../context/DataContext';
import { phoneToTel } from '../lib/utils';
import { Reveal } from './Reveal';

export function CtaBand() {
  const { content } = useSiteData();
  const primaryPhone = content.contact.phones[0] ?? '';

  return (
    <section className="cta-band" aria-labelledby="cta-band-title">
      <img className="cta-band__bg" src={content.cta.image} alt="" aria-hidden="true" loading="lazy" />
      <div className="cta-band__overlay" aria-hidden="true" />
      <div className="container cta-band__inner">
        <Reveal>
          <p className="eyebrow eyebrow--light">{content.cta.eyebrow}</p>
          <h2 id="cta-band-title" className="cta-band__title">
            {content.cta.title}
          </h2>
          <p className="cta-band__text">{content.cta.description}</p>
          <div className="cta-band__actions">
            <Link to="/admissions#enquiry" className="btn btn--gold btn--lg">
              {content.cta.buttonLabel}
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
            {primaryPhone && (
              <a href={`tel:${phoneToTel(primaryPhone)}`} className="cta-band__phone">
                Or call <strong>{primaryPhone}</strong>
              </a>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
