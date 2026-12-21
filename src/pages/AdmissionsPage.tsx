import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileCheck2,
  FileText,
  GraduationCap,
  KeyRound,
  LockKeyhole,
  MessageCircle,
  Phone,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { Accordion } from '../components/Accordion';
import { Alert } from '../components/Alert';
import { CtaBand } from '../components/CtaBand';
import { PageHero } from '../components/PageHero';
import { Reveal } from '../components/Reveal';
import { SectionHeading } from '../components/SectionHeading';
import { Seo } from '../components/Seo';
import { Spinner } from '../components/Spinner';
import { useSiteData } from '../context/DataContext';
import {
  submitAdmissionWithPin,
  uploadAdmissionDocument,
  uploadStudentPassport,
  validateAdmissionPin,
} from '../lib/schoolApi';
import { getErrorMessage, phoneToTel, todayISO, whatsappLink } from '../lib/utils';
import { hasErrors, validateAdmission, type FieldErrors } from '../lib/validation';
import type { AdmissionPayload } from '../types';

type DocKind = 'passport' | 'birth_cert' | 'prev_report' | 'transfer_cert' | 'payment_proof';

interface DocSlotState {
  path: string;
  url?: string;
  fileName: string;
  previewUrl: string | null;
  uploading: boolean;
  error: string | null;
}

const EMPTY_DOC_SLOT: DocSlotState = {
  path: '',
  url: '',
  fileName: '',
  previewUrl: null,
  uploading: false,
  error: null,
};

type DocsState = Record<DocKind, DocSlotState>;

function createEmptyDocs(): DocsState {
  return {
    passport: { ...EMPTY_DOC_SLOT },
    birth_cert: { ...EMPTY_DOC_SLOT },
    prev_report: { ...EMPTY_DOC_SLOT },
    transfer_cert: { ...EMPTY_DOC_SLOT },
    payment_proof: { ...EMPTY_DOC_SLOT },
  };
}

const DOC_CONFIG: Array<{
  kind: DocKind;
  label: string;
  hint: string;
  accept: string;
  required: boolean;
}> = [
  {
    kind: 'passport',
    label: 'Passport Photograph',
    hint: 'Clear recent face photo (JPG, PNG or WebP, max 5 MB).',
    accept: 'image/jpeg,image/png,image/webp',
    required: true,
  },
  {
    kind: 'birth_cert',
    label: 'Birth Certificate / Age Declaration',
    hint: 'Image or PDF, max 5 MB (optional).',
    accept: 'image/jpeg,image/png,image/webp,application/pdf',
    required: false,
  },
  {
    kind: 'prev_report',
    label: 'Previous School Report Card',
    hint: 'Image or PDF, max 5 MB (optional).',
    accept: 'image/jpeg,image/png,image/webp,application/pdf',
    required: false,
  },
  {
    kind: 'transfer_cert',
    label: 'Transfer Certificate',
    hint: 'Image or PDF, max 5 MB (optional).',
    accept: 'image/jpeg,image/png,image/webp,application/pdf',
    required: false,
  },
  {
    kind: 'payment_proof',
    label: 'Payment Evidence / Receipt',
    hint: 'Image or PDF, max 5 MB (optional).',
    accept: 'image/jpeg,image/png,image/webp,application/pdf',
    required: false,
  },
];

const EMPTY_FORM: AdmissionPayload = {
  student_name: '',
  date_of_birth: '',
  gender: '',
  class_applying: '',
  parent_name: '',
  phone: '',
  email: '',
  additional_info: '',
};

const PROCESS_ICONS = [FileText, ClipboardList, GraduationCap, Users];

export function AdmissionsPage() {
  const { content } = useSiteData();
  const { admissions, contact, levels } = content;
  const [values, setValues] = useState<AdmissionPayload>(EMPTY_FORM);
  const [errors, setErrors] = useState<FieldErrors<AdmissionPayload>>({});
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<{ id: string; name: string; className: string; phone: string } | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [honeypot, setHoneypot] = useState('');
  const [pin, setPin] = useState('');
  const [unlockedPin, setUnlockedPin] = useState('');
  const [pinChecking, setPinChecking] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [docs, setDocs] = useState<DocsState>(createEmptyDocs);
  const formRef = useRef<HTMLFormElement>(null);
  const docsRef = useRef<HTMLDivElement>(null);
  const docsLatestRef = useRef<DocsState>(docs);
  docsLatestRef.current = docs;

  useEffect(() => {
    return () => {
      for (const slot of Object.values(docsLatestRef.current)) {
        if (slot.previewUrl) URL.revokeObjectURL(slot.previewUrl);
      }
    };
  }, []);

  const resetDocs = () => {
    for (const slot of Object.values(docsLatestRef.current)) {
      if (slot.previewUrl) URL.revokeObjectURL(slot.previewUrl);
    }
    setDocs(createEmptyDocs());
  };

  const handleDocSelect = async (kind: DocKind, event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const previewUrl = file.type.startsWith('image/') ? URL.createObjectURL(file) : null;
    setDocs((current) => {
      if (current[kind].previewUrl) URL.revokeObjectURL(current[kind].previewUrl);
      return {
        ...current,
        [kind]: {
          path: '',
          fileName: file.name,
          previewUrl,
          uploading: true,
          error: null,
        },
      };
    });
    setServerError(null);

    try {
      if (kind === 'passport') {
        const uploaded = await uploadStudentPassport(file);
        setDocs((current) => ({
          ...current,
          passport: {
            ...current.passport,
            path: uploaded.path,
            url: uploaded.url,
            uploading: false,
            error: null,
          },
        }));
      } else {
        const path = await uploadAdmissionDocument(file, kind);
        setDocs((current) => ({
          ...current,
          [kind]: {
            ...current[kind],
            path,
            uploading: false,
            error: null,
          },
        }));
      }
    } catch (err) {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setDocs((current) => ({
        ...current,
        [kind]: {
          path: '',
          fileName: '',
          previewUrl: null,
          uploading: false,
          error: getErrorMessage(err),
        },
      }));
    }
  };

  const handleRemoveDoc = (kind: DocKind) => {
    setDocs((current) => {
      if (current[kind].previewUrl) URL.revokeObjectURL(current[kind].previewUrl);
      return {
        ...current,
        [kind]: { ...EMPTY_DOC_SLOT },
      };
    });
  };

  const setField = <K extends keyof AdmissionPayload>(field: K, value: AdmissionPayload[K]) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
    setServerError(null);
  };

  const handleUnlock = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPinError(null);
    if (!pin.trim()) {
      setPinError('Enter the admission PIN issued by the school.');
      return;
    }
    setPinChecking(true);
    try {
      const result = await validateAdmissionPin(pin);
      setUnlockedPin(result.code);
      setPin(result.code);
    } catch (error) {
      setPinError(getErrorMessage(error));
    } finally {
      setPinChecking(false);
    }
  };

  const anyUploading = Object.values(docs).some((slot) => slot.uploading);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!unlockedPin) {
      setServerError('Unlock the form with an admission PIN first.');
      return;
    }
    if (honeypot) {
      setSuccess({ id: 'FZ-REF', name: values.student_name, className: values.class_applying, phone: values.phone });
      return;
    }
    const nextErrors = validateAdmission(values);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      window.setTimeout(() => {
        formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      }, 0);
      return;
    }
    if (anyUploading) {
      setServerError('Please wait for your document uploads to finish before submitting.');
      return;
    }
    if (!docs.passport.path) {
      setDocs((current) => ({
        ...current,
        passport: {
          ...current.passport,
          error: 'Passport photograph is required before you can submit.',
        },
      }));
      setServerError('Please upload the student’s passport photograph to continue.');
      docsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setSubmitting(true);
    setServerError(null);
    try {
      const payload: AdmissionPayload = {
        student_name: values.student_name.trim(),
        date_of_birth: values.date_of_birth,
        gender: values.gender,
        class_applying: values.class_applying,
        parent_name: values.parent_name.trim(),
        phone: values.phone.trim(),
        email: values.email.trim().toLowerCase(),
        additional_info: values.additional_info.trim(),
        passport_path: docs.passport.path,
        passport_url: docs.passport.url || undefined,
        birth_cert_path: docs.birth_cert.path || undefined,
        prev_report_path: docs.prev_report.path || undefined,
        transfer_cert_path: docs.transfer_cert.path || undefined,
        payment_proof_path: docs.payment_proof.path || undefined,
      };
      const result = await submitAdmissionWithPin(payload, unlockedPin);
      setSuccess({
        id: result.id,
        name: payload.student_name,
        className: payload.class_applying,
        phone: payload.phone,
      });
      setValues(EMPTY_FORM);
      setErrors({});
      resetDocs();
      setPin('');
      setUnlockedPin('');
    } catch (error) {
      setServerError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const primaryPhone = contact.phones[0] ?? '';

  return (
    <>
      <Seo
        title="Admissions"
        description="Apply for admission to FAZAD INTERNATIONAL MODEL SCHOOL. See admission requirements, process, available classes and submit an online admission enquiry."
        image={content.banners.admissions || '/images/primary.webp'}
      />
      <PageHero
        title="Admissions"
        subtitle="A warm welcome awaits your child. Discover how to join the FAZAD INTERNATIONAL MODEL SCHOOL family."
        image={content.banners.admissions || '/images/primary.webp'}
        crumb="Admissions"
      />

      {/* Introduction */}
      <section className="section admissions-intro" aria-labelledby="admissions-intro-title">
        <div className="container admissions-intro__grid">
          <Reveal>
            <span className="status-pill">
              <span className="status-pill__dot" aria-hidden="true" />
              {admissions.statusText}
            </span>
            <SectionHeading eyebrow="Join Our School" title="Begin your child’s journey at FAZAD" intro={admissions.intro} />
            <div className="admissions-intro__actions">
              <a href="#enquiry" className="btn btn--gold">
                Start an Enquiry
                <ArrowRight size={17} aria-hidden="true" />
              </a>
              {primaryPhone && (
                <a href={`tel:${phoneToTel(primaryPhone)}`} className="btn btn--outline-navy">
                  <Phone size={17} aria-hidden="true" />
                  Call Admissions
                </a>
              )}
            </div>
          </Reveal>
          <Reveal delay={120}>
            <aside className="admissions-glance" aria-label="Admissions at a glance">
              <p className="admissions-glance__eyebrow">Admissions at a Glance</p>
              <h2>Your path to FAZAD</h2>
              <ul>
                <li>
                  <span className="admissions-glance__icon" aria-hidden="true">
                    <GraduationCap size={20} />
                  </span>
                  <div>
                    <strong>Nursery to Senior Secondary</strong>
                    <span>A complete learning journey for every stage.</span>
                  </div>
                </li>
                <li>
                  <span className="admissions-glance__icon" aria-hidden="true">
                    <ClipboardList size={20} />
                  </span>
                  <div>
                    <strong>{admissions.process.length} simple steps</strong>
                    <span>From enquiry to registration, we guide you.</span>
                  </div>
                </li>
                <li>
                  <span className="admissions-glance__icon" aria-hidden="true">
                    <Clock size={20} />
                  </span>
                  <div>
                    <strong>Response within two working days</strong>
                    <span>Our admissions team will contact you.</span>
                  </div>
                </li>
              </ul>
              <a href="#enquiry" className="admissions-glance__link">
                Complete the enquiry form
                <ArrowRight size={16} aria-hidden="true" />
              </a>
            </aside>
          </Reveal>
        </div>
      </section>

      {/* Requirements, process and levels */}
      <section className="section section--sky admissions-steps" aria-labelledby="requirements-title">
        <div className="container">
          <Reveal>
            <SectionHeading
              eyebrow="How to Apply"
              title="Requirements and admission process"
              intro="Everything you need to know before you begin your application."
              align="center"
            />
          </Reveal>
          <div className="admissions-steps__grid">
            <Reveal>
              <article className="requirements-card">
                <h3 id="requirements-title">
                  <span aria-hidden="true">
                    <ShieldCheck size={22} />
                  </span>
                  Admission Requirements
                </h3>
                <ul className="check-list check-list--large">
                  {admissions.requirements.map((item) => (
                    <li key={item}>
                      <span aria-hidden="true">
                        <Check size={14} />
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
                <p className="requirements-card__note">
                  Our admissions office will confirm any additional documents required for your child’s class.
                </p>
              </article>
            </Reveal>

            <Reveal delay={100}>
              <article className="process-card">
                <h3>Admission Process</h3>
                <ol className="process-list">
                  {admissions.process.map((step, index) => {
                    const Icon = PROCESS_ICONS[index % PROCESS_ICONS.length];
                    return (
                      <li key={step.title}>
                        <span className="process-list__number">{String(index + 1).padStart(2, '0')}</span>
                        <div>
                          <h4>
                            <Icon size={17} aria-hidden="true" />
                            {step.title}
                          </h4>
                          <p>{step.description}</p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </article>
            </Reveal>
          </div>

          <Reveal>
            <div className="available-levels">
              <h3>Available Academic Levels</h3>
              <div className="available-levels__grid">
                {levels.items.map((level) => (
                  <Link key={level.id} to={`/academics#${level.id}`} className="available-level">
                    <span className="available-level__tag">{level.tag}</span>
                    <strong>{level.name}</strong>
                    <span className="available-level__link">
                      View programme
                      <ArrowRight size={15} aria-hidden="true" />
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Enquiry form */}
      <section className="section admissions-form-section" id="enquiry" aria-labelledby="enquiry-title">
        <div className="container admissions-form__grid">
          <Reveal className="admissions-form__info">
            <SectionHeading eyebrow="Online Admission Enquiry" title="Apply for Admission" />
            <p className="admissions-form__note">{admissions.formNote}</p>
            <div className="admissions-contact-card">
              <h3>Prefer to speak with us?</h3>
              <p>Our admissions team is happy to answer your questions and arrange a school visit.</p>
              <ul>
                {contact.phones.map((phone) => (
                  <li key={phone}>
                    <a href={`tel:${phoneToTel(phone)}`} className="admissions-contact-card__phone">
                      <Phone size={16} aria-hidden="true" />
                      {phone}
                    </a>
                  </li>
                ))}
              </ul>
              {contact.whatsapp && (
                <a
                  href={whatsappLink(
                    contact.whatsapp,
                    'Hello FAZAD INTERNATIONAL MODEL SCHOOL, I would like to ask about admission.',
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn--whatsapp btn--block"
                >
                  <MessageCircle size={18} aria-hidden="true" />
                  Chat on WhatsApp
                </a>
              )}
              <p className="admissions-contact-card__hours">
                <Clock size={15} aria-hidden="true" />
                {contact.hours[0]?.day}: {contact.hours[0]?.time}
              </p>
            </div>
          </Reveal>

          <Reveal className="admissions-form__card" delay={100}>
            {success ? (
              <div className="form-success" role="status" aria-live="polite">
                <span className="form-success__icon" aria-hidden="true">
                  <CheckCircle2 size={34} />
                </span>
                <p className="eyebrow">Enquiry Received</p>
                <h3>Thank you, {success.name.split(' ')[0]}!</h3>
                <p>
                  Your admission enquiry for <strong>{success.className}</strong> has been received. Our admissions
                  team will contact you on <strong>{success.phone}</strong> within two working days.
                </p>
                <div className="form-success__ref">
                  <span>Your reference</span>
                  <strong>{success.id}</strong>
                </div>
                <div className="form-success__actions">
                  <button type="button" className="btn btn--navy" onClick={() => { setSuccess(null); setPinError(null); setServerError(null); }}>
                    Submit Another Enquiry
                  </button>
                  <Link to="/" className="btn btn--outline-navy">
                    Back to Home
                  </Link>
                </div>
              </div>
            ) : !unlockedPin ? (
              <form className="form admission-pin-gate" onSubmit={handleUnlock} noValidate>
                <div className="form__header">
                  <span className="admission-pin-gate__icon" aria-hidden="true"><LockKeyhole size={24} /></span>
                  <h3>Enter Admission PIN</h3>
                  <p>The admission form is protected. Enter the admission PIN issued by the school office to unlock it.</p>
                </div>
                {pinError && (
                  <Alert tone="error" title="Could not unlock the form">
                    {pinError}
                  </Alert>
                )}
                <div className="field field--full">
                  <label htmlFor="admission-pin">Admission PIN <span className="req">*</span></label>
                  <div className="input-with-icon">
                    <KeyRound size={17} aria-hidden="true" />
                    <input
                      id="admission-pin"
                      type="text"
                      value={pin}
                      onChange={(event) => setPin(event.target.value.toUpperCase())}
                      placeholder="e.g. FZAD-ADM-XXXX-XXXX"
                      autoComplete="off"
                      aria-invalid={Boolean(pinError)}
                    />
                  </div>
                  <p className="field-hint">Each admission PIN can be used for one application. A PIN is marked used after the form is submitted.</p>
                </div>
                <button type="submit" className="btn btn--gold btn--lg btn--block" disabled={pinChecking}>
                  {pinChecking ? (
                    <><Spinner /> Checking PIN…</>
                  ) : (
                    <><LockKeyhole size={18} aria-hidden="true" /> Unlock Admission Form</>
                  )}
                </button>
                <div className="checker-links">
                  <Link to="/pin-shop" className="btn btn--outline-navy btn--sm">
                    Request an Admission PIN
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                  <Link to="/contact" className="text-link">Contact the school office</Link>
                </div>
              </form>
            ) : (
              <form ref={formRef} className="form" onSubmit={handleSubmit} noValidate>
                <div className="form__header">
                  <h3>Admission Enquiry Form</h3>
                  <p>Fields marked with <span className="req">*</span> are required.</p>
                </div>
                <div className="admission-pin-applied" role="status">
                  <ShieldCheck size={17} aria-hidden="true" />
                  <span>Admission PIN <strong>{unlockedPin}</strong> applied</span>
                  <button
                    type="button"
                    className="text-link"
                    onClick={() => {
                      setUnlockedPin('');
                      setPin('');
                      resetDocs();
                      setPinError(null);
                      setServerError(null);
                    }}
                  >
                    Use a different PIN
                  </button>
                </div>

                {serverError && (
                  <Alert tone="error" title="We could not submit your enquiry">
                    {serverError} Please check your connection and try again, or call the school office.
                  </Alert>
                )}

                <div className="form-grid">
                  <div className="field field--full">
                    <label htmlFor="student_name">
                      Student’s Full Name <span className="req">*</span>
                    </label>
                    <input
                      id="student_name"
                      name="student_name"
                      type="text"
                      autoComplete="name"
                      placeholder="e.g. Amina Ibrahim Musa"
                      value={values.student_name}
                      onChange={(event) => setField('student_name', event.target.value)}
                      aria-invalid={Boolean(errors.student_name)}
                      aria-describedby={errors.student_name ? 'student_name-error' : undefined}
                    />
                    {errors.student_name && (
                      <p className="field-error" id="student_name-error">
                        {errors.student_name}
                      </p>
                    )}
                  </div>

                  <div className="field">
                    <label htmlFor="date_of_birth">
                      Date of Birth <span className="req">*</span>
                    </label>
                    <input
                      id="date_of_birth"
                      name="date_of_birth"
                      type="date"
                      max={todayISO()}
                      value={values.date_of_birth}
                      onChange={(event) => setField('date_of_birth', event.target.value)}
                      aria-invalid={Boolean(errors.date_of_birth)}
                      aria-describedby={errors.date_of_birth ? 'date_of_birth-error' : undefined}
                    />
                    {errors.date_of_birth && (
                      <p className="field-error" id="date_of_birth-error">
                        {errors.date_of_birth}
                      </p>
                    )}
                  </div>

                  <div className="field">
                    <label htmlFor="gender">
                      Gender <span className="req">*</span>
                    </label>
                    <select
                      id="gender"
                      name="gender"
                      value={values.gender}
                      onChange={(event) => setField('gender', event.target.value)}
                      aria-invalid={Boolean(errors.gender)}
                      aria-describedby={errors.gender ? 'gender-error' : undefined}
                    >
                      <option value="">Select gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                    {errors.gender && (
                      <p className="field-error" id="gender-error">
                        {errors.gender}
                      </p>
                    )}
                  </div>

                  <div className="field field--full">
                    <label htmlFor="class_applying">
                      Class Applying For <span className="req">*</span>
                    </label>
                    <select
                      id="class_applying"
                      name="class_applying"
                      value={values.class_applying}
                      onChange={(event) => setField('class_applying', event.target.value)}
                      aria-invalid={Boolean(errors.class_applying)}
                      aria-describedby={errors.class_applying ? 'class_applying-error' : undefined}
                    >
                      <option value="">Select a class</option>
                      {admissions.classes.map((className) => (
                        <option key={className} value={className}>
                          {className}
                        </option>
                      ))}
                    </select>
                    {errors.class_applying && (
                      <p className="field-error" id="class_applying-error">
                        {errors.class_applying}
                      </p>
                    )}
                  </div>

                  <div className="field field--full">
                    <label htmlFor="parent_name">
                      Parent / Guardian Name <span className="req">*</span>
                    </label>
                    <input
                      id="parent_name"
                      name="parent_name"
                      type="text"
                      autoComplete="name"
                      placeholder="e.g. Mr Ibrahim Musa"
                      value={values.parent_name}
                      onChange={(event) => setField('parent_name', event.target.value)}
                      aria-invalid={Boolean(errors.parent_name)}
                      aria-describedby={errors.parent_name ? 'parent_name-error' : undefined}
                    />
                    {errors.parent_name && (
                      <p className="field-error" id="parent_name-error">
                        {errors.parent_name}
                      </p>
                    )}
                  </div>

                  <div className="field">
                    <label htmlFor="phone">
                      Parent Telephone Number <span className="req">*</span>
                    </label>
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="e.g. 08086511682"
                      value={values.phone}
                      onChange={(event) => setField('phone', event.target.value)}
                      aria-invalid={Boolean(errors.phone)}
                      aria-describedby={errors.phone ? 'phone-error' : undefined}
                    />
                    {errors.phone && (
                      <p className="field-error" id="phone-error">
                        {errors.phone}
                      </p>
                    )}
                  </div>

                  <div className="field">
                    <label htmlFor="email">
                      Email Address <span className="req">*</span>
                    </label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      placeholder="e.g. parent@email.com"
                      value={values.email}
                      onChange={(event) => setField('email', event.target.value)}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? 'email-error' : undefined}
                    />
                    {errors.email && (
                      <p className="field-error" id="email-error">
                        {errors.email}
                      </p>
                    )}
                  </div>

                  <div className="field field--full">
                    <label htmlFor="additional_info">Additional Information</label>
                    <textarea
                      id="additional_info"
                      name="additional_info"
                      rows={4}
                      placeholder="Tell us about your child’s previous school, special interests or any support needs (optional)."
                      value={values.additional_info}
                      onChange={(event) => setField('additional_info', event.target.value)}
                      aria-invalid={Boolean(errors.additional_info)}
                      aria-describedby={errors.additional_info ? 'additional_info-error' : 'additional_info-hint'}
                    />
                    <p className="field-hint" id="additional_info-hint">
                      Optional. Please do not include sensitive financial or medical details.
                    </p>
                    {errors.additional_info && (
                      <p className="field-error" id="additional_info-error">
                        {errors.additional_info}
                      </p>
                    )}
                  </div>

                  <div className="field field--full">
                    <div ref={docsRef} className="doc-upload-section">
                      <div className="doc-upload-section__head">
                        <h4>Student Documents</h4>
                        <p>
                          Only the <strong>Passport Photograph</strong> is compulsory. All other documents are optional
                          and can also be brought to the school office later.
                        </p>
                      </div>
                      <div className="doc-upload-grid">
                        {DOC_CONFIG.map((item) => {
                          const slot = docs[item.kind];
                          const inputId = `doc-upload-${item.kind}`;
                          const filled = Boolean(slot.path);
                          const hasErr = Boolean(slot.error);
                          return (
                            <div
                              key={item.kind}
                              className={`doc-upload-card ${item.required ? 'doc-upload-card--required' : ''} ${filled ? 'is-filled' : ''} ${hasErr ? 'is-error' : ''}`}
                            >
                              <div className="doc-upload-card__top">
                                <div className="doc-upload-card__thumb" aria-hidden="true">
                                  {slot.previewUrl ? (
                                    <img src={slot.previewUrl} alt="" />
                                  ) : filled ? (
                                    <FileCheck2 size={24} />
                                  ) : item.kind === 'passport' ? (
                                    <Camera size={24} />
                                  ) : (
                                    <FileText size={22} />
                                  )}
                                </div>
                                <div className="doc-upload-card__meta">
                                  <strong>
                                    {item.label}
                                    {item.required ? (
                                      <span className="doc-tag-required">Required</span>
                                    ) : (
                                      <span className="doc-tag-optional">Optional</span>
                                    )}
                                  </strong>
                                  <span>
                                    {slot.uploading
                                      ? 'Uploading securely…'
                                      : filled
                                        ? `Uploaded: ${slot.fileName}`
                                        : item.hint}
                                  </span>
                                </div>
                              </div>
                              {slot.error && <p className="field-error">{slot.error}</p>}
                              <div className="doc-upload-card__actions">
                                <input
                                  id={inputId}
                                  type="file"
                                  accept={item.accept}
                                  className="sr-only"
                                  disabled={slot.uploading || submitting}
                                  onChange={(event) => void handleDocSelect(item.kind, event)}
                                />
                                <label
                                  htmlFor={inputId}
                                  className={`btn btn--sm ${filled ? 'btn--outline-navy' : item.required ? 'btn--navy' : 'btn--outline-navy'}`}
                                  style={{ cursor: slot.uploading || submitting ? 'not-allowed' : 'pointer' }}
                                >
                                  {slot.uploading ? (
                                    <>
                                      <Spinner /> Uploading…
                                    </>
                                  ) : (
                                    <>
                                      <Upload size={14} aria-hidden="true" />
                                      {filled ? 'Replace File' : item.kind === 'passport' ? 'Upload Passport' : 'Upload File'}
                                    </>
                                  )}
                                </label>
                                {filled && !slot.uploading && (
                                  <button
                                    type="button"
                                    className="btn btn--sm btn--outline-navy"
                                    onClick={() => handleRemoveDoc(item.kind)}
                                    disabled={submitting}
                                  >
                                    <Trash2 size={14} aria-hidden="true" />
                                    Remove
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="hp-field" aria-hidden="true">
                    <label htmlFor="company">Company</label>
                    <input
                      id="company"
                      name="company"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={honeypot}
                      onChange={(event) => setHoneypot(event.target.value)}
                    />
                  </div>
                </div>

                <button type="submit" className="btn btn--gold btn--lg btn--block" disabled={submitting || anyUploading}>
                  {submitting ? (
                    <>
                      <Spinner />
                      Submitting Application…
                    </>
                  ) : anyUploading ? (
                    <>
                      <Spinner />
                      Waiting for Uploads…
                    </>
                  ) : (
                    <>
                      <Send size={18} aria-hidden="true" />
                      Submit Online Registration
                    </>
                  )}
                </button>
                <p className="form__privacy">
                  Your details are used only to process this admission enquiry. Submitting this form does not create a
                  binding admission offer.
                </p>
              </form>
            )}
          </Reveal>
        </div>
      </section>

      {/* FAQs */}
      <section className="section section--sky admissions-faq" id="faqs" aria-labelledby="faqs-title">
        <div className="container admissions-faq__grid">
          <Reveal>
            <SectionHeading
              eyebrow="Frequently Asked Questions"
              title="Answers to common admission questions"
              intro="Still unsure about something? Call the school office or send us a message on WhatsApp."
            />
            <div className="admissions-faq__contact">
              {primaryPhone && (
                <a href={`tel:${phoneToTel(primaryPhone)}`} className="btn btn--navy">
                  <Phone size={17} aria-hidden="true" />
                  {primaryPhone}
                </a>
              )}
              <Link to="/contact" className="text-link">
                Contact the school
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </Reveal>
          <Reveal delay={100}>
            <Accordion items={admissions.faqs} />
          </Reveal>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
