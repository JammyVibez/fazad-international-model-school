import { useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, CreditCard, KeyRound, Phone, Send, ShieldCheck } from 'lucide-react';
import { Alert } from '../components/Alert';
import { CtaBand } from '../components/CtaBand';
import { PageHero } from '../components/PageHero';
import { Reveal } from '../components/Reveal';
import { SectionHeading } from '../components/SectionHeading';
import { Seo } from '../components/Seo';
import { Spinner } from '../components/Spinner';
import { useSiteData } from '../context/DataContext';
import { createPinOrder } from '../lib/schoolApi';
import { getErrorMessage, isValidEmail, isValidPhone, phoneToTel, todayISO } from '../lib/utils';
import type { PinOrder, PinType } from '../types';

interface FormValues {
  fullName: string;
  email: string;
  phone: string;
  pinType: PinType;
}

const EMPTY: FormValues = { fullName: '', email: '', phone: '', pinType: 'result' };

export function PinShopPage() {
  const { content } = useSiteData();
  const [values, setValues] = useState<FormValues>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof FormValues, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [order, setOrder] = useState<PinOrder | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const setField = <K extends keyof FormValues>(field: K, value: FormValues[K]) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setServerError(null);
  };

  const validate = () => {
    const next: Partial<Record<keyof FormValues, string>> = {};
    if (values.fullName.trim().length < 2) next.fullName = 'Enter your full name.';
    if (!isValidEmail(values.email)) next.email = 'Enter a valid email address.';
    if (!isValidPhone(values.phone)) next.phone = 'Enter a valid phone number.';
    return next;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.values(next).some(Boolean)) {
      window.setTimeout(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 0);
      return;
    }
    setSubmitting(true);
    setServerError(null);
    try {
      const created = await createPinOrder(values);
      setOrder(created);
      setValues(EMPTY);
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const primaryPhone = content.contact.phones[0] ?? '';

  return (
    <>
      <Seo
        title="PIN Shop"
        description="Request an admission or result PIN for FAZAD INTERNATIONAL MODEL SCHOOL. Pay at the school office and receive your PIN."
        image={content.banners.pinShop || '/images/classroom.webp'}
      />
      <PageHero
        title="PIN Shop"
        subtitle="Request a secure admission or result PIN. The school office confirms payment and issues your PIN."
        image={content.banners.pinShop || '/images/classroom.webp'}
        crumb="PIN Shop"
      />

      <section className="section services-page" aria-labelledby="pin-shop-title">
        <div className="container services-grid">
          <Reveal>
            <SectionHeading
              eyebrow="Secure Access"
              title="Request an admission or result PIN"
              intro="No online payment is taken on this website. Submit your request, pay at the school office, and the office will confirm your PIN on this dashboard."
            />
            <div className="pin-info-list">
              <article>
                <span className="pin-info-list__icon" aria-hidden="true"><KeyRound size={20} /></span>
                <div>
                  <strong>Admission PIN</strong>
                  <p>Used for a full admission application. Quote your PIN when you visit or contact the admissions office.</p>
                </div>
              </article>
              <article>
                <span className="pin-info-list__icon" aria-hidden="true"><ShieldCheck size={20} /></span>
                <div>
                  <strong>Result PIN</strong>
                  <p>Used once on the Results Checker to view and print a student report card for the chosen session and term.</p>
                </div>
              </article>
              <article>
                <span className="pin-info-list__icon" aria-hidden="true"><CreditCard size={20} /></span>
                <div>
                  <strong>Payment is confirmed in person</strong>
                  <p>The current price is confirmed at the school office. This site never asks for card or bank details.</p>
                </div>
              </article>
            </div>

            <div className="pin-contact">
              <h3>Need help?</h3>
              <p>Call the school office to confirm the current PIN price and payment method.</p>
              <div className="pin-contact__phones">
                {content.contact.phones.map((phone) => (
                  <a key={phone} href={`tel:${phoneToTel(phone)}`} className="text-link">
                    <Phone size={15} aria-hidden="true" />
                    {phone}
                  </a>
                ))}
              </div>
              <Link to="/results" className="text-link">
                Go to Results Checker
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </Reveal>

          <Reveal className="services-form-card" delay={100}>
            {order ? (
              <div className="form-success" role="status" aria-live="polite">
                <span className="form-success__icon" aria-hidden="true"><CheckCircle2 size={34} /></span>
                <p className="eyebrow">Request Received</p>
                <h3>Thank you, {order.full_name.split(' ')[0]}!</h3>
                <p>
                  Your request for a <strong>{order.pin_type === 'result' ? 'result PIN' : 'admission PIN'}</strong> has
                  been received. Pay at the school office and quote this reference. The office will confirm your PIN.
                </p>
                <div className="form-success__ref">
                  <span>Your reference</span>
                  <strong>{order.reference}</strong>
                </div>
                <div className="form-success__actions">
                  <button type="button" className="btn btn--navy" onClick={() => setOrder(null)}>
                    Make Another Request
                  </button>
                  {order.pin_type === 'result' ? (
                    <Link to="/results" className="btn btn--outline-navy">Results Checker</Link>
                  ) : (
                    <Link to="/admissions#enquiry" className="btn btn--outline-navy">Admissions</Link>
                  )}
                </div>
              </div>
            ) : (
              <form ref={formRef} className="form" onSubmit={handleSubmit} noValidate>
                <div className="form__header">
                  <h3>PIN Request Form</h3>
                  <p>All fields are required.</p>
                </div>
                {serverError && <Alert tone="error" title="Could not submit your request">{serverError}</Alert>}
                <div className="form-grid">
                  <div className="field field--full">
                    <label htmlFor="pin-name">Full Name <span className="req">*</span></label>
                    <input
                      id="pin-name"
                      type="text"
                      autoComplete="name"
                      value={values.fullName}
                      onChange={(event) => setField('fullName', event.target.value)}
                      aria-invalid={Boolean(errors.fullName)}
                    />
                    {errors.fullName && <p className="field-error">{errors.fullName}</p>}
                  </div>
                  <div className="field">
                    <label htmlFor="pin-email">Email Address <span className="req">*</span></label>
                    <input
                      id="pin-email"
                      type="email"
                      autoComplete="email"
                      value={values.email}
                      onChange={(event) => setField('email', event.target.value)}
                      aria-invalid={Boolean(errors.email)}
                    />
                    {errors.email && <p className="field-error">{errors.email}</p>}
                  </div>
                  <div className="field">
                    <label htmlFor="pin-phone">Phone Number <span className="req">*</span></label>
                    <input
                      id="pin-phone"
                      type="tel"
                      autoComplete="tel"
                      value={values.phone}
                      onChange={(event) => setField('phone', event.target.value)}
                      aria-invalid={Boolean(errors.phone)}
                    />
                    {errors.phone && <p className="field-error">{errors.phone}</p>}
                  </div>
                  <div className="field field--full">
                    <label htmlFor="pin-type">PIN Type <span className="req">*</span></label>
                    <select
                      id="pin-type"
                      value={values.pinType}
                      onChange={(event) => setField('pinType', event.target.value as PinType)}
                    >
                      <option value="result">Result PIN — check and print a report card</option>
                      <option value="admission">Admission PIN — full admission application</option>
                    </select>
                  </div>
                </div>
                <button type="submit" className="btn btn--gold btn--lg btn--block" disabled={submitting}>
                  {submitting ? (
                    <><Spinner /> Submitting Request…</>
                  ) : (
                    <><Send size={18} aria-hidden="true" /> Submit PIN Request</>
                  )}
                </button>
                <p className="form__privacy">
                  This request does not take payment. Keep your reference safe and contact the school office on{' '}
                  {primaryPhone} to complete payment. Requested {todayISO()}.
                </p>
              </form>
            )}
          </Reveal>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
