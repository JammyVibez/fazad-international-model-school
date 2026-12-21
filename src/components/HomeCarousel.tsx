import { useCallback, useEffect, useRef, useState, type TouchEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useSiteData } from '../context/DataContext';

interface CarouselSlide {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  image: string;
  ctaLabel: string;
  ctaTo: string;
  secondaryLabel: string;
  secondaryTo: string;
}

const SLIDE_INTERVAL_MS = 5500;

export function HomeCarousel() {
  const { content } = useSiteData();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const slides: CarouselSlide[] = [
    {
      id: 'welcome',
      eyebrow: content.school.motto,
      title: 'Building Bright Minds. Shaping Tomorrow’s Leaders.',
      description: content.hero.description,
      image: content.hero.image || '/images/hero-students.webp',
      ctaLabel: 'Apply for Admission',
      ctaTo: '/admissions#enquiry',
      secondaryLabel: 'Explore Our School',
      secondaryTo: '/about',
    },
    {
      id: 'campus',
      eyebrow: 'Modern Learning Environment',
      title: 'A Safe, Inspiring Campus for Every Child',
      description:
        'Well-ventilated classrooms, dedicated science labs, ICT centre and caring supervision from Nursery through Senior Secondary.',
      image: '/images/campus.webp',
      ctaLabel: 'Explore Academics',
      ctaTo: '/academics',
      secondaryLabel: 'View Gallery',
      secondaryTo: '/gallery',
    },
    {
      id: 'cbt-exam',
      eyebrow: 'Online CBT Examination',
      title: 'Timed Exams Across Five Core Subjects',
      description:
        'Students can take a timed online examination covering Mathematics, English Language, Basic Science, Civic Education and Computer Studies with instant report card generation.',
      image: '/images/classroom.webp',
      ctaLabel: 'Take Online Exam',
      ctaTo: '/exam',
      secondaryLabel: 'Check Term Results',
      secondaryTo: '/results',
    },
    {
      id: 'sports-culture',
      eyebrow: 'Sports & Character',
      title: 'Holistic Growth in Sports, Culture & Leadership',
      description:
        'Balanced co-curricular life builds confidence, teamwork, discipline and pride across athletics, cultural celebrations and school clubs.',
      image: '/images/sports.webp',
      ctaLabel: 'Fees & Sportswear',
      ctaTo: '/fees',
      secondaryLabel: 'School Events',
      secondaryTo: '/news',
    },
    {
      id: 'library-graduation',
      eyebrow: 'Future-Ready Graduates',
      title: 'Prepared for Excellence at Every Stage',
      description:
        'From foundational literacy to WAEC, NECO and JAMB success, we partner with parents to help every learner shine.',
      image: '/images/graduation.webp',
      ctaLabel: 'Results Checker',
      ctaTo: '/results',
      secondaryLabel: 'Submit a Complaint',
      secondaryTo: '/complaints',
    },
  ];

  const total = slides.length;

  const goTo = useCallback((index: number) => {
    setActive(((index % total) + total) % total);
  }, [total]);

  const next = useCallback(() => goTo(active + 1), [active, goTo]);
  const prev = useCallback(() => goTo(active - 1), [active, goTo]);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % total);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [paused, total]);

  const handleTouchStart = (event: TouchEvent<HTMLElement>) => {
    touchStartX.current = event.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event: TouchEvent<HTMLElement>) => {
    if (touchStartX.current === null) return;
    const endX = event.changedTouches[0]?.clientX ?? touchStartX.current;
    const diff = touchStartX.current - endX;
    touchStartX.current = null;
    if (Math.abs(diff) > 45) {
      if (diff > 0) next();
      else prev();
    }
  };

  return (
    <section
      className="home-carousel"
      aria-roledescription="carousel"
      aria-label="School highlights showcase"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="home-carousel__track" style={{ transform: `translate3d(-${active * 100}%, 0, 0)` }}>
        {slides.map((slide, index) => {
          const isCurrent = index === active;
          return (
            <article
              key={slide.id}
              className={`home-carousel__slide ${isCurrent ? 'is-active' : ''}`}
              aria-hidden={!isCurrent}
            >
              <img
                className="home-carousel__img"
                src={slide.image}
                alt={slide.title}
                loading={index === 0 ? 'eager' : 'lazy'}
                decoding="async"
              />
              <div className="home-carousel__overlay" aria-hidden="true" />
              <div className="container home-carousel__inner">
                <div className="home-carousel__copy">
                  <p className="home-carousel__eyebrow">
                    <span className="home-carousel__line" aria-hidden="true" />
                    {slide.eyebrow}
                  </p>
                  {index === 0 ? (
                    <h1 className="home-carousel__title">{slide.title}</h1>
                  ) : (
                    <h2 className="home-carousel__title">{slide.title}</h2>
                  )}
                  <p className="home-carousel__desc">{slide.description}</p>
                  <div className="home-carousel__actions">
                    <Link to={slide.ctaTo} className="btn btn--gold btn--lg" tabIndex={isCurrent ? 0 : -1}>
                      {slide.ctaLabel}
                      <ArrowRight size={18} aria-hidden="true" />
                    </Link>
                    <Link to={slide.secondaryTo} className="btn btn--outline-light btn--lg" tabIndex={isCurrent ? 0 : -1}>
                      {slide.secondaryLabel}
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <button
        type="button"
        className="home-carousel__arrow home-carousel__arrow--prev"
        onClick={prev}
        aria-label="Previous slide"
      >
        <ChevronLeft size={24} aria-hidden="true" />
      </button>
      <button
        type="button"
        className="home-carousel__arrow home-carousel__arrow--next"
        onClick={next}
        aria-label="Next slide"
      >
        <ChevronRight size={24} aria-hidden="true" />
      </button>

      <div className="home-carousel__controls">
        <div className="container home-carousel__controls-inner">
          <div className="home-carousel__dots" role="tablist" aria-label="Choose slide">
            {slides.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={index === active}
                aria-label={`Slide ${index + 1}: ${slide.title}`}
                className={`home-carousel__dot ${index === active ? 'is-active' : ''}`}
                onClick={() => goTo(index)}
              >
                <span className="home-carousel__dot-progress" />
              </button>
            ))}
          </div>
          <div className="home-carousel__meta">
            <span className="home-carousel__counter">
              {String(active + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
            </span>
            <button
              type="button"
              className="home-carousel__pause"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Resume slideshow' : 'Pause slideshow'}
            >
              {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
