import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Check, CheckCircle2, Copy, ExternalLink, MessageCircle, Phone, Send, ShieldAlert } from 'lucide-react';
import { Alert } from '../components/Alert';
import { PageHero } from '../components/PageHero';
import { Reveal } from '../components/Reveal';
import { SectionHeading } from '../components/SectionHeading';
import { Seo } from '../components/Seo';
import { Spinner } from '../components/Spinner';
import { useSiteData } from '../context/DataContext';
import { submitComplaint } from '../lib/schoolApi';
import { phoneToTel, whatsappLink } from '../lib/utils';
import { COMPLAINT_CATEGORIES, SCHOOL_CLASSES } from '../types';

interface ComplaintForm {
  complainant_name: string;
  phone: string;
  email: string;
  category: string;
  student_name: string;
  class_level: string;
  message: string;
}

const EMPTY_FORM: ComplaintForm = {
  complainant_name: '',
  phone: '',
  email: '',
  category: COMPLAINT_CATEGORIES[0],
  student_name: '',
  class_level: '',
  message: '',
};

export function ComplaintsPage() {
  const { content } = useSiteData();
  const [form, setForm] = useState<ComplaintForm>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentInfo, setSentInfo] = useState<{
    whatsappUrl: string;
    formattedMessage: string;
    loggedToDb: boolean;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const ownerWhatsapp = content.contact.whatsapp || content.contact.phones[0] || '2348086511682';
  const classOptions = useMemo(
    () => Array.from(new Set([...SCHOOL_CLASSES, ...content.admissions.classes])),
    [content.admissions.classes],
  );

  const buildWhatsAppMessage = (data: ComplaintForm): string => {
    const lines = [
      `*COMPLAINT — ${content.school.name}*`,
      `Category: ${data.category}`,
      `From: ${data.complainant_name.trim()}`,
      `Phone: ${data.phone.trim()}`,
    ];
    if (data.email.trim()) lines.push(`Email: ${data.email.trim()}`);
    if (data.student_name.trim()) lines.push(`Student: ${data.student_name.trim()}`);
    if (data.class_level.trim()) lines.push(`Class: ${data.class_level.trim()}`);
    lines.push('', `Message:`, data.message.trim());
    return lines.join('\n');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (form.complainant_name.trim().length < 2) {
      setError('Enter your full name.');
      return;
    }
    if (form.phone.replace(/\D/g, '').length < 7) {
      setError('Enter a valid phone number so the school owner can reach you.');
      return;
    }
    if (form.message.trim().length < 5) {
      setError('Please write your complaint clearly before sending.');
      return;
    }

    setSubmitting(true);
    const formattedMessage = buildWhatsAppMessage(form);
    const whatsappUrl = whatsappLink(ownerWhatsapp, formattedMessage);
    let loggedToDb = false;

    try {
      await submitComplaint({
        complainant_name: form.complainant_name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim().toLowerCase(),
        category: form.category,
        student_name: form.student_name.trim(),
        class_level: form.class_level.trim(),
        message: form.message.trim(),
      });
      loggedToDb = true;
    } catch {
      // Proceed to WhatsApp immediately even if database logging migration hasn't run yet.
    } finally {
      setSubmitting(false);
    }

    setSentInfo({ whatsappUrl, formattedMessage, loggedToDb });
    setForm(EMPTY_FORM);

    // Automatically route to WhatsApp with the formatted complaint message
    const link = document.createElement('a');
    link.href = whatsappUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleCopy = async () => {
    if (!sentInfo) return;
    try {
      await navigator.clipboard.writeText(sentInfo.formattedMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <>
      <Seo
        title="Complaints & Feedback"
        description={`Submit a direct complaint or concern to the school management of ${content.school.name} via WhatsApp.`}
        image={content.banners.contact || '/images/classroom.webp'}
      />
      <PageHero
        title="Complaints Desk"
        subtitle="Send a direct complaint or concern straight to the school owner on WhatsApp for prompt attention."
        image={content.banners.contact || '/images/classroom.webp'}
        crumb="Complaints"
      />

      <section className="section section--sky">
        <div className="container admissions-form__grid">
          <Reveal className="admissions-form__info">
            <SectionHeading
              eyebrow="Direct Escalation"
              title="We listen and act promptly"
              intro="Fill out the form with your concern. When you click Send, your formatted complaint automatically opens in WhatsApp addressed directly to the school owner."
            />

            <div className="checker-notes">
              <article>
                <span className="checker-notes__icon" aria-hidden="true">
                  <MessageCircle size={19} />
                </span>
                <div>
                  <strong>Instant WhatsApp delivery</strong>
                  <p>Your complaint message is prepared with your name, category, student details and message, ready to send immediately to the owner’s WhatsApp.</p>
                </div>
              </article>
              <article>
                <span className="checker-notes__icon" aria-hidden="true">
                  <ShieldAlert size={19} />
                </span>
                <div>
                  <strong>Confidential &amp; respectful</strong>
                  <p>Every report goes directly to the school leadership so matters regarding welfare, fees, academics or staff are handled fairly.</p>
                </div>
              </article>
              <article>
                <span className="checker-notes__icon" aria-hidden="true">
                  <Phone size={19} />
                </span>
                <div>
                  <strong>Prefer a direct call?</strong>
                  <p>
                    {content.contact.phones.map((phone, idx) => (
                      <span key={phone}>
                        <a href={`tel:${phoneToTel(phone)}`}>{phone}</a>
                        {idx < content.contact.phones.length - 1 ? ' · ' : ''}
                      </span>
                    ))}
                  </p>
                </div>
              </article>
            </div>
          </Reveal>

          <Reveal className="admissions-form__card" delay={80}>
            {sentInfo ? (
              <div className="form-success" role="status" aria-live="polite">
                <span className="form-success__icon" aria-hidden="true">
                  <CheckCircle2 size={34} />
                </span>
                <p className="eyebrow">Ready on WhatsApp</p>
                <h3>Complaint prepared for the owner</h3>
                <p>
                  WhatsApp has been launched with your complaint message
                  {sentInfo.loggedToDb ? ' and a copy has been recorded for the school administration.' : '.'} If
                  WhatsApp did not open automatically, click the button below.
                </p>
                <div className="complaint-preview-box">
                  <pre>{sentInfo.formattedMessage}</pre>
                </div>
                <div className="form-success__actions">
                  <a
                    href={sentInfo.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn--gold"
                  >
                    <MessageCircle size={17} aria-hidden="true" />
                    Send on WhatsApp Now
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                  <button type="button" className="btn btn--outline-navy" onClick={() => void handleCopy()}>
                    {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                    {copied ? 'Copied' : 'Copy Message'}
                  </button>
                  <button type="button" className="btn btn--navy" onClick={() => setSentInfo(null)}>
                    Submit Another
                  </button>
                </div>
                <p style={{ marginTop: 14, fontSize: '0.84rem', color: 'var(--muted)' }}>
                  <Link to="/" className="text-link">Return to Home</Link>
                </p>
              </div>
            ) : (
              <form className="form" onSubmit={handleSubmit} noValidate>
                <div className="form__header">
                  <h3>Submit a Complaint</h3>
                  <p>Your message will automatically launch on WhatsApp to the school owner.</p>
                </div>

                {error && (
                  <Alert tone="error" title="Please check the form">
                    {error}
                  </Alert>
                )}

                <div className="form-grid">
                  <div className="field field--full">
                    <label htmlFor="cmp-name">
                      Your Full Name <span className="req">*</span>
                    </label>
                    <input
                      id="cmp-name"
                      value={form.complainant_name}
                      onChange={(e) => setForm((c) => ({ ...c, complainant_name: e.target.value }))}
                      placeholder="Parent, guardian or student name"
                      required
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="cmp-phone">
                      Phone Number <span className="req">*</span>
                    </label>
                    <input
                      id="cmp-phone"
                      type="tel"
                      value={form.phone}
                      onChange={(e) => setForm((c) => ({ ...c, phone: e.target.value }))}
                      placeholder="e.g. 08086511682"
                      required
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="cmp-email">Email Address (optional)</label>
                    <input
                      id="cmp-email"
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm((c) => ({ ...c, email: e.target.value }))}
                      placeholder="you@email.com"
                    />
                  </div>

                  <div className="field field--full">
                    <label htmlFor="cmp-category">Complaint Category</label>
                    <select
                      id="cmp-category"
                      value={form.category}
                      onChange={(e) => setForm((c) => ({ ...c, category: e.target.value }))}
                    >
                      {COMPLAINT_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="cmp-student">Student Name (optional)</label>
                    <input
                      id="cmp-student"
                      value={form.student_name}
                      onChange={(e) => setForm((c) => ({ ...c, student_name: e.target.value }))}
                      placeholder="Affected student"
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="cmp-class">Class (optional)</label>
                    <select
                      id="cmp-class"
                      value={form.class_level}
                      onChange={(e) => setForm((c) => ({ ...c, class_level: e.target.value }))}
                    >
                      <option value="">Select class (optional)</option>
                      {classOptions.map((cls) => (
                        <option key={cls} value={cls}>
                          {cls}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field field--full">
                    <label htmlFor="cmp-message">
                      Describe Your Complaint <span className="req">*</span>
                    </label>
                    <textarea
                      id="cmp-message"
                      rows={5}
                      value={form.message}
                      onChange={(e) => setForm((c) => ({ ...c, message: e.target.value }))}
                      placeholder="Share clear details so the school management can resolve this quickly…"
                      required
                    />
                  </div>
                </div>

                <button type="submit" className="btn btn--gold btn--lg btn--block" disabled={submitting}>
                  {submitting ? (
                    <>
                      <Spinner /> Preparing WhatsApp Message…
                    </>
                  ) : (
                    <>
                      <Send size={18} aria-hidden="true" />
                      Send Complaint to Owner on WhatsApp
                    </>
                  )}
                </button>
              </form>
            )}
          </Reveal>
        </div>
      </section>
    </>
  );
}
