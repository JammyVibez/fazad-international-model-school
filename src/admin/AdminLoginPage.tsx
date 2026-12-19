import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { Alert } from '../components/Alert';
import { Logo } from '../components/Logo';
import { Seo } from '../components/Seo';
import { Spinner } from '../components/Spinner';
import { useAuth } from '../context/AuthContext';
import { DEMO_ACCOUNTS } from '../lib/demoStore';
import { homeForRole, ROLE_LABELS } from '../lib/roles';
import { getErrorMessage, isValidEmail } from '../lib/utils';

export function AdminLoginPage() {
  const { user, loading, signIn, isDemo } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fromState = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;

  if (!loading && user) {
    return <Navigate to={homeForRole(user.role)} replace />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (!isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }
    setSubmitting(true);
    try {
      const signedIn = await signIn(email, password);
      const target = fromState && (signedIn.role === 'teacher' || signedIn.role === 'student' ? fromState.startsWith('/portal') : fromState.startsWith('/admin')) ? fromState : homeForRole(signedIn.role);
      navigate(target, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (accountEmail: string, accountPassword: string) => {
    setEmail(accountEmail);
    setPassword(accountPassword);
    setError(null);
  };

  return (
    <>
      <Seo title="Staff Login" description="Secure staff login for the FAZAD International Model School administration dashboard." />
      <div className="admin-login">
        <section className="admin-login__aside" aria-label="School administration information">
          <div className="admin-login__aside-inner">
            <Link to="/" className="brand brand--light admin-login__brand">
              <span className="brand__logo-wrap brand__logo-wrap--light">
                <Logo className="brand__logo" />
              </span>
              <span className="brand__text">
                <span className="brand__name">FAZAD</span>
                <span className="brand__sub">International Model School</span>
              </span>
            </Link>

            <div className="admin-login__pitch">
              <p className="eyebrow eyebrow--light">School Administration</p>
              <h1>Stewarding our school’s story.</h1>
              <p>
                Sign in to update website content, publish announcements, manage gallery photographs and keep families
                informed.
              </p>
              <ul>
                <li>
                  <span aria-hidden="true">
                    <Check size={14} />
                  </span>
                  Update website pages and school information
                </li>
                <li>
                  <span aria-hidden="true">
                    <Check size={14} />
                  </span>
                  Publish news, events and announcements
                </li>
                <li>
                  <span aria-hidden="true">
                    <Check size={14} />
                  </span>
                  Review admission enquiries and messages
                </li>
              </ul>
            </div>

            <div className="admin-login__aside-footer">
              <ShieldCheck size={18} aria-hidden="true" />
              <p>Role-based access keeps school data secure. Editor and administrator permissions are managed by the school.</p>
            </div>
          </div>
        </section>

        <section className="admin-login__main">
          <div className="admin-login__main-inner">
            <Link to="/" className="admin-login__back">
              <ArrowLeft size={16} aria-hidden="true" />
              Back to website
            </Link>

            <div className="admin-login__card">
              <p className="eyebrow">School Portal</p>
              <h2>Welcome back</h2>
              <p className="admin-login__intro">Sign in with your staff, teacher or student account to continue.</p>

              {error && (
                <Alert tone="error" title="Sign-in failed">
                  {error}
                </Alert>
              )}

              <form className="form" onSubmit={handleSubmit} noValidate>
                <div className="field">
                  <label htmlFor="admin-email">Email Address</label>
                  <div className="input-with-icon">
                    <Mail size={17} aria-hidden="true" />
                    <input
                      id="admin-email"
                      name="email"
                      type="email"
                      autoComplete="username"
                      placeholder="you@fazadschool.ng"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="admin-password">Password</label>
                  <div className="input-with-icon">
                    <Lock size={17} aria-hidden="true" />
                    <input
                      id="admin-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className="input-with-icon__toggle"
                      onClick={() => setShowPassword((current) => !current)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                    </button>
                  </div>
                </div>

                <button type="submit" className="btn btn--gold btn--lg btn--block" disabled={submitting}>
                  {submitting ? (
                    <>
                      <Spinner />
                      Signing In…
                    </>
                  ) : (
                    <>
                      Sign In to Dashboard
                      <ArrowRight size={18} aria-hidden="true" />
                    </>
                  )}
                </button>
              </form>

              {isDemo && (
                <div className="demo-accounts">
                  <div className="demo-accounts__head">
                    <strong>Demo accounts</strong>
                    <span>Preview the dashboard before Supabase is connected.</span>
                  </div>
                  <div className="demo-accounts__grid">
                    {DEMO_ACCOUNTS.map((account) => (
                      <button
                        key={account.email}
                        type="button"
                        className="demo-account"
                        onClick={() => fillDemo(account.email, account.password)}
                      >
                        <span className="demo-account__role">
                          {ROLE_LABELS[account.profile.role]}
                        </span>
                        <strong>{account.email}</strong>
                        <span>{account.password}</span>
                      </button>
                    ))}
                  </div>
                  <p className="demo-accounts__note">
                    Demo authentication is for preview only. In production, Supabase Auth verifies every login and Row
                    Level Security protects the data.
                  </p>
                </div>
              )}
            </div>

            <p className="admin-login__help">
              Need help accessing your account? Contact the school office on{' '}
              <a href="tel:+2348086511682">08086511682</a>.
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
