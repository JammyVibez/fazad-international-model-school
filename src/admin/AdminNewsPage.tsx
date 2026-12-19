import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Megaphone, Newspaper, Pencil, Plus, Search, Star, Trash2, X } from 'lucide-react';
import { Alert } from '../components/Alert';
import { Spinner } from '../components/Spinner';
import { useSiteData } from '../context/DataContext';
import { deletePost, fetchPosts, savePost } from '../lib/api';
import { formatDate, getErrorMessage, slugify } from '../lib/utils';import { useRealtimeTables } from '../lib/useRealtime';

import { POST_CATEGORIES, type Post, type PostCategory } from '../types';
import {
  AdminEmpty,
  AdminField,
  AdminLoading,
  AdminPageHeader,
  ConfirmDialog,
  ImageField,
} from './AdminUi';

interface PostForm {
  id?: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: PostCategory;
  image_url: string;
  event_date: string;
  is_published: boolean;
  is_featured: boolean;
}

const EMPTY_FORM: PostForm = {
  title: '',
  slug: '',
  excerpt: '',
  content: '',
  category: 'Announcement',
  image_url: '',
  event_date: '',
  is_published: true,
  is_featured: false,
};

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function AdminNewsPage() {
  const { refreshPosts } = useSiteData();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'All' | PostCategory>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<PostForm>(EMPTY_FORM);
  const [slugTouched, setSlugTouched] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Post | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
    setError(null);
    try {
      setPosts(await fetchPosts(true));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeTables(['posts'], () => {
    void load(true);
  });

  useEffect(() => {
    if (!modalOpen) return;
    document.body.classList.add('no-scroll');
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) setModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.classList.remove('no-scroll');
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [modalOpen, saving]);

  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => setSuccess(null), 5000);
    return () => window.clearTimeout(timer);
  }, [success]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return posts.filter((post) => {
      const matchesStatus =
        statusFilter === 'all' || (statusFilter === 'published' ? post.is_published : !post.is_published);
      const matchesCategory = categoryFilter === 'All' || post.category === categoryFilter;
      const matchesSearch =
        !query || post.title.toLowerCase().includes(query) || post.excerpt.toLowerCase().includes(query);
      return matchesStatus && matchesCategory && matchesSearch;
    });
  }, [posts, search, statusFilter, categoryFilter]);

  const openAdd = () => {
    setForm(EMPTY_FORM);
    setSlugTouched(false);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (post: Post) => {
    setForm({
      id: post.id,
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt,
      content: post.content,
      category: post.category,
      image_url: post.image_url,
      event_date: post.event_date ?? '',
      is_published: post.is_published,
      is_featured: post.is_featured,
    });
    setSlugTouched(true);
    setFormError(null);
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
  };

  const handleTitleChange = (value: string) => {
    setForm((current) => ({
      ...current,
      title: value,
      slug: slugTouched ? current.slug : slugify(value),
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = form.title.trim();
    const slug = form.slug.trim();
    const excerpt = form.excerpt.trim();
    const content = form.content.trim();

    if (title.length < 3) {
      setFormError('Enter a title of at least 3 characters.');
      return;
    }
    if (!SLUG_PATTERN.test(slug)) {
      setFormError('The URL slug can use lowercase letters, numbers and single hyphens only.');
      return;
    }
    if (posts.some((post) => post.slug === slug && post.id !== form.id)) {
      setFormError('That URL slug is already used by another update. Please choose a different slug.');
      return;
    }
    if (excerpt.length < 10) {
      setFormError('Write a short summary of at least 10 characters.');
      return;
    }
    if (content.length < 20) {
      setFormError('Write the full update content (at least 20 characters).');
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      await savePost({
        id: form.id,
        title,
        slug,
        excerpt,
        content,
        category: form.category,
        image_url: form.image_url.trim() || '/images/campus.webp',
        event_date: form.event_date || null,
        is_published: form.is_published,
        is_featured: form.is_featured,
      });
      await load();
      await refreshPosts();
      setModalOpen(false);
      setSuccess(form.id ? 'Update saved successfully.' : 'Update published successfully.');
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    try {
      await deletePost(deleteTarget.id);
      await load();
      await refreshPosts();
      setDeleteTarget(null);
      setSuccess('Update deleted.');
    } catch (err) {
      setError(getErrorMessage(err));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <AdminPageHeader
        title="News & Events"
        description="Create and manage announcements, news articles, academic updates and school events."
        actions={
          <button type="button" className="btn btn--navy" onClick={openAdd}>
            <Plus size={17} aria-hidden="true" />
            New Update
          </button>
        }
      />

      {error && (
        <Alert tone="error" title="Something went wrong">
          {error}
        </Alert>
      )}
      {success && (
        <Alert tone="success" onDismiss={() => setSuccess(null)}>
          {success}
        </Alert>
      )}

      <div className="admin-toolbar">
        <div className="admin-search">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            placeholder="Search updates…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search news and events"
          />
        </div>
        <div className="admin-toolbar__filters">
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as 'all' | 'published' | 'draft')}
            aria-label="Filter by status"
          >
            <option value="all">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Drafts</option>
          </select>
          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value as 'All' | PostCategory)}
            aria-label="Filter by category"
          >
            <option value="All">All categories</option>
            {POST_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          <span className="admin-toolbar__count">
            {filtered.length} of {posts.length} updates
          </span>
        </div>
      </div>

      {loading ? (
        <AdminLoading label="Loading news and events…" />
      ) : posts.length === 0 ? (
        <div className="admin-card">
          <AdminEmpty
            icon={<Newspaper size={28} />}
            title="No updates yet"
            text="Publish your first announcement, news article or event."
            action={
              <button type="button" className="btn btn--navy btn--sm" onClick={openAdd}>
                <Plus size={15} aria-hidden="true" /> Create Update
              </button>
            }
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="admin-card">
          <AdminEmpty
            icon={<Search size={28} />}
            title="No updates match your filters"
            text="Try a different search term, status or category."
          />
        </div>
      ) : (
        <div className="admin-card">
          <div className="admin-table-wrap">
            <table className="admin-table admin-table--news">
              <thead>
                <tr>
                  <th>Update</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((post) => (
                  <tr key={post.id}>
                    <td>
                      <div className="admin-news-cell">
                        <img src={post.image_url || '/images/campus.webp'} alt="" aria-hidden="true" loading="lazy" />
                        <div>
                          <strong>
                            {post.title}
                            {post.is_featured && (
                              <span className="admin-featured-tag">
                                <Star size={12} aria-hidden="true" /> Featured
                              </span>
                            )}
                          </strong>
                          <span>/{post.slug}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="admin-category-tag">{post.category}</span>
                    </td>
                    <td>{formatDate(post.event_date || post.created_at)}</td>
                    <td>
                      <span className={`status-badge ${post.is_published ? 'status-badge--enrolled' : 'status-badge--closed'}`}>
                        {post.is_published ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td>
                      <div className="admin-row-actions">
                        <button
                          type="button"
                          className="admin-icon-btn"
                          onClick={() => openEdit(post)}
                          aria-label={`Edit ${post.title}`}
                          title="Edit"
                        >
                          <Pencil size={16} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="admin-icon-btn admin-icon-btn--danger"
                          onClick={() => setDeleteTarget(post)}
                          aria-label={`Delete ${post.title}`}
                          title="Delete"
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalOpen &&
        createPortal(
          <div
            className="modal-backdrop"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeModal();
            }}
          >
            <div className="admin-modal admin-modal--wide" role="dialog" aria-modal="true" aria-labelledby="news-modal-title">
              <div className="admin-modal__head">
                <div>
                  <p className="eyebrow">{form.id ? 'Edit Update' : 'New Update'}</p>
                  <h2 id="news-modal-title">{form.id ? 'Edit news or event' : 'Create news or event'}</h2>
                </div>
                <button type="button" className="admin-icon-btn" onClick={closeModal} aria-label="Close dialog" disabled={saving}>
                  <X size={20} aria-hidden="true" />
                </button>
              </div>
              <form className="admin-form" onSubmit={handleSubmit} noValidate>
                <div className="admin-modal__body">
                  {formError && <Alert tone="error">{formError}</Alert>}
                  <div className="admin-grid-2">
                    <AdminField label="Title" htmlFor="post-title" className="admin-field--full">
                      <input
                        id="post-title"
                        value={form.title}
                        onChange={(event) => handleTitleChange(event.target.value)}
                        placeholder="e.g. Admissions Open for the New Session"
                        required
                      />
                    </AdminField>
                    <AdminField label="URL Slug" hint="Used in the article link. Lowercase letters, numbers and hyphens." htmlFor="post-slug">
                      <input
                        id="post-slug"
                        value={form.slug}
                        onChange={(event) => {
                          setSlugTouched(true);
                          setForm((current) => ({ ...current, slug: slugify(event.target.value) }));
                        }}
                        placeholder="admissions-open"
                        required
                      />
                    </AdminField>
                    <AdminField label="Category" htmlFor="post-category">
                      <select
                        id="post-category"
                        value={form.category}
                        onChange={(event) =>
                          setForm((current) => ({ ...current, category: event.target.value as PostCategory }))
                        }
                      >
                        {POST_CATEGORIES.map((category) => (
                          <option key={category} value={category}>
                            {category}
                          </option>
                        ))}
                      </select>
                    </AdminField>
                    <AdminField label="Event Date" hint="Optional. Set for events or notices with a specific date." htmlFor="post-date">
                      <input
                        id="post-date"
                        type="date"
                        value={form.event_date}
                        onChange={(event) => setForm((current) => ({ ...current, event_date: event.target.value }))}
                      />
                    </AdminField>
                    <AdminField label="Short Summary" hint="Shown on cards and in search results." htmlFor="post-excerpt" className="admin-field--full">
                      <textarea
                        id="post-excerpt"
                        rows={2}
                        value={form.excerpt}
                        onChange={(event) => setForm((current) => ({ ...current, excerpt: event.target.value }))}
                        placeholder="A short summary of the update."
                        required
                      />
                    </AdminField>
                    <AdminField
                      label="Full Content"
                      hint="Separate paragraphs with a blank line."
                      htmlFor="post-content"
                      className="admin-field--full"
                    >
                      <textarea
                        id="post-content"
                        rows={10}
                        value={form.content}
                        onChange={(event) => setForm((current) => ({ ...current, content: event.target.value }))}
                        placeholder="Write the full announcement or article here."
                        required
                      />
                    </AdminField>
                    <div className="admin-field--full">
                      <ImageField
                        label="Cover Image"
                        value={form.image_url}
                        onChange={(url) => setForm((current) => ({ ...current, image_url: url }))}
                        folder="news"
                        help="Upload a landscape image. If left blank, the campus photograph is used."
                      />
                    </div>
                    <div className="admin-field--full admin-checkbox-group">
                      <label className="admin-checkbox">
                        <input
                          type="checkbox"
                          checked={form.is_published}
                          onChange={(event) =>
                            setForm((current) => ({ ...current, is_published: event.target.checked }))
                          }
                        />
                        <span>
                          <strong>Published on the website</strong>
                          <small>Unpublish to save as a draft that visitors cannot see.</small>
                        </span>
                      </label>
                      <label className="admin-checkbox">
                        <input
                          type="checkbox"
                          checked={form.is_featured}
                          onChange={(event) =>
                            setForm((current) => ({ ...current, is_featured: event.target.checked }))
                          }
                        />
                        <span>
                          <strong>Feature this update</strong>
                          <small>Featured updates appear first on the homepage and News page.</small>
                        </span>
                      </label>
                    </div>
                  </div>
                </div>
                <div className="admin-modal__foot">
                  <button type="button" className="btn btn--outline-navy" onClick={closeModal} disabled={saving}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn--gold" disabled={saving}>
                    {saving ? <Spinner /> : <Megaphone size={17} aria-hidden="true" />}
                    {saving ? 'Saving…' : form.id ? 'Save Changes' : form.is_published ? 'Publish Update' : 'Save Draft'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this update?"
        message={
          deleteTarget
            ? `“${deleteTarget.title}” will be permanently removed from the website. This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Update"
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
