import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CalendarDays, RefreshCw } from 'lucide-react';
import { Alert } from '../components/Alert';
import { PageLoader } from '../components/Spinner';
import { Seo } from '../components/Seo';
import { useSiteData } from '../context/DataContext';
import { fetchPostBySlug } from '../lib/api';
import { formatDate, getErrorMessage } from '../lib/utils';
import type { Post } from '../types';

export function NewsArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const { posts } = useSiteData();
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    try {
      const result = await fetchPostBySlug(slug);
      setPost(result);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="article-loading">
        <PageLoader label="Loading article…" />
      </div>
    );
  }

  if (error) {
    return (
      <section className="section">
        <div className="container narrow">
          <Alert tone="error" title="We could not load this article">
            {error}
          </Alert>
          <div className="article-error-actions">
            <button type="button" className="btn btn--navy" onClick={() => void load()}>
              <RefreshCw size={16} aria-hidden="true" />
              Try Again
            </button>
            <Link to="/news" className="btn btn--outline-navy">
              Back to News
            </Link>
          </div>
        </div>
      </section>
    );
  }

  if (!post) {
    return (
      <section className="section">
        <div className="container narrow article-missing">
          <p className="eyebrow">Not Found</p>
          <h1 className="section-title">This article could not be found.</h1>
          <p className="section-intro">It may have been moved or unpublished. Browse all news and events instead.</p>
          <Link to="/news" className="btn btn--navy">
            <ArrowLeft size={17} aria-hidden="true" />
            Back to News & Events
          </Link>
        </div>
      </section>
    );
  }

  const date = post.event_date || post.created_at;
  const paragraphs = post.content
    .split(/\n{2,}|\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  const related = posts.filter((item) => item.id !== post.id).slice(0, 3);

  return (
    <>
      <Seo title={post.title} description={post.excerpt} image={post.image_url || '/images/campus.webp'} type="article" />

      <section className="article-header">
        <div className="container article-header__inner">
          <nav className="breadcrumb breadcrumb--dark" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link to="/news">News & Events</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{post.category}</span>
          </nav>
          <span className="post-card__category">{post.category}</span>
          <h1 className="article-header__title">{post.title}</h1>
          {date && (
            <p className="article-header__meta">
              <CalendarDays size={16} aria-hidden="true" />
              <time dateTime={date}>{formatDate(date)}</time>
              <span aria-hidden="true">•</span>
              <span>FAZAD INTERNATIONAL MODEL SCHOOL</span>
            </p>
          )}
        </div>
      </section>

      <section className="section article-body">
        <div className="container article-layout">
          <article className="article-content">
            {post.image_url && (
              <figure className="article-content__image">
                <img src={post.image_url} alt={post.title} fetchPriority="high" />
                <figcaption>Illustrative photograph</figcaption>
              </figure>
            )}
            <p className="article-content__lead">{post.excerpt}</p>
            {paragraphs.map((paragraph, index) => (
              <p key={`${index}-${paragraph.slice(0, 24)}`}>{paragraph}</p>
            ))}
            <div className="article-content__footer">
              <Link to="/news" className="btn btn--outline-navy">
                <ArrowLeft size={17} aria-hidden="true" />
                Back to News & Events
              </Link>
            </div>
          </article>

          <aside className="article-sidebar" aria-label="Related updates">
            <h2>More from FAZAD</h2>
            {related.map((item) => (
              <Link key={item.id} to={`/news/${item.slug}`} className="article-side">
                <img src={item.image_url || '/images/campus.webp'} alt="" aria-hidden="true" loading="lazy" />
                <span>
                  <span className="article-side__category">{item.category}</span>
                  <strong>{item.title}</strong>
                </span>
              </Link>
            ))}
            <div className="article-sidebar__cta">
              <h3>Ready to join our school family?</h3>
              <p>Admissions enquiries are welcome for Nursery through Senior Secondary.</p>
              <Link to="/admissions#enquiry" className="btn btn--gold btn--block">
                Apply Now
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
