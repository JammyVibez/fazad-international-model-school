import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BellRing,
  BookOpen,
  Building2,
  Camera,
  Check,
  KeyRound,
  Store,
  GraduationCap,
  HeartHandshake,
  Laptop,
  Quote,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { CountUp } from '../components/CountUp';
import { Lightbox } from '../components/Lightbox';
import { PostCard } from '../components/PostCard';
import { Reveal } from '../components/Reveal';
import { SectionHeading } from '../components/SectionHeading';
import { Seo } from '../components/Seo';
import { useSiteData } from '../context/DataContext';
import { phoneToTel } from '../lib/utils';
import type { GalleryItem } from '../types';

const WHY_ICONS = [Award, GraduationCap, ShieldCheck, Building2, Laptop, HeartHandshake];

const SERVICE_LINKS = [
  { label: 'Results Checker', to: '/results', description: 'View and print a termly report card with a result PIN.', Icon: Award },
  { label: 'PIN Shop', to: '/pin-shop', description: 'Request an admission or result PIN for collection.', Icon: KeyRound },
  { label: 'Noticeboard', to: '/noticeboard', description: 'Read the latest notices for students and parents.', Icon: BellRing },
  { label: 'E-Learning', to: '/elearning', description: 'Find learning resources and take-home assignments.', Icon: BookOpen },
  { label: 'School Store', to: '/marketplace', description: 'Reserve books, uniforms, stationery and accessories.', Icon: Store },
];

const PREVIEW_CATEGORIES: GalleryItem['category'][] = [
  'Classroom Activities',
  'Academic Activities',
  'Cultural Activities',
  'Sports',
  'Celebrations',
  'School Events',
];

export function HomePage() {
  const { content, gallery, posts } = useSiteData();
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const previewGallery = useMemo(() => {
    const picked = PREVIEW_CATEGORIES.map((category) => gallery.find((item) => item.category === category)).filter(
      (item): item is GalleryItem => Boolean(item),
    );
    if (picked.length >= 6) return picked.slice(0, 6);
    const seen = new Set(picked.map((item) => item.id));
    return [...picked, ...gallery.filter((item) => !seen.has(item.id))].slice(0, 6);
  }, [gallery]);

  const latestPosts = posts.slice(0, 3);
  const primaryPhone = content.contact.phones[0] ?? '';

  return (
    <>
      <Seo
        title="FAZAD International Model School | Excellence Through Quality Education"
        description={content.hero.description}
        image={content.hero.image}
      />

      {/* Hero */}
      <section className="hero" aria-labelledby="hero-title">
        <img
          className="hero__bg"
          src={content.hero.image}
          alt="Illustrative photograph of smiling students on a modern school campus"
          fetchPriority="high"
        />
        <div className="hero__overlay" aria-hidden="true" />
        <div className="hero__pattern" aria-hidden="true" />
        <div className="container hero__content">
          <div className="hero__copy">
            <p className="hero__eyebrow hero-anim hero-anim--1">
              <span className="hero__eyebrow-line" aria-hidden="true" />
              {content.hero.eyebrow}
            </p>
            <h1 id="hero-title" className="hero__title hero-anim hero-anim--2">
              <span>{content.hero.titleLine1}</span>
              <span>{content.hero.titleLine2}</span>
            </h1>
            <p className="hero__text hero-anim hero-anim--3">{content.hero.description}</p>
            <div className="hero__actions hero-anim hero-anim--4">
              <Link to="/about" className="btn btn--gold btn--lg">
                {content.hero.primaryCta}
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link to="/admissions#enquiry" className="btn btn--outline-light btn--lg">
                {content.hero.secondaryCta}
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
            </div>
            <ul className="hero__highlights hero-anim hero-anim--5">
              {content.hero.highlights.map((item) => (
                <li key={item}>
                  <span className="hero__check" aria-hidden="true">
                    <Check size={13} />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="hero__footer">
          <div className="container hero__footer-inner">
            <span className="hero__caption">{content.hero.imageCaption}</span>
            <a href="#welcome" className="hero__scroll">
              <span>Discover FAZAD</span>
              <span className="hero__scroll-line" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      {/* Welcome */}
      <section className="section welcome" id="welcome" aria-labelledby="welcome-title">
        <div className="container welcome__grid">
          <Reveal className="welcome__copy">
            <SectionHeading eyebrow={content.welcome.eyebrow} title={content.welcome.title} />
            <div className="welcome__text">
              {content.welcome.paragraphs.map((paragraph) => (
                <p key={paragraph.slice(0, 40)}>{paragraph}</p>
              ))}
            </div>
            <div className="welcome__signature">
              <span className="welcome__signature-mark" aria-hidden="true">
                <Sparkles size={18} />
              </span>
              <div>
                <strong>{content.welcome.signatureName}</strong>
                <span>{content.welcome.signatureRole}</span>
              </div>
            </div>
            <Link to="/about" className="btn btn--navy">
              Discover Our Story
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </Reveal>

          <Reveal className="welcome__visual" delay={120}>
            <div className="welcome__frame" aria-hidden="true" />
            <figure className="welcome__main">
              <img
                src={content.welcome.imageMain}
                alt="Illustrative photograph of the school campus"
                loading="lazy"
                decoding="async"
              />
            </figure>
            <figure className="welcome__secondary">
              <img
                src={content.welcome.imageSecondary}
                alt="Illustrative photograph of a teacher guiding students in class"
                loading="lazy"
                decoding="async"
              />
            </figure>
            <div className="welcome__badge">
              <span className="welcome__badge-icon" aria-hidden="true">
                <GraduationCap size={24} />
              </span>
              <div>
                <strong>{content.welcome.badgeTitle}</strong>
                <span>{content.welcome.badgeText}</span>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Why choose us */}
      <section className="section section--sky why" aria-labelledby="why-title">
        <div className="container">
          <Reveal>
            <SectionHeading
              eyebrow={content.why.eyebrow}
              title={content.why.title}
              intro={content.why.intro}
              align="center"
            />
          </Reveal>
          <div className="why__grid">
            {content.why.items.map((item, index) => {
              const Icon = WHY_ICONS[index % WHY_ICONS.length];
              return (
                <Reveal key={item.title} delay={index * 70}>
                  <article className="why-card">
                    <div className="why-card__top">
                      <span className="why-card__icon" aria-hidden="true">
                        <Icon size={24} />
                      </span>
                      <span className="why-card__number">{String(index + 1).padStart(2, '0')}</span>
                    </div>
                    <h3 className="why-card__title">{item.title}</h3>
                    <p className="why-card__text">{item.description}</p>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Academic levels */}
      <section className="section levels" aria-labelledby="levels-title">
        <div className="container">
          <Reveal>
            <SectionHeading
              eyebrow={content.levels.eyebrow}
              title={content.levels.title}
              intro={content.levels.intro}
              align="center"
            />
          </Reveal>
          <div className="levels__grid">
            {content.levels.items.map((level, index) => (
              <Reveal key={level.id} delay={index * 80}>
                <article className="level-card">
                  <div className="level-card__media">
                    <img src={level.image} alt={`Illustrative photograph for ${level.name}`} loading="lazy" decoding="async" />
                    <span className="level-card__tag">{level.tag}</span>
                  </div>
                  <div className="level-card__body">
                    <h3 className="level-card__title">{level.name}</h3>
                    <p className="level-card__text">{level.description}</p>
                    <Link to={level.link} className="text-link">
                      Learn More
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Statistics */}
      <section className="stats-band" aria-labelledby="stats-title">
        <div className="stats-band__pattern" aria-hidden="true" />
        <div className="container">
          <Reveal>
            <SectionHeading
              eyebrow={content.stats.eyebrow}
              title={content.stats.title}
              intro={content.stats.intro}
              align="center"
              light
            />
          </Reveal>
          <div className="stats-band__grid">
            {content.stats.items.map((stat, index) => (
              <Reveal key={stat.id} delay={index * 80}>
                <div className="stat">
                  <span className="stat__value" aria-label={`${stat.value}${stat.suffix} ${stat.label}`}>
                    <CountUp value={stat.value} suffix={stat.suffix} />
                  </span>
                  <span className="stat__label">{stat.label}</span>
                  {stat.note && <span className="stat__note">{stat.note}</span>}
                </div>
              </Reveal>
            ))}
          </div>
          <p className="stats-band__footnote">{content.stats.note}</p>
        </div>
      </section>

      {/* School services */}
      <section className="section section--sky services-band" aria-labelledby="services-title">
        <div className="container">
          <Reveal>
            <SectionHeading
              eyebrow="School Services"
              title="More ways to stay connected"
              intro="Quick access to results, PINs, notices, e-learning and the school store."
              align="center"
            />
          </Reveal>
          <div className="services-band__grid">
            {SERVICE_LINKS.map((item, index) => {
              const Icon = item.Icon;
              return (
                <Reveal key={item.to} delay={index * 60}>
                  <Link to={item.to} className="service-tile">
                    <span className="service-tile__icon" aria-hidden="true">
                      <Icon size={22} />
                    </span>
                    <strong>{item.label}</strong>
                    <p>{item.description}</p>
                    <span className="service-tile__link">
                      Open
                      <ArrowRight size={15} aria-hidden="true" />
                    </span>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Management message */}
      <section className="section management" aria-labelledby="management-title">
        <div className="container management__grid">
          <Reveal className="management__portrait">
            <div className="management__portrait-frame" aria-hidden="true" />
            <figure>
              <img
                src={content.management.photo}
                alt="Placeholder portrait representing the school management"
                loading="lazy"
                decoding="async"
              />
              <figcaption>{content.management.photoNote}</figcaption>
            </figure>
          </Reveal>
          <Reveal className="management__copy" delay={120}>
            <span className="management__quote-icon" aria-hidden="true">
              <Quote size={30} />
            </span>
            <SectionHeading eyebrow={content.management.eyebrow} title={content.management.title} />
            <blockquote className="management__quote">{content.management.quote}</blockquote>
            <div className="management__text">
              {content.management.paragraphs.map((paragraph) => (
                <p key={paragraph.slice(0, 40)}>{paragraph}</p>
              ))}
            </div>
            <div className="management__signature">
              <span className="management__signature-line" aria-hidden="true" />
              <div>
                <strong>{content.management.name}</strong>
                <span>{content.management.role}</span>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Gallery preview */}
      <section className="section section--sky gallery-preview" aria-labelledby="gallery-preview-title">
        <div className="container">
          <Reveal>
            <div className="section-heading-row">
              <SectionHeading
                eyebrow={content.galleryPreview.eyebrow}
                title={content.galleryPreview.title}
                intro={content.galleryPreview.intro}
              />
              <Link to="/gallery" className="btn btn--outline-navy section-heading-row__link">
                View Full Gallery
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </Reveal>
          {previewGallery.length > 0 ? (
            <div className="gallery-preview__grid">
              {previewGallery.map((item, index) => (
                <Reveal key={item.id} delay={index * 60}>
                  <button
                    type="button"
                    className="gallery-tile"
                    onClick={() => setLightboxIndex(index)}
                    aria-label={`Enlarge photo: ${item.title}`}
                  >
                    <img src={item.image_url} alt={item.title} loading="lazy" decoding="async" />
                    <span className="gallery-tile__overlay" aria-hidden="true" />
                    <span className="gallery-tile__content">
                      <span className="gallery-tile__category">{item.category}</span>
                      <span className="gallery-tile__title">{item.title}</span>
                    </span>
                    <span className="gallery-tile__zoom" aria-hidden="true">
                      <ArrowUpRight size={18} />
                    </span>
                  </button>
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="empty-state gallery-preview__empty">
              <Camera size={30} aria-hidden="true" />
              <h3>Gallery photos coming soon</h3>
              <p>School photographs will appear here once they are published.</p>
            </div>
          )}
          <p className="illustrative-note">Illustrative photographs — replace with official school photos in the admin dashboard.</p>
        </div>
      </section>

      {/* News */}
      <section className="section news-section" aria-labelledby="news-title">
        <div className="container">
          <Reveal>
            <div className="section-heading-row">
              <SectionHeading eyebrow={content.news.eyebrow} title={content.news.title} intro={content.news.intro} />
              <Link to="/news" className="btn btn--outline-navy section-heading-row__link">
                View All News
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </Reveal>
          {latestPosts.length > 0 ? (
            <div className="news-grid">
              {latestPosts.map((post, index) => (
                <Reveal key={post.id} delay={index * 80}>
                  <PostCard post={post} />
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <BookOpen size={28} aria-hidden="true" />
              <h3>No announcements yet</h3>
              <p>School news and announcements will appear here once published.</p>
            </div>
          )}
        </div>
      </section>

      {/* CTA */}
      <section className="cta-band" aria-labelledby="cta-title">
        <img className="cta-band__bg" src={content.cta.image} alt="" aria-hidden="true" loading="lazy" />
        <div className="cta-band__overlay" aria-hidden="true" />
        <div className="container cta-band__inner">
          <Reveal>
            <p className="eyebrow eyebrow--light">{content.cta.eyebrow}</p>
            <h2 id="cta-title" className="cta-band__title">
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

      <Lightbox
        items={previewGallery}
        index={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onIndexChange={setLightboxIndex}
      />
    </>
  );
}
