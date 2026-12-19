import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  FileText,
  GraduationCap,
  Images,
  Inbox,
  Mail,
  Newspaper,
  Plus,
  RefreshCw,
  Users,
} from 'lucide-react';
import { Alert } from '../components/Alert';
import { AdminEmpty, AdminLoading, AdminPageHeader } from './AdminUi';
import { useAuth } from '../context/AuthContext';
import {
  fetchAdmissions,
  fetchContactMessages,
  fetchGallery,
  fetchPosts,
} from '../lib/api';
import { formatDate, formatDateTime, getErrorMessage, todayISO } from '../lib/utils';import { useRealtimeTables } from '../lib/useRealtime';

import type { Admission, ContactMessage, GalleryItem, Post } from '../types';

interface OverviewData {
  admissions: Admission[];
  messages: ContactMessage[];
  posts: Post[];
  gallery: GalleryItem[];
}

const EMPTY_DATA: OverviewData = { admissions: [], messages: [], posts: [], gallery: [] };

export function AdminOverviewPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [data, setData] = useState<OverviewData>(EMPTY_DATA);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
    setError(null);
    try {
      const [posts, gallery, admissions, messages] = await Promise.all([
        fetchPosts(true),
        fetchGallery(true),
        isAdmin ? fetchAdmissions() : Promise.resolve([]),
        isAdmin ? fetchContactMessages() : Promise.resolve([]),
      ]);
      setData({ posts, gallery, admissions, messages });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeTables(['posts', 'gallery_items', 'admissions', 'contact_messages'], () => {
    void load(true);
  });

  const firstName = (user?.fullName || 'there').split(' ')[0];
  const today = formatDate(todayISO());
  const newEnquiries = data.admissions.filter((item) => item.status === 'new').length;
  const unreadMessages = data.messages.filter((item) => !item.is_read).length;
  const publishedPosts = data.posts.filter((post) => post.is_published).length;
  const draftPosts = data.posts.filter((post) => !post.is_published).length;
  const upcomingEvents = data.posts.filter(
    (post) => post.is_published && post.event_date && post.event_date >= todayISO(),
  ).length;

  const cards = isAdmin
    ? [
        { label: 'New Admission Enquiries', value: newEnquiries, hint: 'Awaiting first contact', Icon: GraduationCap, to: '/admin/admissions', tone: 'gold' },
        { label: 'Unread Messages', value: unreadMessages, hint: 'From the contact form', Icon: Inbox, to: '/admin/messages', tone: 'blue' },
        { label: 'Published Updates', value: publishedPosts, hint: 'Visible on the website', Icon: Newspaper, to: '/admin/news', tone: 'green' },
        { label: 'Gallery Photographs', value: data.gallery.length, hint: 'Published and drafts', Icon: Images, to: '/admin/gallery', tone: 'navy' },
      ]
    : [
        { label: 'Published Updates', value: publishedPosts, hint: 'Visible on the website', Icon: Newspaper, to: '/admin/news', tone: 'green' },
        { label: 'Draft Updates', value: draftPosts, hint: 'Not yet published', Icon: FileText, to: '/admin/news', tone: 'gold' },
        { label: 'Gallery Photographs', value: data.gallery.length, hint: 'Published and drafts', Icon: Images, to: '/admin/gallery', tone: 'blue' },
        { label: 'Upcoming Events', value: upcomingEvents, hint: 'With a future event date', Icon: CalendarDays, to: '/admin/news', tone: 'navy' },
      ];

  const quickActions = [
    { label: 'Edit Website Content', text: 'Update homepage, about, academics and contact details.', to: '/admin/content', Icon: FileText },
    { label: 'Publish an Update', text: 'Create a news article, announcement or event.', to: '/admin/news', Icon: Plus },
    { label: 'Upload a Photo', text: 'Add photographs to the school gallery.', to: '/admin/gallery', Icon: Images },
    { label: 'Update Statistics', text: 'Edit the figures shown on the homepage.', to: '/admin/statistics', Icon: BarChart3 },
  ];

  return (
    <>
      <AdminPageHeader
        title={`Good day, ${firstName}`}
        description={`${today} — here is what is happening across the school website.`}
        actions={
          <Link to="/admin/news" className="btn btn--navy btn--sm">
            <Plus size={16} aria-hidden="true" />
            New Update
          </Link>
        }
      />

      {error && (
        <Alert tone="error" title="Could not load dashboard data">
          {error}
          <button type="button" className="alert__inline-action" onClick={() => void load()}>
            <RefreshCw size={14} aria-hidden="true" /> Try again
          </button>
        </Alert>
      )}

      {loading ? (
        <AdminLoading label="Loading dashboard…" />
      ) : (
        <>
          <div className="admin-stats-grid">
            {cards.map(({ label, value, hint, Icon, to, tone }) => (
              <Link key={label} to={to} className={`admin-stat admin-stat--${tone}`}>
                <span className="admin-stat__icon" aria-hidden="true">
                  <Icon size={22} />
                </span>
                <span className="admin-stat__value">{String(value).padStart(2, '0')}</span>
                <span className="admin-stat__label">{label}</span>
                <span className="admin-stat__hint">{hint}</span>
                <ArrowRight size={16} className="admin-stat__arrow" aria-hidden="true" />
              </Link>
            ))}
          </div>

          <div className="admin-dashboard-grid">
            <div className="admin-dashboard-main">
              {isAdmin ? (
                <section className="admin-card">
                  <div className="admin-card__head">
                    <div>
                      <h2>Recent Admission Enquiries</h2>
                      <p>The latest families who have reached out through the website.</p>
                    </div>
                    <Link to="/admin/admissions" className="text-link">
                      View all
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </div>
                  <div className="admin-card__body admin-card__body--flush">
                    {data.admissions.length === 0 ? (
                      <AdminEmpty
                        icon={<GraduationCap size={26} />}
                        title="No admission enquiries yet"
                        text="New enquiries submitted on the Admissions page will appear here."
                        action={
                          <Link to="/admissions#enquiry" className="btn btn--outline-navy btn--sm">
                            Open enquiry form
                          </Link>
                        }
                      />
                    ) : (
                      <div className="admin-table-wrap">
                        <table className="admin-table">
                          <thead>
                            <tr>
                              <th>Student</th>
                              <th>Class</th>
                              <th>Parent / Guardian</th>
                              <th>Received</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {data.admissions.slice(0, 5).map((item) => (
                              <tr key={item.id}>
                                <td>
                                  <strong>{item.student_name}</strong>
                                  <span>{item.gender}</span>
                                </td>
                                <td>{item.class_applying}</td>
                                <td>
                                  <strong>{item.parent_name}</strong>
                                  <span>{item.phone}</span>
                                </td>
                                <td>{formatDate(item.created_at)}</td>
                                <td>
                                  <span className={`status-badge status-badge--${item.status}`}>{item.status}</span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </section>
              ) : (
                <section className="admin-card">
                  <div className="admin-card__head">
                    <div>
                      <h2>Recent Website Updates</h2>
                      <p>News, announcements and events across the school website.</p>
                    </div>
                    <Link to="/admin/news" className="text-link">
                      View all
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </div>
                  <div className="admin-card__body admin-card__body--flush">
                    {data.posts.length === 0 ? (
                      <AdminEmpty
                        icon={<Newspaper size={26} />}
                        title="No updates yet"
                        text="Create your first news article or announcement."
                        action={
                          <Link to="/admin/news" className="btn btn--navy btn--sm">
                            <Plus size={15} aria-hidden="true" /> Create update
                          </Link>
                        }
                      />
                    ) : (
                      <ul className="admin-recent-list">
                        {data.posts.slice(0, 5).map((post) => (
                          <li key={post.id}>
                            <span className="admin-recent-list__icon" aria-hidden="true">
                              <Newspaper size={18} />
                            </span>
                            <div>
                              <strong>{post.title}</strong>
                              <span>
                                {post.category} · {formatDate(post.event_date || post.created_at)}
                              </span>
                            </div>
                            <span className={`status-badge ${post.is_published ? 'status-badge--enrolled' : 'status-badge--closed'}`}>
                              {post.is_published ? 'Published' : 'Draft'}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </section>
              )}

              <section className="admin-card">
                <div className="admin-card__head">
                  <div>
                    <h2>Quick Actions</h2>
                    <p>Common tasks to keep the website fresh and useful for families.</p>
                  </div>
                </div>
                <div className="admin-card__body">
                  <div className="admin-quick-grid">
                    {quickActions.map(({ label, text, to, Icon }) => (
                      <Link key={to + label} to={to} className="admin-quick">
                        <span className="admin-quick__icon" aria-hidden="true">
                          <Icon size={19} />
                        </span>
                        <strong>{label}</strong>
                        <span>{text}</span>
                      </Link>
                    ))}
                    {isAdmin && (
                      <>
                        <Link to="/admin/admissions" className="admin-quick">
                          <span className="admin-quick__icon" aria-hidden="true">
                            <GraduationCap size={19} />
                          </span>
                          <strong>Review Enquiries</strong>
                          <span>Follow up with prospective families.</span>
                        </Link>
                        <Link to="/admin/team" className="admin-quick">
                          <span className="admin-quick__icon" aria-hidden="true">
                            <Users size={19} />
                          </span>
                          <strong>Manage Team Roles</strong>
                          <span>Review staff access and permissions.</span>
                        </Link>
                      </>
                    )}
                  </div>
                </div>
              </section>
            </div>

            <aside className="admin-dashboard-side">
              {isAdmin ? (
                <section className="admin-card">
                  <div className="admin-card__head">
                    <div>
                      <h2>Recent Messages</h2>
                      <p>Latest notes from the contact form.</p>
                    </div>
                    <Link to="/admin/messages" className="text-link">
                      View all
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </div>
                  <div className="admin-card__body admin-card__body--flush">
                    {data.messages.length === 0 ? (
                      <AdminEmpty
                        icon={<Mail size={26} />}
                        title="No messages yet"
                        text="Messages sent through the Contact page will appear here."
                      />
                    ) : (
                      <ul className="admin-message-list">
                        {data.messages.slice(0, 5).map((message) => (
                          <li key={message.id} className={message.is_read ? '' : 'is-unread'}>
                            <span className="admin-message-list__dot" aria-hidden="true" />
                            <div>
                              <strong>{message.subject}</strong>
                              <span>
                                {message.name} · {formatDateTime(message.created_at)}
                              </span>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </section>
              ) : (
                <section className="admin-card admin-note-card">
                  <span className="admin-note-card__icon" aria-hidden="true">
                    <FileText size={24} />
                  </span>
                  <h2>Your editor access</h2>
                  <p>
                    You can update website content, manage gallery photographs, publish news and edit homepage
                    statistics. Admission enquiries, messages and staff roles are visible to administrators only.
                  </p>
                  <Link to="/admin/content" className="btn btn--navy btn--sm">
                    Open Website Content
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </section>
              )}

              <section className="admin-card admin-note-card admin-note-card--navy">
                <span className="admin-note-card__icon" aria-hidden="true">
                  <BarChart3 size={24} />
                </span>
                <h2>Homepage figures</h2>
                <p>
                  The statistics on the homepage are placeholders until the school updates them with verified figures.
                </p>
                <Link to="/admin/statistics" className="btn btn--gold btn--sm">
                  Update Statistics
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </section>
            </aside>
          </div>
        </>
      )}
    </>
  );
}
