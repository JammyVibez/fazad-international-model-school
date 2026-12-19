import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Package, Pencil, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { Alert } from '../components/Alert';
import { Spinner } from '../components/Spinner';
import {
  deleteProduct,
  fetchProducts,
  fetchStoreOrders,
  saveProduct,
  updateStoreOrderStatus,
} from '../lib/schoolApi';
import { formatDate, getErrorMessage } from '../lib/utils';import { useRealtimeTables } from '../lib/useRealtime';

import {
  PRODUCT_CATEGORIES,
  STORE_ORDER_STATUSES,
  type Product,
  type ProductCategory,
  type StoreOrder,
  type StoreOrderStatus,
} from '../types';
import { AdminEmpty, AdminField, AdminLoading, AdminPageHeader, AdminTabs, ConfirmDialog, ImageField } from './AdminUi';

type Tab = 'products' | 'orders';

interface ProductForm {
  id?: string;
  name: string;
  description: string;
  category: ProductCategory;
  price: string;
  stock: string;
  image_url: string;
  is_active: boolean;
}

const EMPTY: ProductForm = {
  name: '',
  description: '',
  category: 'Books',
  price: '',
  stock: '',
  image_url: '',
  is_active: true,
};

const naira = (value: number) => `₦${value.toLocaleString('en-NG')}`;

export function AdminMarketplacePage() {
  const [tab, setTab] = useState<Tab>('products');
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ProductForm>(EMPTY);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [busyOrder, setBusyOrder] = useState<string | null>(null);

  const load = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
    setError(null);
    try {
      const [nextProducts, nextOrders] = await Promise.all([fetchProducts(true), fetchStoreOrders()]);
      setProducts(nextProducts);
      setOrders(nextOrders);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeTables(['products', 'store_orders'], () => {
    void load(true);
  });

  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => setSuccess(null), 5000);
    return () => window.clearTimeout(timer);
  }, [success]);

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

  const openAdd = () => {
    setForm(EMPTY);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (product: Product) => {
    setForm({
      id: product.id,
      name: product.name,
      description: product.description,
      category: product.category,
      price: String(product.price),
      stock: String(product.stock),
      image_url: product.image_url,
      is_active: product.is_active,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (form.name.trim().length < 3) return setFormError('Enter a product name of at least 3 characters.');
    if (form.description.trim().length < 10) return setFormError('Write a short product description.');
    const price = Number(form.price);
    const stock = Number(form.stock);
    if (!Number.isFinite(price) || price < 0) return setFormError('Enter a valid price of zero or more.');
    if (!Number.isFinite(stock) || stock < 0) return setFormError('Enter a valid stock quantity of zero or more.');
    setSaving(true);
    setFormError(null);
    try {
      await saveProduct({
        id: form.id,
        name: form.name.trim(),
        description: form.description.trim(),
        category: form.category,
        price,
        stock: Math.floor(stock),
        image_url: form.image_url.trim(),
        is_active: form.is_active,
      });
      await load();
      setModalOpen(false);
      setSuccess(form.id ? 'Product updated.' : 'Product added to the school store.');
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProduct(deleteTarget.id);
      await load();
      setDeleteTarget(null);
      setSuccess('Product deleted.');
    } catch (err) {
      setError(getErrorMessage(err));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleOrderStatus = async (order: StoreOrder, status: StoreOrderStatus) => {
    setBusyOrder(order.id);
    setError(null);
    try {
      await updateStoreOrderStatus(order.id, status);
      setOrders((current) => current.map((row) => (row.id === order.id ? { ...row, status } : row)));
      setSuccess(`Order ${order.reference} marked as ${status}.`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyOrder(null);
    }
  };

  return (
    <>
      <AdminPageHeader
        title="School Store"
        description="Manage products, prices, stock and pickup reservations for the school store."
        actions={
          <button type="button" className="btn btn--navy" onClick={openAdd}>
            <Plus size={17} aria-hidden="true" /> New Product
          </button>
        }
      />

      {error && <Alert tone="error" title="Something went wrong">{error}</Alert>}
      {success && <Alert tone="success" onDismiss={() => setSuccess(null)}>{success}</Alert>}

      <AdminTabs
        tabs={[
          { id: 'products', label: `Products (${products.length})` },
          { id: 'orders', label: `Reservations (${orders.length})` },
        ]}
        active={tab}
        onChange={(id) => setTab(id as Tab)}
      />

      {loading ? (
        <AdminLoading label="Loading school store…" />
      ) : tab === 'products' ? (
        products.length === 0 ? (
          <div className="admin-card">
            <AdminEmpty icon={<Package size={28} />} title="No products yet" text="Add uniforms, books, stationery or accessories to the school store." action={<button type="button" className="btn btn--navy btn--sm" onClick={openAdd}><Plus size={15} aria-hidden="true" /> New Product</button>} />
          </div>
        ) : (
          <div className="admin-card">
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr>
                </thead>
                <tbody>
                  {products.map((product) => (
                    <tr key={product.id}>
                      <td><strong>{product.name}</strong><span>{product.description}</span></td>
                      <td><span className="admin-category-tag">{product.category}</span></td>
                      <td>{naira(product.price)}</td>
                      <td>{product.stock}</td>
                      <td>
                        <span className={`status-badge ${product.is_active ? 'status-badge--enrolled' : 'status-badge--closed'}`}>
                          {product.is_active ? 'Active' : 'Hidden'}
                        </span>
                      </td>
                      <td>
                        <div className="admin-row-actions">
                          <button type="button" className="admin-icon-btn" title="Edit" aria-label={`Edit ${product.name}`} onClick={() => openEdit(product)}>
                            <Pencil size={16} aria-hidden="true" />
                          </button>
                          <button type="button" className="admin-icon-btn admin-icon-btn--danger" title="Delete" aria-label={`Delete ${product.name}`} onClick={() => setDeleteTarget(product)}>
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
        )
      ) : orders.length === 0 ? (
        <div className="admin-card">
          <AdminEmpty icon={<ShoppingBag size={28} />} title="No reservations yet" text="Pickup reservations from the School Store page will appear here." />
        </div>
      ) : (
        <div className="admin-card">
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>Reference</th><th>Customer</th><th>Items</th><th>Total</th><th>Created</th><th>Status</th></tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td><strong>{order.reference}</strong></td>
                    <td><strong>{order.customer_name}</strong><span>{order.phone} · {order.email}</span></td>
                    <td>
                      {order.items.map((item) => (
                        <span key={`${order.id}-${item.product_id}`}>{item.quantity} × {item.name}</span>
                      ))}
                      {order.note && <span>Note: {order.note}</span>}
                    </td>
                    <td><strong>{naira(order.total)}</strong></td>
                    <td>{formatDate(order.created_at)}</td>
                    <td>
                      <select
                        value={order.status}
                        onChange={(event) => void handleOrderStatus(order, event.target.value as StoreOrderStatus)}
                        disabled={busyOrder === order.id}
                        aria-label={`Update status for ${order.reference}`}
                      >
                        {STORE_ORDER_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                      </select>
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
          <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setModalOpen(false); }}>
            <div className="admin-modal admin-modal--wide" role="dialog" aria-modal="true" aria-labelledby="product-modal-title">
              <div className="admin-modal__head">
                <div>
                  <p className="eyebrow">{form.id ? 'Edit Product' : 'New Product'}</p>
                  <h2 id="product-modal-title">{form.id ? 'Edit store product' : 'Add store product'}</h2>
                </div>
                <button type="button" className="admin-icon-btn" onClick={() => setModalOpen(false)} aria-label="Close dialog" disabled={saving}><X size={20} aria-hidden="true" /></button>
              </div>
              <form className="admin-form" onSubmit={handleSubmit} noValidate>
                <div className="admin-modal__body">
                  {formError && <Alert tone="error">{formError}</Alert>}
                  <div className="admin-grid-2">
                    <AdminField label="Product Name" htmlFor="product-name" className="admin-field--full">
                      <input id="product-name" value={form.name} onChange={(event) => setForm((c) => ({ ...c, name: event.target.value }))} required />
                    </AdminField>
                    <AdminField label="Category" htmlFor="product-category">
                      <select id="product-category" value={form.category} onChange={(event) => setForm((c) => ({ ...c, category: event.target.value as ProductCategory }))}>
                        {PRODUCT_CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}
                      </select>
                    </AdminField>
                    <AdminField label="Price (₦)" htmlFor="product-price">
                      <input id="product-price" type="number" min={0} step="50" value={form.price} onChange={(event) => setForm((c) => ({ ...c, price: event.target.value }))} required />
                    </AdminField>
                    <AdminField label="Stock Quantity" htmlFor="product-stock">
                      <input id="product-stock" type="number" min={0} value={form.stock} onChange={(event) => setForm((c) => ({ ...c, stock: event.target.value }))} required />
                    </AdminField>
                    <div className="admin-field--full">
                      <ImageField
                        label="Product Image (optional)"
                        value={form.image_url}
                        onChange={(url) => setForm((c) => ({ ...c, image_url: url }))}
                        folder="store"
                        maxWidth={1000}
                        help="Upload a photo of the item or paste an image URL. Leave blank to show a category icon."
                      />
                    </div>
                    <AdminField label="Description" htmlFor="product-description" className="admin-field--full">
                      <textarea id="product-description" rows={3} value={form.description} onChange={(event) => setForm((c) => ({ ...c, description: event.target.value }))} required />
                    </AdminField>
                    <div className="admin-field--full admin-checkbox-group">
                      <label className="admin-checkbox">
                        <input type="checkbox" checked={form.is_active} onChange={(event) => setForm((c) => ({ ...c, is_active: event.target.checked }))} />
                        <span><strong>Visible in the school store</strong><small>Uncheck to hide this product from visitors.</small></span>
                      </label>
                    </div>
                  </div>
                </div>
                <div className="admin-modal__foot">
                  <button type="button" className="btn btn--outline-navy" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</button>
                  <button type="submit" className="btn btn--gold" disabled={saving}>{saving ? <Spinner /> : <Package size={17} aria-hidden="true" />}{saving ? 'Saving…' : 'Save Product'}</button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this product?"
        message={deleteTarget ? `“${deleteTarget.name}” will be permanently removed from the school store.` : ''}
        confirmLabel="Delete Product"
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
