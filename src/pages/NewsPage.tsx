import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, Megaphone } from 'lucide-react';
import { CtaBand } from '../components/CtaBand';
import { PageHero } from '../components/PageHero';
import { PostCard } from '../components/PostCard';
import { Reveal } from '../components/Reveal';
import { SectionHeading } from '../components/SectionHeading';
import { Seo } from '../components/Seo';
import { useSiteData } from '../context/DataContext';
import { cn, formatDate } from '../lib/utils';
import { POST_CATEGORIES, type Post, type PostCategory } from '../types';

type Filter = 'All' | PostCategory;

export function NewsPage() {
  const { content, posts } = useSiteData();
  const [activeCategory, setActiveCategory] = useState<Filter>('All');

  const filtered = useMemo<Post[]>(
    () => (activeCategory === 'All' ? posts : posts.filter((post) => post.category === activeCategory)),
    [activeCategory, posts],
  );

  const featured = activeCategory === 'All' ? filtered.find((post) => post.is_featured) ?? filtered[0] : null;
  const rest = featured ? filtered.filter((post) => post.id !== featured.id) : filtered;

  return (
    <>
      <Seo
        title="News & Events"
        description="Read the latest news, announcements, academic updates, events and important notices from FAZAD INTERNATIONAL MODEL SCHOOL."
        image={content.banners.news || '/images/library.webp'}
      />
      <PageHero
        title="News & Events"
        subtitle="Announcements, academic updates, events and important notices from the FAZAD school community."
        image={content.banners.news || '/images/library.webp'}
        crumb="News & Events"
      />

      <section className="section news-page" aria-labelledby="news-page-title">
        <div className="container">
          <Reveal>
            <SectionHeading
              eyebrow={content.news.eyebrow}
              title={content.news.title}
              intro={content.news.intro}
              align="center"
            />
          </Reveal>

          <div className="filter-bar" role="group" aria-label="Filter news by category">
            {(['All', ...POST_CATEGORIES] as Filter[]).map((category) => (
              <button
                key={category}
                type="button"
                className={cn('filter-chip', activeCategory === category && 'is-active')}
                aria-pressed={activeCategory === category}
                onClick={() => setActiveCategory(category)}
              >
                {category}
                <span className="filter-chip__count">
                  {category === 'All' ? posts.length : posts.filter((post) => post.category === category).length}
                </span>
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className="empty-state">
              <Megaphone size={30} aria-hidden="true" />
              <h3>No updates in this category yet</h3>
              <p>Please check back soon for news, events and announcements.</p>
            </div>
          ) : (
            <>
              {featured && (
                <Reveal>
                  <article className="featured-post">
                    <Link
                      to={`/news/${featured.slug}`}
                      className="featured-post__media"
                      aria-label={`Read ${featured.title}`}
                    >
                      <img
                        src={featured.image_url || '/images/campus.webp'}
                        alt={featured.title}
                        loading="lazy"
                        decoding="async"
                      />
                      <span className="featured-post__badge">Featured</span>
                    </Link>
                    <div className="featured-post__body">
                      <div className="featured-post__meta">
                        <span className="post-card__category">{featured.category}</span>
                        {(featured.event_date || featured.created_at) && (
                          <span className="featured-post__date">
                            <CalendarDays size={14} aria-hidden="true" />
                            {formatDate(featured.event_date || featured.created_at)}
                          </span>
                        )}
                      </div>
                      <h2>
                        <Link to={`/news/${featured.slug}`}>{featured.title}</Link>
                      </h2>
                      <p>{featured.excerpt}</p>
                      <Link to={`/news/${featured.slug}`} className="btn btn--navy">
                        Read Full Update
                        <ArrowRight size={17} aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                </Reveal>
              )}

              {rest.length > 0 && (
                <div className="news-grid news-grid--page">
                  {rest.map((post, index) => (
                    <Reveal key={post.id} delay={(index % 3) * 80}>
                      <PostCard post={post} />
                    </Reveal>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      <CtaBand />
    </>
  );
}
