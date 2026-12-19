import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { ImagePlus, Images, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { Alert } from '../components/Alert';
import { Spinner } from '../components/Spinner';
import { useSiteData } from '../context/DataContext';
import { deleteGalleryItem, fetchGallery, saveGalleryItem } from '../lib/api';
import { getErrorMessage } from '../lib/utils';import { useRealtimeTables } from '../lib/useRealtime';

import { GALLERY_CATEGORIES, type GalleryCategory, type GalleryItem } from '../types';
import {
  AdminEmpty,
  AdminField,
  AdminLoading,
  AdminPageHeader,
  ConfirmDialog,
  ImageField,
} from './AdminUi';

interface GalleryForm {
  id?: string;
  title: string;
  category: GalleryCategory;
  image_url: string;
  description: string;
  sort_order: string;
  is_published: boolean;
}

const EMPTY_FORM: GalleryForm = {
  title: '',
  category: 'Academic Activities',
  image_url: '',
  description: '',
  sort_order: '0',
  is_published: true,
};

export function AdminGalleryPage() {
  const { refreshGallery } = useSiteData();
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | GalleryCategory>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<GalleryForm>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<GalleryItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
    setError(null);
    try {
      setItems(await fetchGallery(true));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeTables(['gallery_items'], () => {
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
    return items.filter((item) => {
      const matchesCategory = categoryFilter === 'All' || item.category === categoryFilter;
      const matchesSearch = !query || item.title.toLowerCase().includes(query) || item.description.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [items, search, categoryFilter]);

  const openAdd = () => {
    const nextOrder = items.reduce((max, item) => Math.max(max, item.sort_order), 0) + 1;
    setForm({ ...EMPTY_FORM, sort_order: String(nextOrder) });
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (item: GalleryItem) => {
    setForm({
      id: item.id,
      title: item.title,
      category: item.category,
      image_url: item.image_url,
      description: item.description,
      sort_order: String(item.sort_order),
      is_published: item.is_published,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (form.title.trim().length < 2) {
      setFormError('Enter a title for the photograph.');
      return;
    }
    if (!form.image_url.trim()) {
      setFormError('Upload a photograph or paste an image URL.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      await saveGalleryItem({
        id: form.id,
        title: form.title.trim(),
        category: form.category,
        image_url: form.image_url.trim(),
        description: form.description.trim(),
        sort_order: Number(form.sort_order) || 0,
        is_published: form.is_published,
      });
      await load();
      await refreshGallery();
      setModalOpen(false);
      setSuccess(form.id ? 'Photograph updated successfully.' : 'Photograph added to the gallery.');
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
      await deleteGalleryItem(deleteTarget.id);
      await load();
      await refreshGallery();
      setDeleteTarget(null);
      setSuccess('Photograph deleted from the gallery.');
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
        title="Gallery Manager"
        description="Upload and organise the photographs shown on the Gallery page and homepage preview."
        actions={
          <button type="button" className="btn btn--navy" onClick={openAdd}>
            <Plus size={17} aria-hidden="true" />
            Add Photograph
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
            placeholder="Search photographs…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search gallery photographs"
          />
        </div>
        <div className="admin-toolbar__filters">
          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value as 'All' | GalleryCategory)}
            aria-label="Filter by category"
          >
            <option value="All">All categories</option>
            {GALLERY_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          <span className="admin-toolbar__count">
            {filtered.length} of {items.length} photos
          </span>
        </div>
      </div>

      {loading ? (
        <AdminLoading label="Loading gallery…" />
      ) : items.length === 0 ? (
        <div className="admin-card">
          <AdminEmpty
            icon={<Images size={28} />}
            title="Your gallery is empty"
            text="Add your first photograph to begin showcasing school life."
            action={
              <button type="button" className="btn btn--navy btn--sm" onClick={openAdd}>
                <Plus size={15} aria-hidden="true" /> Add Photograph
              </button>
            }
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="admin-card">
          <AdminEmpty
            icon={<Search size={28} />}
            title="No photographs match your search"
            text="Try a different search term or category."
          />
        </div>
      ) : (
        <div className="admin-media-grid">
          {filtered.map((item) => (
            <article key={item.id} className="admin-media-card">
              <div className="admin-media-card__image">
                <img src={item.image_url} alt={item.title} loading="lazy" />
                <span className={`admin-publish-badge ${item.is_published ? 'is-published' : 'is-draft'}`}>
                  {item.is_published ? 'Published' : 'Draft'}
                </span>
              </div>
              <div className="admin-media-card__body">
                <span className="admin-media-card__category">{item.category}</span>
                <h3>{item.title}</h3>
                <p>{item.description || 'No description added.'}</p>
                <div className="admin-media-card__actions">
                  <span className="admin-media-card__order">Order {item.sort_order}</span>
                  <div>
                    <button
                      type="button"
                      className="admin-icon-btn"
                      onClick={() => openEdit(item)}
                      aria-label={`Edit ${item.title}`}
                      title="Edit"
                    >
                      <Pencil size={16} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="admin-icon-btn admin-icon-btn--danger"
                      onClick={() => setDeleteTarget(item)}
                      aria-label={`Delete ${item.title}`}
                      title="Delete"
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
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
            <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="gallery-modal-title">
              <div className="admin-modal__head">
                <div>
                  <p className="eyebrow">{form.id ? 'Edit Photograph' : 'New Photograph'}</p>
                  <h2 id="gallery-modal-title">{form.id ? 'Update gallery photo' : 'Add gallery photo'}</h2>
                </div>
                <button type="button" className="admin-icon-btn" onClick={closeModal} aria-label="Close dialog" disabled={saving}>
                  <X size={20} aria-hidden="true" />
                </button>
              </div>
              <form className="admin-form" onSubmit={handleSubmit} noValidate>
                <div className="admin-modal__body">
                  {formError && <Alert tone="error">{formError}</Alert>}
                  <div className="admin-grid-2">
                    <AdminField label="Title" htmlFor="gallery-title" className="admin-field--full">
                      <input
                        id="gallery-title"
                        value={form.title}
                        onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                        placeholder="e.g. Reading Hour in the Library"
                        required
                      />
                    </AdminField>
                    <AdminField label="Category" htmlFor="gallery-category">
                      <select
                        id="gallery-category"
                        value={form.category}
                        onChange={(event) =>
                          setForm((current) => ({ ...current, category: event.target.value as GalleryCategory }))
                        }
                      >
                        {GALLERY_CATEGORIES.map((category) => (
                          <option key={category} value={category}>
                            {category}
                          </option>
                        ))}
                      </select>
                    </AdminField>
                    <AdminField label="Display Order" hint="Lower numbers appear first." htmlFor="gallery-order">
                      <input
                        id="gallery-order"
                        type="number"
                        min={0}
                        value={form.sort_order}
                        onChange={(event) => setForm((current) => ({ ...current, sort_order: event.target.value }))}
                      />
                    </AdminField>
                    <AdminField label="Description" htmlFor="gallery-description" className="admin-field--full">
                      <textarea
                        id="gallery-description"
                        rows={3}
                        value={form.description}
                        onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                        placeholder="A short caption shown when the photo is enlarged."
                      />
                    </AdminField>
                    <div className="admin-field--full">
                      <ImageField
                        label="Photograph"
                        value={form.image_url}
                        onChange={(url) => setForm((current) => ({ ...current, image_url: url }))}
                        folder="gallery"
                        help="Upload a JPG, PNG, WebP or GIF under 8 MB. Landscape photographs work best."
                      />
                    </div>
                    <div className="admin-field--full">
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
                          <small>Unpublish to hide this photo from visitors without deleting it.</small>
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
                    {saving ? <Spinner /> : <ImagePlus size={17} aria-hidden="true" />}
                    {saving ? 'Saving…' : form.id ? 'Save Changes' : 'Add Photograph'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this photograph?"
        message={
          deleteTarget
            ? `“${deleteTarget.title}” will be removed from the gallery. This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Photograph"
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
