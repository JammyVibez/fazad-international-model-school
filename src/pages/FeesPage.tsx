import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  FileCheck2,
  FileText,
  GraduationCap,
  Laptop,
  Receipt,
  Search,
  Send,
  Shirt,
  Trash2,
  Upload,
} from 'lucide-react';
import { Alert } from '../components/Alert';
import { CtaBand } from '../components/CtaBand';
import { PageHero } from '../components/PageHero';
import { Reveal } from '../components/Reveal';
import { SectionHeading } from '../components/SectionHeading';
import { Seo } from '../components/Seo';
import { Spinner } from '../components/Spinner';
import { useSiteData } from '../context/DataContext';
import {
  fetchFeeItems,
  fetchFeeSettings,
  lookupFeeStatus,
  submitFeePayment,
  uploadFeeReceipt,
} from '../lib/schoolApi';
import { useRealtimeTables } from '../lib/useRealtime';
import { formatDate, getErrorMessage, todayISO } from '../lib/utils';
import {
  CURRENT_SESSION,
  FEE_TYPE_LABELS,
  PAYMENT_METHODS,
  SCHOOL_CLASSES,
  SESSIONS,
  TERMS,
  type FeeItem,
  type FeeSettings,
  type FeeStatusLookup,
  type FeeType,
} from '../types';

const FEE_ICONS: Record<FeeType, typeof GraduationCap> = {
  school_fee: GraduationCap,
  report_card_fee: FileText,
  software_fee: Laptop,
  sportswear_fee: Shirt,
};

function formatNaira(amount: number): string {
  if (!amount || amount <= 0) return 'Confirm with Bursary';
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(amount);
}

const DEFAULT_CARDS: FeeItem[] = [
  {
    id: 'fee_school_default',
    fee_type: 'school_fee',
    title: 'School Fee',
    description: 'Termly tuition and classroom learning fees. Upload your payment receipt for bursary verification.',
    amount: 0,
    class_level: '',
    is_active: true,
    sort_order: 1,
  },
  {
    id: 'fee_report_card_default',
    fee_type: 'report_card_fee',
    title: 'Report Card Fee',
    description: 'Termly report card processing, printing, and result portal access fee.',
    amount: 0,
    class_level: '',
    is_active: true,
    sort_order: 2,
  },
  {
    id: 'fee_software_default',
    fee_type: 'software_fee',
    title: 'Software Fee',
    description: 'School portal, digital learning platform, and student records software fee.',
    amount: 0,
    class_level: '',
    is_active: true,
    sort_order: 3,
  },
  {
    id: 'fee_sportswear_default',
    fee_type: 'sportswear_fee',
    title: 'Sportswear Fee',
    description: 'School sportswear kit, house jersey, and PE uniform fee. Upload your payment receipt for verification.',
    amount: 0,
    class_level: '',
    is_active: true,
    sort_order: 4,
  },
];

interface FeeFormValues {
  fee_type: FeeType;
  fee_title: string;
  student_name: string;
  admission_number: string;
  class_level: string;
  session: string;
  term: string;
  payer_name: string;
  phone: string;
  email: string;
  amount_paid: string;
  payment_method: string;
  payment_date: string;
  note: string;
}

function makeEmptyForm(): FeeFormValues {
  return {
    fee_type: 'school_fee',
    fee_title: 'School Fee',
    student_name: '',
    admission_number: '',
    class_level: SCHOOL_CLASSES[0],
    session: CURRENT_SESSION,
    term: TERMS[0],
    payer_name: '',
    phone: '',
    email: '',
    amount_paid: '',
    payment_method: PAYMENT_METHODS[0],
    payment_date: todayISO(),
    note: '',
  };
}

export function FeesPage() {
  const { content } = useSiteData();
  const [feeItems, setFeeItems] = useState<FeeItem[]>(DEFAULT_CARDS);
  const [settings, setSettings] = useState<FeeSettings>({
    id: 'main',
    bank_name: '',
    account_name: '',
    account_number: '',
    payment_instructions: '',
  });
  const [loadingFees, setLoadingFees] = useState(true);
  const [copiedAcct, setCopiedAcct] = useState(false);

  const [values, setValues] = useState<FeeFormValues>(makeEmptyForm);
  const [receiptPath, setReceiptPath] = useState('');
  const [receiptName, setReceiptName] = useState('');
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState<string | null>(null);
  const [receiptUploading, setReceiptUploading] = useState(false);
  const [receiptError, setReceiptError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    reference: string;
    studentName: string;
    feeTitle: string;
    amount: number;
  } | null>(null);

  // Payment status lookup
  const [lookupRef, setLookupRef] = useState('');
  const [lookupPhone, setLookupPhone] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupResult, setLookupResult] = useState<FeeStatusLookup | null>(null);

  const formRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<string | null>(null);
  previewRef.current = receiptPreviewUrl;

  useEffect(() => {
    return () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    };
  }, []);

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoadingFees(true);
    try {
      const [items, cfg] = await Promise.all([fetchFeeItems(false), fetchFeeSettings()]);
      if (items.length > 0) setFeeItems(items);
      setSettings(cfg);
    } catch {
      // Keep clean default fee categories visible if request fails temporarily
    } finally {
      if (!silent) setLoadingFees(false);
    }
  }, []);

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  useRealtimeTables(['fee_items', 'fee_settings'], () => {
    void loadData(true);
  });

  const hasBankDetails = Boolean(settings.bank_name || settings.account_number || settings.account_name);

  const classOptions = useMemo(() => {
    const set = new Set<string>([...SCHOOL_CLASSES, ...content.admissions.classes]);
    return [...set];
  }, [content.admissions.classes]);

  const selectFeeCard = (item: FeeItem) => {
    setValues((current) => ({
      ...current,
      fee_type: item.fee_type,
      fee_title: item.title,
      amount_paid: item.amount > 0 ? String(item.amount) : current.amount_paid,
      class_level: item.class_level || current.class_level,
    }));
    setConfirmation(null);
    setSubmitError(null);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleReceiptSelect = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (receiptPreviewUrl) URL.revokeObjectURL(receiptPreviewUrl);
    const nextPreview = file.type.startsWith('image/') ? URL.createObjectURL(file) : null;
    setReceiptPreviewUrl(nextPreview);
    setReceiptName(file.name);
    setReceiptPath('');
    setReceiptError(null);
    setSubmitError(null);
    setReceiptUploading(true);

    try {
      const path = await uploadFeeReceipt(file);
      setReceiptPath(path);
    } catch (err) {
      if (nextPreview) URL.revokeObjectURL(nextPreview);
      setReceiptPreviewUrl(null);
      setReceiptName('');
      setReceiptPath('');
      setReceiptError(getErrorMessage(err));
    } finally {
      setReceiptUploading(false);
    }
  };

  const clearReceipt = () => {
    if (receiptPreviewUrl) URL.revokeObjectURL(receiptPreviewUrl);
    setReceiptPreviewUrl(null);
    setReceiptName('');
    setReceiptPath('');
    setReceiptError(null);
  };

  const handleCopyAccount = async () => {
    if (!settings.account_number) return;
    try {
      await navigator.clipboard.writeText(settings.account_number);
      setCopiedAcct(true);
      window.setTimeout(() => setCopiedAcct(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    if (values.student_name.trim().length < 2) {
      setSubmitError('Enter the student’s full name.');
      return;
    }
    if (values.payer_name.trim().length < 2) {
      setSubmitError('Enter the parent or payer’s name.');
      return;
    }
    if (values.phone.replace(/\D/g, '').length < 7) {
      setSubmitError('Enter a valid phone number.');
      return;
    }
    const parsedAmount = Number(values.amount_paid);
    if (!parsedAmount || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      setSubmitError('Enter the amount paid (greater than ₦0).');
      return;
    }
    if (receiptUploading) {
      setSubmitError('Please wait for the receipt picture to finish uploading.');
      return;
    }
    if (!receiptPath) {
      setReceiptError('Upload a clear picture or PDF of your payment receipt.');
      setSubmitError('Please upload your payment receipt before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitFeePayment({
        fee_type: values.fee_type,
        fee_title: values.fee_title || FEE_TYPE_LABELS[values.fee_type],
        student_name: values.student_name.trim(),
        admission_number: values.admission_number.trim().toUpperCase(),
        class_level: values.class_level,
        session: values.session,
        term: values.term,
        payer_name: values.payer_name.trim(),
        phone: values.phone.trim(),
        email: values.email.trim().toLowerCase(),
        amount_paid: parsedAmount,
        payment_method: values.payment_method,
        payment_date: values.payment_date || todayISO(),
        receipt_path: receiptPath,
        note: values.note.trim(),
      });
      setConfirmation({
        reference: result.reference,
        studentName: values.student_name.trim(),
        feeTitle: values.fee_title || FEE_TYPE_LABELS[values.fee_type],
        amount: parsedAmount,
      });
      setLookupRef(result.reference);
      setLookupPhone(values.phone.trim());
      setValues(makeEmptyForm());
      clearReceipt();
    } catch (err) {
      setSubmitError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLookupError(null);
    setLookupResult(null);
    if (!lookupRef.trim() || lookupPhone.replace(/\D/g, '').length < 7) {
      setLookupError('Enter both your payment reference and the phone number used when uploading.');
      return;
    }
    setLookupLoading(true);
    try {
      const res = await lookupFeeStatus(lookupRef, lookupPhone);
      setLookupResult(res);
    } catch (err) {
      setLookupError(getErrorMessage(err));
    } finally {
      setLookupLoading(false);
    }
  };

  return (
    <>
      <Seo
        title="School Fees & Receipt Upload"
        description="View School Fee, Report Card Fee, Software Fee, and Sportswear Fee details and upload payment receipt pictures for FAZAD INTERNATIONAL MODEL SCHOOL."
        image={content.banners.admissions || '/images/primary.webp'}
      />
      <PageHero
        title="Fees & Payment Receipts"
        subtitle="Pay School Fees, Report Card Fees, Software Fees, and Sportswear Fees, then upload your receipt picture for fast verification."
        image={content.banners.admissions || '/images/primary.webp'}
        crumb="Fees"
      />

      <section className="section section--sky" aria-labelledby="fee-schedule-title">
        <div className="container">
          <Reveal>
            <SectionHeading
              eyebrow="Fee Schedule"
              title="Choose a fee category"
              intro="Select the fee you paid below to pre-fill the receipt upload form."
              align="center"
            />
          </Reveal>

          {loadingFees ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '32px 0' }}>
              <Spinner />
            </div>
          ) : (
            <div className="fee-cards-grid">
              {feeItems.map((item) => {
                const Icon = FEE_ICONS[item.fee_type] ?? Receipt;
                const selected = values.fee_type === item.fee_type && values.fee_title === item.title;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`fee-card ${selected ? 'is-selected' : ''}`}
                    onClick={() => selectFeeCard(item)}
                  >
                    <span className="fee-card__icon" aria-hidden="true">
                      <Icon size={24} />
                    </span>
                    <span className="fee-card__type">
                      {FEE_TYPE_LABELS[item.fee_type]}
                      {item.class_level ? ` · ${item.class_level}` : ''}
                    </span>
                    <h3>{item.title}</h3>
                    <p className="fee-card__amount">{formatNaira(item.amount)}</p>
                    <p className="fee-card__desc">{item.description || 'Upload your payment receipt for verification.'}</p>
                    <span className="fee-card__cta">
                      {selected ? 'Selected — upload receipt below' : 'Select & upload receipt'}
                      <ArrowRight size={15} aria-hidden="true" />
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="fee-bank-card">
            <h3>
              <Building2 size={20} aria-hidden="true" />
              Bank Transfer &amp; Payment Details
            </h3>
            {hasBankDetails ? (
              <>
                <p>
                  {settings.payment_instructions ||
                    'Transfer your fee to the official school account below and upload a clear picture of the receipt.'}
                </p>
                <div className="fee-bank-grid">
                  <div className="fee-bank-item">
                    <span>Bank Name</span>
                    <strong>{settings.bank_name || 'Confirm with Bursary'}</strong>
                  </div>
                  <div className="fee-bank-item">
                    <span>Account Name</span>
                    <strong>{settings.account_name || content.school.name}</strong>
                  </div>
                  <div className="fee-bank-item">
                    <span>Account Number</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'space-between' }}>
                      <strong>{settings.account_number || '—'}</strong>
                      {settings.account_number && (
                        <button
                          type="button"
                          onClick={() => void handleCopyAccount()}
                          className="btn btn--sm btn--outline-light"
                          style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                        >
                          {copiedAcct ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                          {copiedAcct ? 'Copied' : 'Copy'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <p style={{ marginBottom: 0 }}>
                Official bank account details are managed by the school bursary. Contact the school office to confirm
                where to make payment, then upload your payment receipt below.
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="section" id="upload-receipt" ref={formRef}>
        <div className="container admissions-form__grid">
          <div className="admissions-form__info">
            <SectionHeading
              eyebrow="Submit Payment Proof"
              title="Upload your fee receipt picture"
              intro="Our bursary reviews uploaded receipts promptly. Keep your generated reference number to check verification status anytime."
            />

            <div className="fee-lookup-card">
              <h3 style={{ fontSize: '1.05rem', color: 'var(--navy-900)', marginBottom: 6 }}>
                Check Receipt Status
              </h3>
              <p style={{ fontSize: '0.86rem', color: 'var(--muted)', marginBottom: 14 }}>
                Already submitted a payment receipt? Enter your reference number and phone number to check status.
              </p>
              <form onSubmit={handleLookup} noValidate>
                <div className="field" style={{ marginBottom: 12 }}>
                  <label htmlFor="lookup-ref">Payment Reference</label>
                  <input
                    id="lookup-ref"
                    value={lookupRef}
                    onChange={(e) => setLookupRef(e.target.value.toUpperCase())}
                    placeholder="e.g. FZ-FEE-2026-XXXXXX"
                  />
                </div>
                <div className="field" style={{ marginBottom: 14 }}>
                  <label htmlFor="lookup-phone">Phone Number</label>
                  <input
                    id="lookup-phone"
                    type="tel"
                    value={lookupPhone}
                    onChange={(e) => setLookupPhone(e.target.value)}
                    placeholder="e.g. 08086511682"
                  />
                </div>
                {lookupError && <Alert tone="error">{lookupError}</Alert>}
                <button type="submit" className="btn btn--outline-navy btn--block" disabled={lookupLoading} style={{ marginTop: lookupError ? 10 : 0 }}>
                  {lookupLoading ? <Spinner /> : <Search size={16} aria-hidden="true" />}
                  {lookupLoading ? 'Checking…' : 'Check Payment Status'}
                </button>
              </form>

              {lookupResult && (
                <div className="fee-lookup-result" role="status">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <strong style={{ color: 'var(--navy-900)' }}>{lookupResult.reference}</strong>
                    <span className={`status-badge status-badge--${lookupResult.status}`}>
                      {lookupResult.status}
                    </span>
                  </div>
                  <div className="fee-lookup-result__grid">
                    <div>
                      <span>Student</span>
                      <strong>{lookupResult.student_name}</strong>
                    </div>
                    <div>
                      <span>Fee Type</span>
                      <strong>{lookupResult.fee_title}</strong>
                    </div>
                    <div>
                      <span>Amount</span>
                      <strong>{formatNaira(lookupResult.amount_paid)}</strong>
                    </div>
                    <div>
                      <span>Term</span>
                      <strong>{lookupResult.term} ({lookupResult.session})</strong>
                    </div>
                    <div>
                      <span>Payment Date</span>
                      <strong>{formatDate(lookupResult.payment_date)}</strong>
                    </div>
                    <div>
                      <span>Class</span>
                      <strong>{lookupResult.class_level}</strong>
                    </div>
                  </div>
                  {lookupResult.admin_note && (
                    <p style={{ marginTop: 10, fontSize: '0.84rem', color: 'var(--navy-800)' }}>
                      <strong>Bursary Note:</strong> {lookupResult.admin_note}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="admissions-form__card">
            {confirmation ? (
              <div className="form-success" role="status" aria-live="polite">
                <span className="form-success__icon" aria-hidden="true">
                  <CheckCircle2 size={34} />
                </span>
                <p className="eyebrow">Receipt Submitted</p>
                <h3>Thank you!</h3>
                <p>
                  Your <strong>{confirmation.feeTitle}</strong> payment receipt of{' '}
                  <strong>{formatNaira(confirmation.amount)}</strong> for{' '}
                  <strong>{confirmation.studentName}</strong> has been received and is pending verification.
                </p>
                <div className="form-success__ref">
                  <span>Payment Reference</span>
                  <strong>{confirmation.reference}</strong>
                </div>
                <div className="form-success__actions">
                  <button
                    type="button"
                    className="btn btn--navy"
                    onClick={() => {
                      setConfirmation(null);
                      setSubmitError(null);
                    }}
                  >
                    Upload Another Receipt
                  </button>
                  <Link to="/" className="btn btn--outline-navy">
                    Back to Home
                  </Link>
                </div>
              </div>
            ) : (
              <form className="form" onSubmit={handleSubmit} noValidate>
                <div className="form__header">
                  <h3>Fee Payment &amp; Receipt Upload</h3>
                  <p>Upload a clear photo or PDF of your payment receipt for verification.</p>
                </div>

                {submitError && (
                  <Alert tone="error" title="Could not submit receipt">
                    {submitError}
                  </Alert>
                )}

                <div className="form-grid">
                  <div className="field field--full">
                    <label htmlFor="fee_type">
                      Fee Type <span className="req">*</span>
                    </label>
                    <select
                      id="fee_type"
                      value={values.fee_type}
                      onChange={(e) => {
                        const type = e.target.value as FeeType;
                        const matched = feeItems.find((i) => i.fee_type === type);
                        setValues((current) => ({
                          ...current,
                          fee_type: type,
                          fee_title: matched?.title || FEE_TYPE_LABELS[type],
                          amount_paid: matched && matched.amount > 0 ? String(matched.amount) : current.amount_paid,
                        }));
                      }}
                    >
                      <option value="school_fee">School Fee</option>
                      <option value="report_card_fee">Report Card Fee</option>
                      <option value="software_fee">Software Fee</option>
                      <option value="sportswear_fee">Sportswear Fee</option>
                    </select>
                  </div>

                  <div className="field field--full">
                    <label htmlFor="fee_student_name">
                      Student’s Full Name <span className="req">*</span>
                    </label>
                    <input
                      id="fee_student_name"
                      value={values.student_name}
                      onChange={(e) => setValues((c) => ({ ...c, student_name: e.target.value }))}
                      placeholder="e.g. Amina Ibrahim Musa"
                      required
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="fee_admission_no">Admission Number (optional)</label>
                    <input
                      id="fee_admission_no"
                      value={values.admission_number}
                      onChange={(e) => setValues((c) => ({ ...c, admission_number: e.target.value.toUpperCase() }))}
                      placeholder="e.g. FIMS/JSS1A/2026/0001"
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="fee_class_level">
                      Class Level <span className="req">*</span>
                    </label>
                    <select
                      id="fee_class_level"
                      value={values.class_level}
                      onChange={(e) => setValues((c) => ({ ...c, class_level: e.target.value }))}
                    >
                      {classOptions.map((cls) => (
                        <option key={cls} value={cls}>
                          {cls}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="fee_session">
                      Academic Session <span className="req">*</span>
                    </label>
                    <select
                      id="fee_session"
                      value={values.session}
                      onChange={(e) => setValues((c) => ({ ...c, session: e.target.value }))}
                    >
                      {SESSIONS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="fee_term">
                      Term <span className="req">*</span>
                    </label>
                    <select
                      id="fee_term"
                      value={values.term}
                      onChange={(e) => setValues((c) => ({ ...c, term: e.target.value }))}
                    >
                      {TERMS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="fee_amount_paid">
                      Amount Paid (₦) <span className="req">*</span>
                    </label>
                    <input
                      id="fee_amount_paid"
                      type="number"
                      min="1"
                      step="any"
                      value={values.amount_paid}
                      onChange={(e) => setValues((c) => ({ ...c, amount_paid: e.target.value }))}
                      placeholder="e.g. 25000"
                      required
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="fee_payment_date">Payment Date</label>
                    <input
                      id="fee_payment_date"
                      type="date"
                      max={todayISO()}
                      value={values.payment_date}
                      onChange={(e) => setValues((c) => ({ ...c, payment_date: e.target.value }))}
                    />
                  </div>

                  <div className="field field--full">
                    <label htmlFor="fee_method">Payment Method</label>
                    <select
                      id="fee_method"
                      value={values.payment_method}
                      onChange={(e) => setValues((c) => ({ ...c, payment_method: e.target.value }))}
                    >
                      {PAYMENT_METHODS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field field--full">
                    <label htmlFor="fee_payer_name">
                      Parent / Payer Name <span className="req">*</span>
                    </label>
                    <input
                      id="fee_payer_name"
                      value={values.payer_name}
                      onChange={(e) => setValues((c) => ({ ...c, payer_name: e.target.value }))}
                      placeholder="Name on transfer or deposit slip"
                      required
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="fee_phone">
                      Phone Number <span className="req">*</span>
                    </label>
                    <input
                      id="fee_phone"
                      type="tel"
                      value={values.phone}
                      onChange={(e) => setValues((c) => ({ ...c, phone: e.target.value }))}
                      placeholder="e.g. 08086511682"
                      required
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="fee_email">Email Address (optional)</label>
                    <input
                      id="fee_email"
                      type="email"
                      value={values.email}
                      onChange={(e) => setValues((c) => ({ ...c, email: e.target.value }))}
                      placeholder="parent@email.com"
                    />
                  </div>

                  <div className="field field--full">
                    <div className="doc-upload-section">
                      <div className="doc-upload-section__head">
                        <h4>Payment Receipt Picture</h4>
                        <p>Upload a clear screenshot, photo, or PDF of your bank transfer or teller receipt (max 5 MB).</p>
                      </div>
                      <div
                        className={`doc-upload-card doc-upload-card--required ${receiptPath ? 'is-filled' : ''} ${receiptError ? 'is-error' : ''}`}
                      >
                        <div className="doc-upload-card__top">
                          <div className="doc-upload-card__thumb" aria-hidden="true">
                            {receiptPreviewUrl ? (
                              <img src={receiptPreviewUrl} alt="" />
                            ) : receiptPath ? (
                              <FileCheck2 size={24} />
                            ) : (
                              <Receipt size={24} />
                            )}
                          </div>
                          <div className="doc-upload-card__meta">
                            <strong>
                              Receipt Picture / PDF
                              <span className="doc-tag-required">Required</span>
                            </strong>
                            <span>
                              {receiptUploading
                                ? 'Uploading receipt securely…'
                                : receiptPath
                                  ? `Uploaded: ${receiptName}`
                                  : 'JPG, PNG, WebP or PDF (max 5 MB)'}
                            </span>
                          </div>
                        </div>
                        {receiptPreviewUrl && (
                          <div className="receipt-preview-box">
                            <img src={receiptPreviewUrl} alt="Uploaded payment receipt preview" />
                          </div>
                        )}
                        {receiptError && <p className="field-error">{receiptError}</p>}
                        <div className="doc-upload-card__actions">
                          <input
                            id="fee-receipt-upload"
                            type="file"
                            accept="image/jpeg,image/png,image/webp,application/pdf"
                            className="sr-only"
                            disabled={receiptUploading || submitting}
                            onChange={(e) => void handleReceiptSelect(e)}
                          />
                          <label
                            htmlFor="fee-receipt-upload"
                            className={`btn btn--sm ${receiptPath ? 'btn--outline-navy' : 'btn--navy'}`}
                            style={{ cursor: receiptUploading || submitting ? 'not-allowed' : 'pointer' }}
                          >
                            {receiptUploading ? (
                              <>
                                <Spinner /> Uploading…
                              </>
                            ) : (
                              <>
                                <Upload size={14} aria-hidden="true" />
                                {receiptPath ? 'Replace Receipt' : 'Upload Receipt Picture'}
                              </>
                            )}
                          </label>
                          {receiptPath && !receiptUploading && (
                            <button
                              type="button"
                              className="btn btn--sm btn--outline-navy"
                              onClick={clearReceipt}
                              disabled={submitting}
                            >
                              <Trash2 size={14} aria-hidden="true" /> Remove
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="field field--full">
                    <label htmlFor="fee_note">Additional Note (optional)</label>
                    <textarea
                      id="fee_note"
                      rows={3}
                      value={values.note}
                      onChange={(e) => setValues((c) => ({ ...c, note: e.target.value }))}
                      placeholder="e.g. Part payment, paid for two siblings, teller number…"
                    />
                  </div>
                </div>

                <button type="submit" className="btn btn--gold btn--lg btn--block" disabled={submitting || receiptUploading}>
                  {submitting ? (
                    <>
                      <Spinner /> Submitting Receipt…
                    </>
                  ) : receiptUploading ? (
                    <>
                      <Spinner /> Uploading Receipt…
                    </>
                  ) : (
                    <>
                      <Send size={18} aria-hidden="true" />
                      Submit Payment Receipt
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
