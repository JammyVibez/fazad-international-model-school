import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Check, Sparkles } from 'lucide-react';
import { CtaBand } from '../components/CtaBand';
import { PageHero } from '../components/PageHero';
import { Reveal } from '../components/Reveal';
import { SectionHeading } from '../components/SectionHeading';
import { Seo } from '../components/Seo';
import { useSiteData } from '../context/DataContext';

export function AcademicsPage() {
  const { content } = useSiteData();
  const { academics } = content;

  return (
    <>
      <Seo
        title="Academics"
        description="Explore the academic programmes at FAZAD INTERNATIONAL MODEL SCHOOL: Nursery, Primary, Junior Secondary and Senior Secondary education in Niger State."
        image={content.banners.academics || '/images/library.webp'}
      />
      <PageHero
        title="Academics"
        subtitle="A complete, well-rounded education that builds knowledge, character and confidence at every stage."
        image={content.banners.academics || '/images/library.webp'}
        crumb="Academics"
      />

      <section className="section academics-intro" aria-labelledby="academics-intro-title">
        <div className="container academics-intro__grid">
          <Reveal>
            <SectionHeading eyebrow="Our Academic Programmes" title="A pathway for every stage of learning" intro={academics.intro} />
            <p className="academics-intro__philosophy">
              <Sparkles size={18} aria-hidden="true" />
              <span>{academics.philosophy}</span>
            </p>
          </Reveal>
          <Reveal delay={100}>
            <nav className="level-jump" aria-label="Jump to an academic level">
              <span className="level-jump__label">Explore each level</span>
              {academics.details.map((level, index) => (
                <a key={level.id} href={`#${level.id}`} className="level-jump__link">
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  {level.name}
                  <ArrowRight size={16} aria-hidden="true" />
                </a>
              ))}
            </nav>
          </Reveal>
        </div>
      </section>

      {academics.details.map((level, index) => (
        <section
          key={level.id}
          id={level.id}
          className={`section academic-detail ${index % 2 === 1 ? 'academic-detail--alt' : ''}`}
          aria-labelledby={`${level.id}-title`}
        >
          <div className="container academic-detail__grid">
            <Reveal className={`academic-detail__visual ${index % 2 === 1 ? 'academic-detail__visual--right' : ''}`}>
              <figure>
                <img
                  src={level.image}
                  alt={`Illustrative photograph for ${level.name}`}
                  loading="lazy"
                  decoding="async"
                />
                <figcaption>
                  <span>{level.ageRange}</span>
                  {level.name}
                </figcaption>
              </figure>
              <div className="academic-detail__index" aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </div>
            </Reveal>

            <Reveal className="academic-detail__copy" delay={100}>
              <p className="eyebrow">Academic Level {String(index + 1).padStart(2, '0')}</p>
              <h2 id={`${level.id}-title`} className="section-title">
                {level.name}
              </h2>
              <p className="academic-detail__overview">{level.overview}</p>

              <div className="academic-detail__block">
                <h3>
                  <BookOpen size={18} aria-hidden="true" />
                  Learning Approach
                </h3>
                <p>{level.approach}</p>
              </div>

              <div className="academic-detail__columns">
                <div className="academic-detail__block">
                  <h3>Educational Objectives</h3>
                  <ul className="check-list">
                    {level.objectives.map((item) => (
                      <li key={item}>
                        <span aria-hidden="true">
                          <Check size={13} />
                        </span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="academic-detail__block">
                  <h3>Developmental Benefits</h3>
                  <ul className="check-list">
                    {level.benefits.map((item) => (
                      <li key={item}>
                        <span aria-hidden="true">
                          <Check size={13} />
                        </span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="academic-detail__block">
                <h3>Subjects & Activities</h3>
                <div className="chip-list">
                  {level.subjects.map((subject) => (
                    <span key={subject} className="chip">
                      {subject}
                    </span>
                  ))}
                </div>
              </div>

              <div className="academic-detail__actions">
                <Link to="/admissions#enquiry" className="btn btn--navy">
                  Apply for {level.name.replace(' Education', '').replace(' School', '')}
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
                <Link to="/admissions#faqs" className="text-link">
                  Admissions FAQs
                </Link>
              </div>
            </Reveal>
          </div>
        </section>
      ))}

      <CtaBand />
    </>
  );
}
