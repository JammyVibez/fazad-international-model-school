import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarDays } from 'lucide-react';
import type { Post } from '../types';
import { formatDate } from '../lib/utils';

export function PostCard({ post }: { post: Post }) {
  const date = post.event_date || post.created_at;
  return (
    <article className="post-card">
      <Link to={`/news/${post.slug}`} className="post-card__media" aria-label={`Read ${post.title}`}>
        <img
          src={post.image_url || '/images/campus.webp'}
          alt={post.title}
          loading="lazy"
          decoding="async"
        />
        <span className="post-card__category">{post.category}</span>
      </Link>
      <div className="post-card__body">
        {date && (
          <p className="post-card__date">
            <CalendarDays size={14} aria-hidden="true" />
            <time dateTime={date}>{formatDate(date)}</time>
          </p>
        )}
        <h3 className="post-card__title">
          <Link to={`/news/${post.slug}`}>{post.title}</Link>
        </h3>
        <p className="post-card__excerpt">{post.excerpt}</p>
        <Link to={`/news/${post.slug}`} className="text-link">
          Read more
          <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
