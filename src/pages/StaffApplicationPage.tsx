import { useState, type FormEvent } from 'react';
import { Award, Banknote, Briefcase, CheckCircle2, FileText, GraduationCap, Printer, ShieldCheck } from 'lucide-react';
import { Alert } from '../components/Alert';
import { PageHero } from '../components/PageHero';
import { DocumentPrintModal, EmploymentFormDoc } from '../components/SchoolDocuments';
import { Seo } from '../components/Seo';
import { useSiteData } from '../context/DataContext';
import { CAREER_LEVELS, DUTY_POSTS, formatNaira } from '../lib/careerFramework';
import { submitStaffApplication } from '../lib/schoolApi';
import { getErrorMessage } from '../lib/utils';

export function StaffApplicationPage() {
  const { content } = useSiteData();
  const [tab, setTab] = useState<'apply' | 'framework'>('apply');
  const [printBlank, setPrintBlank] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [homeAddress, setHomeAddress] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('Female');
  const [qualification, setQualification] = useState('');
  const [subjectSpecialty, setSubjectSpecialty] = useState('');
  const [preferredLevel, setPreferredLevel] = useState(2);
  const [yearsExperience, setYearsExperience] = useState(2);
  const [trcnRegistered, setTrcnRegistered] = useState(false);
  const [trcnNumber, setTrcnNumber] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [nextOfKin, setNextOfKin] = useState('');
  const [refereeName, setRefereeName] = useState('');
  const [refereePhone, setRefereePhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await submitStaffApplication({
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        home_address: homeAddress.trim(),
        date_of_birth: dob || undefined,
        gender,
        qualification: qualification.trim(),
        subject_specialty: subjectSpecialty.trim(),
        preferred_level: preferredLevel,
        years_experience: yearsExperience,
        trcn_registered: trcnRegistered,
        trcn_number: trcnNumber.trim().toUpperCase(),
        bank_name: bankName.trim(),
        account_name: accountName.trim(),
        account_number: accountNumber.trim(),
        next_of_kin: nextOfKin.trim(),
        referee_name: refereeName.trim(),
        referee_phone: refereePhone.trim(),
      });
      setSubmittedRef(res.reference);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Seo
        title="Staff Employment & Career Framework"
        description={`Submit a staff employment application with salary bank account details and explore the 7-level Teacher Career & Grading Framework at ${content.school.name}.`}
      />
      <PageHero
        title="Staff Employment & Career Framework"
        subtitle="Apply to join our teaching team using the official Employment Form (including confidential salary bank details) and explore our transparent 7-level Teacher Career & Grading Framework."
        image={content.banners.about}
        crumb="Staff Hub"
      />

      <section className="section">
        <div className="container">
          <div className="doc-tab-bar">
            <button
              type="button"
              className={`btn ${tab === 'apply' ? 'btn--navy' : 'btn--outline-navy'}`}
              onClick={() => setTab('apply')}
            >
              <Briefcase size={17} aria-hidden="true" />
              Employment Application Form
            </button>
            <button
              type="button"
              className={`btn ${tab === 'framework' ? 'btn--navy' : 'btn--outline-navy'}`}
              onClick={() => setTab('framework')}
            >
              <GraduationCap size={17} aria-hidden="true" />
              7-Level Teacher Career Framework
            </button>
            <button type="button" className="btn btn--outline-navy" onClick={() => setPrintBlank(true)}>
              <Printer size={17} aria-hidden="true" />
              Print Blank Form
            </button>
          </div>

          {tab === 'framework' ? (
            <div>
              <div className="career-intro-banner">
                <div>
                  <h2>7 Levels · 4 Annual Steps Per Level</h2>
                  <p>
                    Every educator progresses on clear merit from <strong>Level 1: Teaching Assistant</strong> to{' '}
                    <strong>Level 7: Principal</strong>. Annual step increments require completing the interactive{' '}
                    <strong>Staff Workshop Course (≥ 70%)</strong> on the Teacher Portal, alongside TRCN certification
                    (L3+) and strong annual appraisal scores.
                  </p>
                </div>
                <div className="career-intro-badges">
                  <span><Award size={16} aria-hidden="true" /> TRCN Required L3+</span>
                  <span><ShieldCheck size={16} aria-hidden="true" /> Workshop Gate (≥70%)</span>
                  <span><Banknote size={16} aria-hidden="true" /> Uniform Auto-Pay</span>
                </div>
              </div>

              <div className="career-framework-grid">
                {CAREER_LEVELS.map((lvl) => (
                  <article key={lvl.level} className="career-level-card">
                    <div className="career-level-card__head">
                      <span className="career-level-pill">Level {lvl.level}</span>
                      <strong>{lvl.title}</strong>
                    </div>
                    <p className="career-level-card__summary">{lvl.summary}</p>
                    <div className="career-level-meta">
                      <div><span>Base (Step 1)</span><strong>{formatNaira(lvl.baseSalary)}</strong></div>
                      <div><span>Step Increment</span><strong>+{formatNaira(lvl.stepIncrement)}/yr</strong></div>
                      <div><span>Min Appraisal</span><strong>{lvl.minAppraisalScore}%</strong></div>
                      <div><span>TRCN</span><strong>{lvl.trcnRequired ? 'Required' : 'Optional'}</strong></div>
                    </div>
                    <p className="career-level-qual"><strong>Qualification:</strong> {lvl.minQualification}</p>
                    <div className="career-steps-mini">
                      {[1, 2, 3, 4].map((s) => (
                        <div key={s}>
                          <span>Step {s}</span>
                          <strong>{formatNaira(lvl.baseSalary + (s - 1) * lvl.stepIncrement)}</strong>
                        </div>
                      ))}
                    </div>
                    <ul className="career-criteria-list">
                      {lvl.promotionCriteria.map((c) => <li key={c}>{c}</li>)}
                    </ul>
                  </article>
                ))}
              </div>

              <div className="admin-card" style={{ marginTop: 28 }}>
                <div className="admin-card__head">
                  <div>
                    <h2>Duty-Post Monthly Allowances</h2>
                    <p>Stacked on top of your Level & Step basic salary for additional leadership responsibilities.</p>
                  </div>
                </div>
                <div className="admin-card__body">
                  <div className="duty-allowances-grid">
                    {DUTY_POSTS.filter((d) => d.defaultAllowance > 0).map((d) => (
                      <div key={d.post} className="duty-allowance-card">
                        <strong>{d.post}</strong>
                        <span className="duty-allowance-amount">{formatNaira(d.defaultAllowance)}/mo</span>
                        <small>{d.description}</small>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : submittedRef ? (
            <div className="form-card" style={{ maxWidth: 680, marginInline: 'auto', textAlign: 'center' }}>
              <CheckCircle2 size={46} style={{ color: '#0ea5e9', margin: '0 auto 12px' }} aria-hidden="true" />
              <h2 className="form-card__title">Application Received</h2>
              <p className="form-card__intro">
                Thank you for applying to <strong>{content.school.name}</strong>. Your reference code is{' '}
                <strong style={{ color: '#0f2957' }}>{submittedRef}</strong>. Your bank account details are encrypted and
                accessible strictly to School Administration. Upon appointment, you will receive your Staff ID and
                official Letter of Appointment.
              </p>
              <button
                type="button"
                className="btn btn--outline-navy"
                onClick={() => {
                  setSubmittedRef(null);
                  setFullName('');
                  setAccountNumber('');
                }}
              >
                Submit Another Application
              </button>
            </div>
          ) : (
            <div className="form-card">
              <h2 className="form-card__title">Official Staff Employment Form</h2>
              <p className="form-card__intro">
                Complete all required fields including your salary bank account details. Appointed staff automatically
                receive an official Appointment Letter, Staff ID, and portal access to the Staff Workshop.
              </p>

              <form className="form" onSubmit={(e) => void handleSubmit(e)}>
                {error && <Alert tone="error" title="Please check your entries">{error}</Alert>}

                <h3 className="doc-form-heading">1. Personal & Contact Information</h3>
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="emp-name">Full Name *</label>
                    <input id="emp-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
                  </div>
                  <div className="field">
                    <label htmlFor="emp-email">Email Address *</label>
                    <input id="emp-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                  </div>
                  <div className="field">
                    <label htmlFor="emp-phone">Phone Number *</label>
                    <input id="emp-phone" required value={phone} onChange={(e) => setPhone(e.target.value)} />
                  </div>
                  <div className="field">
                    <label htmlFor="emp-gender">Gender</label>
                    <select id="emp-gender" value={gender} onChange={(e) => setGender(e.target.value)}>
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="emp-dob">Date of Birth</label>
                    <input id="emp-dob" type="date" value={dob} onChange={(e) => setDob(e.target.value)} />
                  </div>
                  <div className="field">
                    <label htmlFor="emp-address">Residential Address</label>
                    <input id="emp-address" value={homeAddress} onChange={(e) => setHomeAddress(e.target.value)} />
                  </div>
                </div>

                <h3 className="doc-form-heading">2. Qualifications, TRCN & Experience</h3>
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="emp-qual">Highest Qualification *</label>
                    <input id="emp-qual" required value={qualification} onChange={(e) => setQualification(e.target.value)} placeholder="e.g. B.Ed, B.Sc, NCE, M.Ed" />
                  </div>
                  <div className="field">
                    <label htmlFor="emp-subj">Subject / Teaching Specialty</label>
                    <input id="emp-subj" value={subjectSpecialty} onChange={(e) => setSubjectSpecialty(e.target.value)} placeholder="e.g. Mathematics, Primary, English" />
                  </div>
                  <div className="field">
                    <label htmlFor="emp-level">Target Career Level</label>
                    <select id="emp-level" value={preferredLevel} onChange={(e) => setPreferredLevel(Number(e.target.value))}>
                      {CAREER_LEVELS.map((l) => (
                        <option key={l.level} value={l.level}>Level {l.level}: {l.title}</option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="emp-years">Years of Teaching Experience</label>
                    <input id="emp-years" type="number" min={0} max={50} value={yearsExperience} onChange={(e) => setYearsExperience(Number(e.target.value))} />
                  </div>
                  <div className="field">
                    <label htmlFor="emp-trcn-check">TRCN Registration Status</label>
                    <select id="emp-trcn-check" value={trcnRegistered ? 'yes' : 'no'} onChange={(e) => setTrcnRegistered(e.target.value === 'yes')}>
                      <option value="no">Not Yet Registered</option>
                      <option value="yes">Registered with TRCN</option>
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="emp-trcn-no">TRCN Certificate Number</label>
                    <input id="emp-trcn-no" value={trcnNumber} onChange={(e) => setTrcnNumber(e.target.value.toUpperCase())} placeholder="Optional if not yet registered" />
                  </div>
                </div>

                <div className="bank-section-box">
                  <h3 className="doc-form-heading" style={{ marginTop: 0 }}>
                    <ShieldCheck size={18} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} aria-hidden="true" />
                    3. Salary Payment Bank Account Details (Confidential)
                  </h3>
                  <p className="form-note" style={{ marginBottom: 14 }}>
                    Strictly protected: Only School Administration and you can view these details once appointed.
                  </p>
                  <div className="form-grid">
                    <div className="field">
                      <label htmlFor="emp-bank">Bank Name *</label>
                      <input id="emp-bank" required value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="e.g. GTBank, First Bank, Access Bank" />
                    </div>
                    <div className="field">
                      <label htmlFor="emp-acct-name">Account Name *</label>
                      <input id="emp-acct-name" required value={accountName} onChange={(e) => setAccountName(e.target.value)} />
                    </div>
                    <div className="field">
                      <label htmlFor="emp-acct-no">Account Number (10 Digits) *</label>
                      <input
                        id="emp-acct-no"
                        required
                        inputMode="numeric"
                        maxLength={10}
                        pattern="[0-9]{10}"
                        value={accountNumber}
                        onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="0123456789"
                      />
                    </div>
                  </div>
                </div>

                <h3 className="doc-form-heading">4. Next of Kin & Referee</h3>
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="emp-nok">Next of Kin (Name & Phone)</label>
                    <input id="emp-nok" value={nextOfKin} onChange={(e) => setNextOfKin(e.target.value)} />
                  </div>
                  <div className="field">
                    <label htmlFor="emp-ref-name">Referee Full Name</label>
                    <input id="emp-ref-name" value={refereeName} onChange={(e) => setRefereeName(e.target.value)} />
                  </div>
                  <div className="field">
                    <label htmlFor="emp-ref-phone">Referee Phone Number</label>
                    <input id="emp-ref-phone" value={refereePhone} onChange={(e) => setRefereePhone(e.target.value)} />
                  </div>
                </div>

                <div style={{ marginTop: 24 }}>
                  <button type="submit" className="btn btn--gold btn--lg" disabled={submitting}>
                    <FileText size={18} aria-hidden="true" />
                    {submitting ? 'Submitting Application…' : 'Submit Employment Form'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </section>

      {printBlank && (
        <DocumentPrintModal title="Blank Staff Employment Form" onClose={() => setPrintBlank(false)}>
          <EmploymentFormDoc />
        </DocumentPrintModal>
      )}
    </>
  );
}
