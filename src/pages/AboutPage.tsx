import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Building2,
  Eye,
  FlaskConical,
  HeartHandshake,
  Laptop,
  Library,
  Quote,
  ShieldCheck,
  Target,
  Trophy,
} from 'lucide-react';
import { CtaBand } from '../components/CtaBand';
import { PageHero } from '../components/PageHero';
import { Reveal } from '../components/Reveal';
import { SectionHeading } from '../components/SectionHeading';
import { Seo } from '../components/Seo';
import { useSiteData } from '../context/DataContext';

const VALUE_ICONS = [Award, ShieldCheck, Target, HeartHandshake, Eye];
const FACILITY_ICONS = [Building2, FlaskConical, Laptop, Library, Trophy, ShieldCheck];

export function AboutPage() {
  const { content } = useSiteData();
  const { about, management } = content;

  return (
    <>
      <Seo
        title="About Us"
        description="Learn about FAZAD International Model School in Tafa LGA, Niger State: our vision, mission, core values, educational philosophy, facilities and leadership."
        image={content.banners.about || '/images/campus.webp'}
      />
      <PageHero
        title="About Us"
        subtitle="A community built on excellence, discipline and care — shaping confident learners for a changing world."
        image={content.banners.about || '/images/campus.webp'}
        crumb="About Us"
      />

      {/* Introduction */}
      <section className="section about-intro" aria-labelledby="about-intro-title">
        <div className="container about-intro__grid">
          <Reveal className="about-intro__copy">
            <SectionHeading eyebrow="Our School" title={about.introTitle} />
            <div className="prose">
              {about.paragraphs.map((paragraph) => (
                <p key={paragraph.slice(0, 40)}>{paragraph}</p>
              ))}
            </div>
            <div className="about-intro__motto">
              <span>Our Motto</span>
              <strong>{content.school.motto}</strong>
            </div>
            <Link to="/academics" className="btn btn--navy">
              Explore Our Academics
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </Reveal>
          <Reveal className="about-intro__visual" delay={120}>
            <div className="about-intro__frame" aria-hidden="true" />
            <figure>
              <img
                src={about.facilitiesImage}
                alt="Illustrative photograph of the school campus"
                loading="lazy"
                decoding="async"
              />
              <figcaption>Illustrative campus photograph</figcaption>
            </figure>
            <div className="about-intro__stat">
              <strong>Nursery – SSS</strong>
              <span>A complete learning journey</span>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Vision, mission, values */}
      <section className="section section--sky about-purpose" aria-labelledby="purpose-title">
        <div className="container">
          <Reveal>
            <SectionHeading
              eyebrow="Our Purpose"
              title="What guides us every day"
              intro="Our vision, mission and values shape the decisions we make, the lessons we teach and the culture our children experience."
              align="center"
            />
          </Reveal>
          <div className="purpose-grid">
            <Reveal>
              <article className="purpose-card">
                <span className="purpose-card__icon" aria-hidden="true">
                  <Eye size={26} />
                </span>
                <h3>Our Vision</h3>
                <p>{about.vision}</p>
              </article>
            </Reveal>
            <Reveal delay={90}>
              <article className="purpose-card">
                <span className="purpose-card__icon" aria-hidden="true">
                  <Target size={26} />
                </span>
                <h3>Our Mission</h3>
                <p>{about.mission}</p>
              </article>
            </Reveal>
          </div>

          <Reveal>
            <h3 className="values-heading">Our Core Values</h3>
          </Reveal>
          <div className="values-grid">
            {about.coreValues.map((value, index) => {
              const Icon = VALUE_ICONS[index % VALUE_ICONS.length];
              return (
                <Reveal key={value.title} delay={index * 70}>
                  <article className="value-card">
                    <span className="value-card__icon" aria-hidden="true">
                      <Icon size={22} />
                    </span>
                    <h4>{value.title}</h4>
                    <p>{value.description}</p>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Educational philosophy */}
      <section className="section philosophy" aria-labelledby="philosophy-title">
        <div className="container philosophy__grid">
          <Reveal className="philosophy__copy">
            <SectionHeading eyebrow="Educational Philosophy" title={about.philosophyTitle} intro={about.philosophyIntro} />
            <div className="philosophy__pillars">
              {about.pillars.map((pillar, index) => (
                <div key={pillar.title} className="philosophy-pillar">
                  <span className="philosophy-pillar__number">{String(index + 1).padStart(2, '0')}</span>
                  <div>
                    <h3>{pillar.title}</h3>
                    <p>{pillar.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
          <Reveal className="philosophy__visual" delay={120}>
            <figure>
              <img
                src={about.philosophyImage || '/images/classroom.webp'}
                alt="Illustrative photograph of a teacher supporting students in class"
                loading="lazy"
                decoding="async"
              />
            </figure>
            <div className="philosophy__quote">
              <Quote size={22} aria-hidden="true" />
              <p>Every child is known, encouraged and challenged to give their best.</p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Management message */}
      <section className="section section--sky management management--about" aria-labelledby="about-management-title">
        <div className="container management__grid">
          <Reveal className="management__portrait">
            <div className="management__portrait-frame" aria-hidden="true" />
            <figure>
              <img
                src={management.photo}
                alt="Placeholder portrait representing the school management"
                loading="lazy"
                decoding="async"
              />
              <figcaption>{management.photoNote}</figcaption>
            </figure>
          </Reveal>
          <Reveal className="management__copy" delay={120}>
            <span className="management__quote-icon" aria-hidden="true">
              <Quote size={30} />
            </span>
            <SectionHeading eyebrow="School Management" title="A message from our leadership" />
            <blockquote className="management__quote">{management.quote}</blockquote>
            <div className="management__text">
              {management.paragraphs.map((paragraph) => (
                <p key={paragraph.slice(0, 40)}>{paragraph}</p>
              ))}
            </div>
            <div className="management__signature">
              <span className="management__signature-line" aria-hidden="true" />
              <div>
                <strong>{management.name}</strong>
                <span>{management.role}</span>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Facilities */}
      <section className="section facilities" aria-labelledby="facilities-title">
        <div className="container">
          <Reveal>
            <SectionHeading
              eyebrow="Our Facilities"
              title="Spaces designed for learning and growth"
              intro="A safe, well-kept campus with the spaces and resources children need to learn well and thrive."
              align="center"
            />
          </Reveal>
          <div className="facilities__grid">
            {about.facilities.map((facility, index) => {
              const Icon = FACILITY_ICONS[index % FACILITY_ICONS.length];
              return (
                <Reveal key={facility.title} delay={index * 60}>
                  <article className="facility-card">
                    <span className="facility-card__icon" aria-hidden="true">
                      <Icon size={24} />
                    </span>
                    <div>
                      <h3>{facility.title}</h3>
                      <p>{facility.description}</p>
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
          <p className="illustrative-note">Our campus is continually improved to support learning. Photographs are illustrative placeholders.</p>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
