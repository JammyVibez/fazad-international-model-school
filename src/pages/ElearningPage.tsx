import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, BookOpen, CalendarDays, ClipboardList, FileText, Link2, RefreshCw, Video } from 'lucide-react';
import { CtaBand } from '../components/CtaBand';
import { PageHero } from '../components/PageHero';
import { Reveal } from '../components/Reveal';
import { SectionHeading } from '../components/SectionHeading';
import { Seo } from '../components/Seo';
import { useSiteData } from '../context/DataContext';
import { fetchAssignments, fetchResources } from '../lib/schoolApi';
import { cn, formatDate, getErrorMessage } from '../lib/utils';import { useRealtimeTables } from '../lib/useRealtime';

import type { Assignment, LearningResource, ResourceType } from '../types';

const TYPE_ICONS: Record<ResourceType, typeof FileText> = {
  document: FileText,
  video: Video,
  link: Link2,
  worksheet: ClipboardList,
};

const TYPE_LABELS: Record<ResourceType, string> = {
  document: 'Document',
  video: 'Video lesson',
  link: 'Web link',
  worksheet: 'Worksheet',
};

export function ElearningPage() {
  const { content } = useSiteData();
  const [resources, setResources] = useState<LearningResource[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeClass, setActiveClass] = useState('All');

  const load = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
    setError(null);
    try {
      const [nextResources, nextAssignments] = await Promise.all([fetchResources(), fetchAssignments()]);
      setResources(nextResources);
      setAssignments(nextAssignments);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeTables(['learning_resources', 'assignments'], () => {
    void load(true);
  });

  const classes = useMemo(() => {
    const set = new Set<string>();
    [...resources, ...assignments].forEach((item) => set.add(item.class_level));
    return ['All', ...Array.from(set)];
  }, [resources, assignments]);

  const matches = (classLevel: string) =>
    activeClass === 'All' || classLevel === activeClass || classLevel === 'All Classes';

  const filteredResources = resources.filter((item) => matches(item.class_level));
  const filteredAssignments = assignments
    .filter((item) => matches(item.class_level))
    .sort((a, b) => a.due_date.localeCompare(b.due_date));

  return (
    <>
      <Seo
        title="E-Learning"
        description="Access learning resources, worksheets, video lessons and assignments for FAZAD INTERNATIONAL MODEL SCHOOL students."
        image={content.banners.elearning || '/images/library.webp'}
      />
      <PageHero
        title="E-Learning"
        subtitle="Learning resources and take-home assignments to keep every student growing beyond the classroom."
        image={content.banners.elearning || '/images/library.webp'}
        crumb="E-Learning"
      />

      <section className="section services-page" aria-labelledby="elearning-title">
        <div className="container">
          <Reveal>
            <SectionHeading
              eyebrow="Learn Beyond the Classroom"
              title="Resources and assignments for every class"
              intro="Choose a class to see the resources and assignments prepared by our teachers."
              align="center"
            />
          </Reveal>

          <div className="filter-bar" role="group" aria-label="Filter e-learning content by class">
            {classes.map((className) => (
              <button
                key={className}
                type="button"
                className={cn('filter-chip', activeClass === className && 'is-active')}
                aria-pressed={activeClass === className}
                onClick={() => setActiveClass(className)}
              >
                {className}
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
            <div className="service-loading">Loading learning resources…</div>
          ) : (
            <div className="elearn-columns">
              <div>
                <div className="service-block-head">
                  <h3>Learning Resources</h3>
                  <span>{filteredResources.length} available</span>
                </div>
                {filteredResources.length === 0 ? (
                  <div className="empty-state">
                    <BookOpen size={28} aria-hidden="true" />
                    <h3>No resources for this class yet</h3>
                    <p>New resources will appear here when teachers publish them.</p>
                  </div>
                ) : (
                  <div className="elearn-grid">
                    {filteredResources.map((item, index) => {
                      const Icon = TYPE_ICONS[item.type] ?? FileText;
                      const external = /^https?:\/\//i.test(item.url);
                      return (
                        <Reveal key={item.id} delay={(index % 3) * 60}>
                          <article className="elearn-card">
                            <div className="elearn-card__head">
                              <span className="elearn-card__icon" aria-hidden="true">
                                <Icon size={19} />
                              </span>
                              <span className="type-tag">{TYPE_LABELS[item.type] ?? item.type}</span>
                            </div>
                            <h4>{item.title}</h4>
                            <p>{item.description}</p>
                            <div className="elearn-card__meta">
                              <span>{item.subject}</span>
                              <span>{item.class_level}</span>
                            </div>
                            <a
                              href={item.url}
                              className="text-link"
                              target={external ? '_blank' : undefined}
                              rel={external ? 'noreferrer' : undefined}
                            >
                              Open resource
                              <ArrowUpRight size={15} aria-hidden="true" />
                            </a>
                          </article>
                        </Reveal>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <div className="service-block-head">
                  <h3>Take-home Assignments</h3>
                  <span>{filteredAssignments.length} open</span>
                </div>
                {filteredAssignments.length === 0 ? (
                  <div className="empty-state">
                    <ClipboardList size={28} aria-hidden="true" />
                    <h3>No assignments for this class yet</h3>
                    <p>Check again soon for new class tasks.</p>
                  </div>
                ) : (
                  <div className="assignment-list">
                    {filteredAssignments.map((item, index) => (
                      <Reveal key={item.id} delay={(index % 3) * 60}>
                        <article className="assignment-card">
                          <div className="assignment-card__meta">
                            <span className="type-tag">{item.subject}</span>
                            <span className="type-tag type-tag--plain">{item.class_level}</span>
                          </div>
                          <h4>{item.title}</h4>
                          <p>{item.instructions}</p>
                          <div className="assignment-card__due">
                            <CalendarDays size={15} aria-hidden="true" />
                            <span>Due {formatDate(item.due_date)}</span>
                          </div>
                        </article>
                      </Reveal>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      <CtaBand />
    </>
  );
}
