import { useMemo, useState } from 'react';
import { Camera, Expand } from 'lucide-react';
import { CtaBand } from '../components/CtaBand';
import { Lightbox } from '../components/Lightbox';
import { PageHero } from '../components/PageHero';
import { Reveal } from '../components/Reveal';
import { SectionHeading } from '../components/SectionHeading';
import { Seo } from '../components/Seo';
import { useSiteData } from '../context/DataContext';
import { cn } from '../lib/utils';
import { GALLERY_CATEGORIES, type GalleryCategory, type GalleryItem } from '../types';

type Filter = 'All' | GalleryCategory;

export function GalleryPage() {
  const { content, gallery, loading } = useSiteData();
  const [activeCategory, setActiveCategory] = useState<Filter>('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const filtered = useMemo<GalleryItem[]>(
    () => (activeCategory === 'All' ? gallery : gallery.filter((item) => item.category === activeCategory)),
    [activeCategory, gallery],
  );

  const changeCategory = (category: Filter) => {
    setActiveCategory(category);
    setLightboxIndex(null);
  };

  return (
    <>
      <Seo
        title="Gallery"
        description="See school life at FAZAD INTERNATIONAL MODEL SCHOOL: academic activities, classroom moments, sports, cultural celebrations, school events and graduation."
        image={content.banners.gallery || '/images/culture.webp'}
      />
      <PageHero
        title="Gallery"
        subtitle="A window into everyday life at FAZAD — learning, friendship, culture, faith and celebration."
        image={content.banners.gallery || '/images/culture.webp'}
        crumb="Gallery"
      />

      <section className="section gallery-page" aria-labelledby="gallery-title">
        <div className="container">
          <Reveal>
            <SectionHeading
              eyebrow="School Life in Pictures"
              title="Explore our photo gallery"
              intro="Choose a category to view moments from across the school. Select any photograph to enlarge it."
              align="center"
            />
          </Reveal>

          <div className="filter-bar" role="group" aria-label="Filter gallery by category">
            {(['All', ...GALLERY_CATEGORIES] as Filter[]).map((category) => (
              <button
                key={category}
                type="button"
                className={cn('filter-chip', activeCategory === category && 'is-active')}
                aria-pressed={activeCategory === category}
                onClick={() => changeCategory(category)}
              >
                {category}
                <span className="filter-chip__count">
                  {category === 'All' ? gallery.length : gallery.filter((item) => item.category === category).length}
                </span>
              </button>
            ))}
          </div>

          {loading && gallery.length === 0 ? (
            <div className="gallery-masonry" aria-hidden="true">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="gallery-skeleton" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="empty-state">
              <Camera size={30} aria-hidden="true" />
              <h3>No photos in this category yet</h3>
              <p>New photographs will appear here as soon as they are published.</p>
            </div>
          ) : (
            <div className="gallery-masonry">
              {filtered.map((item, index) => (
                <Reveal key={item.id} delay={(index % 3) * 60} className="gallery-masonry__item">
                  <button
                    type="button"
                    className="gallery-tile gallery-tile--masonry"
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
                      <Expand size={17} />
                    </span>
                  </button>
                </Reveal>
              ))}
            </div>
          )}

          <p className="illustrative-note">
            Illustrative photographs are used as placeholders. Official school photographs can be uploaded in the admin
            dashboard.
          </p>
        </div>
      </section>

      <CtaBand />

      <Lightbox
        items={filtered}
        index={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onIndexChange={setLightboxIndex}
      />
    </>
  );
}
