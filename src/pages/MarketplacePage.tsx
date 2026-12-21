import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Backpack, BookOpen, CheckCircle2, PenLine, RefreshCw, Send, Shirt, ShoppingBag, Store } from 'lucide-react';
import { Alert } from '../components/Alert';
import { PageHero } from '../components/PageHero';
import { Reveal } from '../components/Reveal';
import { SectionHeading } from '../components/SectionHeading';
import { Seo } from '../components/Seo';
import { Spinner } from '../components/Spinner';
import { useSiteData } from '../context/DataContext';
import { createStoreOrder, fetchProducts } from '../lib/schoolApi';
import { formatDate, getErrorMessage, isValidEmail, isValidPhone } from '../lib/utils';import { useRealtimeTables } from '../lib/useRealtime';

import type { Product, ProductCategory, StoreOrder } from '../types';

const CATEGORY_ICONS: Record<ProductCategory, typeof BookOpen> = {
  Uniforms: Shirt,
  Books: BookOpen,
  Stationery: PenLine,
  Accessories: Backpack,
};

const naira = (value: number) => `₦${value.toLocaleString('en-NG')}`;

interface OrderForm {
  productId: string;
  quantity: string;
  name: string;
  phone: string;
  email: string;
  note: string;
}

export function MarketplacePage() {
  const { content } = useSiteData();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState('');
  const [values, setValues] = useState<OrderForm>({ productId: '', quantity: '1', name: '', phone: '', email: '', note: '' });
  const [formError, setFormError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof OrderForm, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<StoreOrder | null>(null);
  const orderRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
    setError(null);
    try {
      setProducts(await fetchProducts(false));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeTables(['products'], () => {
    void load(true);
  });

  const selectedProduct = useMemo(
    () => products.find((item) => item.id === (values.productId || selectedId)) ?? null,
    [products, selectedId, values.productId],
  );
  const quantity = Math.max(1, Math.min(selectedProduct?.stock || 1, Number(values.quantity) || 1));
  const total = selectedProduct ? selectedProduct.price * quantity : 0;

  const reserve = (product: Product) => {
    setSelectedId(product.id);
    setValues((current) => ({ ...current, productId: product.id, quantity: '1' }));
    setErrors({});
    setFormError(null);
    setSuccess(null);
    window.setTimeout(() => orderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  };

  const setField = <K extends keyof OrderForm>(field: K, value: OrderForm[K]) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setFormError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next: Partial<Record<keyof OrderForm, string>> = {};
    if (!selectedProduct) next.productId = 'Choose an item to reserve.';
    if (values.name.trim().length < 2) next.name = 'Enter your full name.';
    if (!isValidPhone(values.phone)) next.phone = 'Enter a valid phone number.';
    if (!isValidEmail(values.email)) next.email = 'Enter a valid email address.';
    if (!values.quantity || quantity < 1) next.quantity = 'Enter a quantity of at least 1.';
    setErrors(next);
    if (Object.values(next).some(Boolean) || !selectedProduct) return;
    if (quantity > selectedProduct.stock) {
      setFormError(`Only ${selectedProduct.stock} item(s) are shown as available.`);
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      const order = await createStoreOrder({
        customerName: values.name,
        phone: values.phone,
        email: values.email,
        note: values.note,
        items: [{ product_id: selectedProduct.id, name: selectedProduct.name, quantity, unit_price: selectedProduct.price }],
      });
      setSuccess(order);
      setValues({ productId: '', quantity: '1', name: '', phone: '', email: '', note: '' });
      setSelectedId('');
      window.setTimeout(() => orderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Seo
        title="School Store"
        description="Browse school uniforms, books, stationery and accessories at the FAZAD INTERNATIONAL MODEL SCHOOL store and reserve items for pickup."
        image={content.banners.marketplace || '/images/campus.webp'}
      />
      <PageHero
        title="School Store"
        subtitle="Reserve uniforms, books, stationery and school accessories for pickup at the school office."
        image={content.banners.marketplace || '/images/campus.webp'}
        crumb="School Store"
      />

      <section className="section services-page" aria-labelledby="store-title">
        <div className="container">
          <Reveal>
            <SectionHeading
              eyebrow="Marketplace"
              title="Everything your child needs for school"
              intro="Reserve items here and pay at the school store when you collect them. No online payment is taken."
              align="center"
            />
          </Reveal>

          {error && (
            <div className="service-error" role="alert">
              <p>{error}</p>
              <button type="button" className="btn btn--outline-navy btn--sm" onClick={() => void load()}>
                <RefreshCw size={15} aria-hidden="true" /> Try again
              </button>
            </div>
          )}

          {loading ? (
            <div className="service-loading">Loading school store…</div>
          ) : products.length === 0 ? (
            <div className="empty-state">
              <Store size={30} aria-hidden="true" />
              <h3>No items are listed right now</h3>
              <p>Please check back soon or contact the school office.</p>
            </div>
          ) : (
            <div className="store-grid">
              {products.map((product, index) => {
                const Icon = CATEGORY_ICONS[product.category] ?? ShoppingBag;
                return (
                  <Reveal key={product.id} delay={(index % 3) * 60}>
                    <article className="product-card">
                      <div className="product-card__media" aria-hidden="true">
                        {product.image_url ? <img src={product.image_url} alt="" loading="lazy" /> : <Icon size={40} />}
                        <span className="product-card__category">{product.category}</span>
                      </div>
                      <div className="product-card__body">
                        <h3>{product.name}</h3>
                        <p>{product.description}</p>
                        <div className="product-card__foot">
                          <div>
                            <strong>{naira(product.price)}</strong>
                            <span>{product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}</span>
                          </div>
                          <button
                            type="button"
                            className="btn btn--navy btn--sm"
                            disabled={product.stock <= 0}
                            onClick={() => reserve(product)}
                          >
                            Reserve
                          </button>
                        </div>
                      </div>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          )}

          <p className="illustrative-note">
            Store prices and stock are sample data for preview. Confirm current prices, sizes and availability at the
            school store before payment.
          </p>
        </div>
      </section>

      <section className="section section--sky services-page" ref={orderRef} aria-labelledby="reserve-title">
        <div className="container services-grid">
          <Reveal>
            <SectionHeading
              eyebrow="Reserve for Pickup"
              title="Reserve an item"
              intro="Submit a reservation and the school store will contact you to confirm the item, size and pickup time."
            />
            <div className="pin-info-list">
              <article>
                <span className="pin-info-list__icon" aria-hidden="true"><Store size={20} /></span>
                <div>
                  <strong>Pay on pickup</strong>
                  <p>No payment is taken on this website. Pay at the school store when you collect your item.</p>
                </div>
              </article>
              <article>
                <span className="pin-info-list__icon" aria-hidden="true"><ShoppingBag size={20} /></span>
                <div>
                  <strong>Reservation only</strong>
                  <p>A reservation does not confirm stock until the school store contacts you.</p>
                </div>
              </article>
            </div>
            {selectedProduct && (
              <div className="store-selection">
                <span>Selected item</span>
                <strong>{selectedProduct.name}</strong>
                <p>{naira(selectedProduct.price)} each · {selectedProduct.stock} shown in stock</p>
              </div>
            )}
          </Reveal>

          <Reveal className="services-form-card" delay={100}>
            {success ? (
              <div className="form-success" role="status" aria-live="polite">
                <span className="form-success__icon" aria-hidden="true"><CheckCircle2 size={34} /></span>
                <p className="eyebrow">Reservation Received</p>
                <h3>Thank you, {success.customer_name.split(' ')[0]}!</h3>
                <p>
                  Your reservation for <strong>{success.items.map((item) => `${item.quantity} × ${item.name}`).join(', ')}</strong>{' '}
                  has been received. The school store will contact you to confirm pickup. Estimated total:{' '}
                  <strong>{naira(success.total)}</strong>.
                </p>
                <div className="form-success__ref">
                  <span>Your reference</span>
                  <strong>{success.reference}</strong>
                </div>
                <div className="form-success__actions">
                  <button type="button" className="btn btn--navy" onClick={() => setSuccess(null)}>
                    Reserve Another Item
                  </button>
                </div>
              </div>
            ) : (
              <form className="form" onSubmit={handleSubmit} noValidate>
                <div className="form__header">
                  <h3>Reservation Form</h3>
                  <p>Fields marked with <span className="req">*</span> are required.</p>
                </div>
                {formError && <Alert tone="error" title="Could not send your reservation">{formError}</Alert>}
                <div className="form-grid">
                  <div className="field field--full">
                    <label htmlFor="store-product">Item <span className="req">*</span></label>
                    <select
                      id="store-product"
                      value={values.productId || selectedId}
                      onChange={(event) => setField('productId', event.target.value)}
                      aria-invalid={Boolean(errors.productId)}
                    >
                      <option value="">Select an item</option>
                      {products.map((product) => (
                        <option key={product.id} value={product.id} disabled={product.stock <= 0}>
                          {product.name} — {naira(product.price)}
                        </option>
                      ))}
                    </select>
                    {errors.productId && <p className="field-error">{errors.productId}</p>}
                  </div>
                  <div className="field">
                    <label htmlFor="store-quantity">Quantity <span className="req">*</span></label>
                    <input
                      id="store-quantity"
                      type="number"
                      min={1}
                      max={selectedProduct?.stock || undefined}
                      value={values.quantity}
                      onChange={(event) => setField('quantity', event.target.value)}
                      aria-invalid={Boolean(errors.quantity)}
                    />
                    {errors.quantity && <p className="field-error">{errors.quantity}</p>}
                  </div>
                  <div className="field">
                    <label htmlFor="store-total">Estimated Total</label>
                    <input id="store-total" type="text" value={total ? naira(total) : '—'} readOnly />
                  </div>
                  <div className="field field--full">
                    <label htmlFor="store-name">Full Name <span className="req">*</span></label>
                    <input
                      id="store-name"
                      type="text"
                      autoComplete="name"
                      value={values.name}
                      onChange={(event) => setField('name', event.target.value)}
                      aria-invalid={Boolean(errors.name)}
                    />
                    {errors.name && <p className="field-error">{errors.name}</p>}
                  </div>
                  <div className="field">
                    <label htmlFor="store-phone">Phone Number <span className="req">*</span></label>
                    <input
                      id="store-phone"
                      type="tel"
                      autoComplete="tel"
                      value={values.phone}
                      onChange={(event) => setField('phone', event.target.value)}
                      aria-invalid={Boolean(errors.phone)}
                    />
                    {errors.phone && <p className="field-error">{errors.phone}</p>}
                  </div>
                  <div className="field">
                    <label htmlFor="store-email">Email Address <span className="req">*</span></label>
                    <input
                      id="store-email"
                      type="email"
                      autoComplete="email"
                      value={values.email}
                      onChange={(event) => setField('email', event.target.value)}
                      aria-invalid={Boolean(errors.email)}
                    />
                    {errors.email && <p className="field-error">{errors.email}</p>}
                  </div>
                  <div className="field field--full">
                    <label htmlFor="store-note">Note for the School Store</label>
                    <textarea
                      id="store-note"
                      rows={3}
                      placeholder="Optional: size, colour or student class."
                      value={values.note}
                      onChange={(event) => setField('note', event.target.value)}
                    />
                  </div>
                </div>
                <button type="submit" className="btn btn--gold btn--lg btn--block" disabled={submitting}>
                  {submitting ? (
                    <><Spinner /> Sending Reservation…</>
                  ) : (
                    <><Send size={18} aria-hidden="true" /> Reserve Item</>
                  )}
                </button>
                <p className="form__privacy">
                  Reservations are saved for the school store and reviewed during opening hours. Submitted{' '}
                  {formatDate(new Date().toISOString())}.
                </p>
              </form>
            )}
          </Reveal>
        </div>
      </section>
    </>
  );
}
