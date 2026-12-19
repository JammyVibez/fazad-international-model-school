import { useRef, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react';
import { Alert } from '../components/Alert';
import { Logo } from '../components/Logo';
import { PageHero } from '../components/PageHero';
import { Reveal } from '../components/Reveal';
import { SectionHeading } from '../components/SectionHeading';
import { Seo } from '../components/Seo';
import { Spinner } from '../components/Spinner';
import { useSiteData } from '../context/DataContext';
import { submitContactMessage } from '../lib/api';
import { getErrorMessage, phoneToTel, whatsappLink } from '../lib/utils';
import { hasErrors, validateContact, type FieldErrors } from '../lib/validation';
import type { ContactPayload } from '../types';

const EMPTY_FORM: ContactPayload = {
  name: '',
  email: '',
  phone: '',
  subject: '',
  message: '',
};

export function ContactPage() {
  const { content } = useSiteData();
  const { contact, school } = content;
  const [values, setValues] = useState<ContactPayload>(EMPTY_FORM);
  const [errors, setErrors] = useState<FieldErrors<ContactPayload>>({});
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<{ name: string; subject: string } | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [honeypot, setHoneypot] = useState('');
  const formRef = useRef<HTMLFormElement>(null);

  const setField = <K extends keyof ContactPayload>(field: K, value: ContactPayload[K]) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
    setServerError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (honeypot) {
      setSuccess({ name: values.name, subject: values.subject });
      return;
    }
    const nextErrors = validateContact(values);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      window.setTimeout(() => {
        formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      }, 0);
      return;
    }
    setSubmitting(true);
    setServerError(null);
    try {
      const payload: ContactPayload = {
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        phone: values.phone.trim(),
        subject: values.subject.trim(),
        message: values.message.trim(),
      };
      await submitContactMessage(payload);
      setSuccess({ name: payload.name, subject: payload.subject });
      setValues(EMPTY_FORM);
      setErrors({});
    } catch (error) {
      setServerError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const mapSrc = `https://www.google.com/maps?q=${encodeURIComponent(contact.mapQuery)}&output=embed`;
  const mapLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(contact.mapQuery)}`;

  return (
    <>
      <Seo
        title="Contact Us"
        description="Contact FAZAD International Model School at Sanaje/Tunga-Makama, Tafa LGA, Niger State. Call 08086511682, 07084779894 or 09077615013, or send us a message."
        image={content.banners.contact || '/images/classroom.webp'}
      />
      <PageHero
        title="Contact Us"
        subtitle="We would love to hear from you. Reach the school office by phone, WhatsApp, message or a visit."
        image={content.banners.contact || '/images/classroom.webp'}
        crumb="Contact"
      />

      <section className="section contact-section" aria-labelledby="contact-title">
        <div className="container contact-grid">
          <Reveal className="contact-info">
            <SectionHeading eyebrow="Get in Touch" title="We are here to help" />
            <div className="contact-card">
              <div className="contact-card__brand">
                <span className="contact-card__logo-wrap">
                  <Logo className="contact-card__logo" />
                </span>
                <div>
                  <strong>{school.name}</strong>
                  <span>{school.motto}</span>
                </div>
              </div>

              <div className="contact-card__block">
                <span className="contact-card__icon" aria-hidden="true">
                  <MapPin size={20} />
                </span>
                <div>
                  <h3>School Address</h3>
                  <p>{contact.address}</p>
                </div>
              </div>

              <div className="contact-card__block">
                <span className="contact-card__icon" aria-hidden="true">
                  <Phone size={20} />
                </span>
                <div className="contact-card__phones">
                  <h3>Call Us</h3>
                  {contact.phones.map((phone) => (
                    <a key={phone} href={`tel:${phoneToTel(phone)}`} className="call-button">
                      <span className="call-button__icon" aria-hidden="true">
                        <Phone size={16} />
                      </span>
                      <span className="call-button__number">{phone}</span>
                      <span className="call-button__label">Call now</span>
                    </a>
                  ))}
                </div>
              </div>

              {contact.whatsapp && (
                <a
                  href={whatsappLink(contact.whatsapp, 'Hello FAZAD International Model School, I would like to make an enquiry.')}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn--whatsapp btn--block"
                >
                  <MessageCircle size={19} aria-hidden="true" />
                  Chat with us on WhatsApp
                </a>
              )}
            </div>

            <div className="hours-card">
              <h3>
                <Clock size={19} aria-hidden="true" />
                Opening Hours
              </h3>
              <ul>
                {contact.hours.map((item) => (
                  <li key={item.day}>
                    <span>{item.day}</span>
                    <strong>{item.time}</strong>
                  </li>
                ))}
              </ul>
              <p>Hours may vary during school holidays and public holidays.</p>
            </div>
          </Reveal>

          <Reveal className="contact-form-wrap" delay={100}>
            {success ? (
              <div className="form-success" role="status" aria-live="polite">
                <span className="form-success__icon" aria-hidden="true">
                  <CheckCircle2 size={34} />
                </span>
                <p className="eyebrow">Message Sent</p>
                <h3>Thank you, {success.name.split(' ')[0]}!</h3>
                <p>
                  Your message about <strong>{success.subject}</strong> has been received. The school office will
                  respond as soon as possible.
                </p>
                <div className="form-success__actions">
                  <button type="button" className="btn btn--navy" onClick={() => setSuccess(null)}>
                    Send Another Message
                  </button>
                </div>
              </div>
            ) : (
              <form ref={formRef} className="form contact-form" onSubmit={handleSubmit} noValidate>
                <div className="form__header">
                  <h3>Send Us a Message</h3>
                  <p>Complete the form and the school office will get back to you.</p>
                </div>

                {serverError && (
                  <Alert tone="error" title="We could not send your message">
                    {serverError} Please try again or call the school office.
                  </Alert>
                )}

                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="contact-name">
                      Full Name <span className="req">*</span>
                    </label>
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      placeholder="Your full name"
                      value={values.name}
                      onChange={(event) => setField('name', event.target.value)}
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? 'contact-name-error' : undefined}
                    />
                    {errors.name && (
                      <p className="field-error" id="contact-name-error">
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div className="field">
                    <label htmlFor="contact-email">
                      Email Address <span className="req">*</span>
                    </label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      placeholder="you@email.com"
                      value={values.email}
                      onChange={(event) => setField('email', event.target.value)}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? 'contact-email-error' : undefined}
                    />
                    {errors.email && (
                      <p className="field-error" id="contact-email-error">
                        {errors.email}
                      </p>
                    )}
                  </div>

                  <div className="field">
                    <label htmlFor="contact-phone">Phone Number</label>
                    <input
                      id="contact-phone"
                      name="phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="Optional"
                      value={values.phone}
                      onChange={(event) => setField('phone', event.target.value)}
                      aria-invalid={Boolean(errors.phone)}
                      aria-describedby={errors.phone ? 'contact-phone-error' : undefined}
                    />
                    {errors.phone && (
                      <p className="field-error" id="contact-phone-error">
                        {errors.phone}
                      </p>
                    )}
                  </div>

                  <div className="field">
                    <label htmlFor="contact-subject">
                      Subject <span className="req">*</span>
                    </label>
                    <input
                      id="contact-subject"
                      name="subject"
                      type="text"
                      placeholder="e.g. Admission enquiry"
                      value={values.subject}
                      onChange={(event) => setField('subject', event.target.value)}
                      aria-invalid={Boolean(errors.subject)}
                      aria-describedby={errors.subject ? 'contact-subject-error' : undefined}
                    />
                    {errors.subject && (
                      <p className="field-error" id="contact-subject-error">
                        {errors.subject}
                      </p>
                    )}
                  </div>

                  <div className="field field--full">
                    <label htmlFor="contact-message">
                      Message <span className="req">*</span>
                    </label>
                    <textarea
                      id="contact-message"
                      name="message"
                      rows={6}
                      placeholder="How can we help you?"
                      value={values.message}
                      onChange={(event) => setField('message', event.target.value)}
                      aria-invalid={Boolean(errors.message)}
                      aria-describedby={errors.message ? 'contact-message-error' : undefined}
                    />
                    {errors.message && (
                      <p className="field-error" id="contact-message-error">
                        {errors.message}
                      </p>
                    )}
                  </div>

                  <div className="hp-field" aria-hidden="true">
                    <label htmlFor="contact-company">Company</label>
                    <input
                      id="contact-company"
                      name="company"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={honeypot}
                      onChange={(event) => setHoneypot(event.target.value)}
                    />
                  </div>
                </div>

                <button type="submit" className="btn btn--gold btn--lg btn--block" disabled={submitting}>
                  {submitting ? (
                    <>
                      <Spinner />
                      Sending Message…
                    </>
                  ) : (
                    <>
                      <Send size={18} aria-hidden="true" />
                      Send Message
                    </>
                  )}
                </button>
              </form>
            )}
          </Reveal>
        </div>
      </section>

      <section className="section section--sky map-section" aria-labelledby="map-title">
        <div className="container">
          <Reveal>
            <SectionHeading
              eyebrow="Find Us"
              title="Visit our campus in Tafa Local Government Area"
              intro="We are located at Sanaje/Tunga-Makama in Tafa LGA, Niger State. Please call ahead to arrange a visit."
              align="center"
            />
          </Reveal>
          <Reveal>
            <div className="map-wrap">
              <div className="map-fallback" aria-hidden="true">
                <span className="map-fallback__pin">
                  <MapPin size={26} />
                </span>
                <strong>Map preview</strong>
                <span>{contact.mapQuery}</span>
              </div>
              <iframe
                title="Google Map showing the location of FAZAD International Model School"
                src={mapSrc}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
              <div className="map-card">
                <span className="map-card__icon" aria-hidden="true">
                  <MapPin size={22} />
                </span>
                <div>
                  <strong>{school.name}</strong>
                  <p>{contact.address}</p>
                  <a href={mapLink} target="_blank" rel="noreferrer" className="text-link">
                    Open in Google Maps
                    <ExternalLink size={15} aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          </Reveal>
          <p className="illustrative-note">
            Map location is approximate and shows the general Tafa area. Please call the school office to confirm
            directions before visiting.
          </p>
        </div>
      </section>
    </>
  );
}
