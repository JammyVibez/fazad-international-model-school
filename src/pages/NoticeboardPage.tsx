import { useCallback, useEffect, useMemo, useState } from 'react';
import { BellRing, CalendarDays, RefreshCw } from 'lucide-react';
import { CtaBand } from '../components/CtaBand';
import { PageHero } from '../components/PageHero';
import { Reveal } from '../components/Reveal';
import { SectionHeading } from '../components/SectionHeading';
import { Seo } from '../components/Seo';
import { useSiteData } from '../context/DataContext';
import { fetchNotices } from '../lib/schoolApi';
import { cn, formatDate, getErrorMessage, todayISO } from '../lib/utils';import { useRealtimeTables } from '../lib/useRealtime';

import type { Notice } from '../types';

type Filter = 'all' | 'general' | 'students' | 'parents';

const CHIPS: Array<{ id: Filter; label: string }> = [
  { id: 'all', label: 'All Notices' },
  { id: 'general', label: 'General' },
  { id: 'students', label: 'For Students' },
  { id: 'parents', label: 'For Parents' },
];

export function NoticeboardPage() {
  const { content } = useSiteData();
  const [notices, setNotices] = useState<Notice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');

  const load = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
    setError(null);
    try {
      setNotices(await fetchNotices(false));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeTables(['notices'], () => {
    void load(true);
  });

  const activeNotices = useMemo(() => {
    const today = todayISO();
    return notices.filter((notice) => {
      if (notice.target_audience === 'teachers') return false;
      if (notice.expires_at && notice.expires_at < today) return false;
      return true;
    });
  }, [notices]);

  const filtered = useMemo(() => {
    if (filter === 'all') return activeNotices;
    if (filter === 'general') return activeNotices.filter((notice) => notice.target_audience === 'all');
    return activeNotices.filter((notice) => notice.target_audience === filter);
  }, [activeNotices, filter]);

  const chipCount = (id: Filter) => {
    if (id === 'all') return activeNotices.length;
    if (id === 'general') return activeNotices.filter((n) => n.target_audience === 'all').length;
    return activeNotices.filter((n) => n.target_audience === id).length;
  };

  return (
    <>
      <Seo
        title="Noticeboard"
        description="Read current notices for students and parents at FAZAD International Model School."
        image={content.banners.noticeboard || '/images/campus.webp'}
      />
      <PageHero
        title="Noticeboard"
        subtitle="Important updates for students, parents and the whole school community."
        image={content.banners.noticeboard || '/images/campus.webp'}
        crumb="Noticeboard"
      />

      <section className="section services-page" aria-labelledby="noticeboard-title">
        <div className="container">
          <Reveal>
            <SectionHeading
              eyebrow="School Notices"
              title="What you need to know this week"
              intro="Notices are published by the school office. Expired notices are removed automatically."
              align="center"
            />
          </Reveal>

          <div className="filter-bar" role="group" aria-label="Filter notices by audience">
            {CHIPS.map((chip) => (
              <button
                key={chip.id}
                type="button"
                className={cn('filter-chip', filter === chip.id && 'is-active')}
                aria-pressed={filter === chip.id}
                onClick={() => setFilter(chip.id)}
              >
                {chip.label}
                <span className="filter-chip__count">{chipCount(chip.id)}</span>
              </button>
            ))}
          </div>

          {error && (
            <div className="service-error" role="alert">
              <p>{error}</p>
              <button type="button" className="btn btn--outline-navy btn--sm" onClick={() => void load()}>
                <RefreshCw size={15} aria-hidden="true" /> Try again
              </button>
            </div>
          )}

          {loading ? (
            <div className="service-loading">Loading notices…</div>
          ) : filtered.length === 0 ? (
            <div className="empty-state">
              <BellRing size={30} aria-hidden="true" />
              <h3>No active notices right now</h3>
              <p>Please check back later or follow our News & Events page for updates.</p>
            </div>
          ) : (
            <div className="notice-list">
              {filtered.map((notice, index) => (
                <Reveal key={notice.id} delay={(index % 3) * 60}>
                  <article className={`notice-item notice-item--${notice.priority}`}>
                    <div className="notice-item__top">
                      <span className={`priority-badge priority-badge--${notice.priority}`}>{notice.priority}</span>
                      <span className="audience-tag">
                        {notice.target_audience === 'all'
                          ? 'Whole School'
                          : notice.target_audience === 'students'
                            ? 'Students'
                            : 'Parents'}
                      </span>
                    </div>
                    <h3>{notice.title}</h3>
                    <p>{notice.content}</p>
                    <div className="notice-item__meta">
                      <span>
                        <CalendarDays size={14} aria-hidden="true" />
                        Published {formatDate(notice.published_at)}
                      </span>
                      {notice.target_class && <span>Class: {notice.target_class}</span>}
                      {notice.expires_at && <span>Valid until {formatDate(notice.expires_at)}</span>}
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      <CtaBand />
    </>
  );
}
