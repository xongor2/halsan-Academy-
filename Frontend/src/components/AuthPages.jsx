import { settingsApi, writeSettings } from '../services/settingsApi.js';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../services/api.js';
import logo from '../Images/logo/logo.png';
import loginIllustration from '../Images/login-illustration.png';
import { firstAllowedPage } from '../services/pageAccess.js';
import GoogleSignIn from './GoogleSignIn.jsx';

function ThemeIcon({ dark }) {
  return dark ? (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M20.2 15.3A8.5 8.5 0 1 1 8.7 3.8a7 7 0 0 0 11.5 11.5Z" />
    </svg>
  );
}

function AuthLayout({ dark, onToggleTheme, title, description, children }) {
  return (
    <main className="auth-page">
      <button type="button" onClick={onToggleTheme} aria-label={dark ? 'Use light mode' : 'Use dark mode'} className="auth-theme">
        <ThemeIcon dark={dark} />
      </button>
      <div className="auth-card">
        <aside className="auth-welcome">
          <Link to="/home" className="auth-brand">
            <img src={logo} alt="halsan Academy" className="h-16 w-16 rounded-lg bg-white object-contain p-1" />
            <span>halsan Academy</span>
          </Link>
          <div className="auth-welcome-copy">
            <h2>Welcome to<br />your next chapter.</h2>
            <p>Discover online courses and track your learning progress in one place.</p>
            <Link to="/home" className="auth-home">Back to website <span aria-hidden="true">↗</span></Link>
          </div>
          <span className="auth-orb auth-orb-one" aria-hidden="true" />
          <span className="auth-orb auth-orb-two" aria-hidden="true" />
          <p className="auth-welcome-footer">Learn online with halsan Academy</p>
        </aside>
        <section className="auth-form-panel">
          <p className="auth-form-eyebrow">YOUR ONLINE LEARNING PLATFORM</p>
          <h1 className="text-3xl font-bold text-[var(--heading)]">{title}</h1>
          {description && <p className="mt-3 text-sm leading-6 text-[var(--muted)]">{description}</p>}
          {children}
        </section>
      </div>
    </main>
  );
}

function Field({ label, type = 'text', name, autoComplete, placeholder, value, onChange }) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';

  return (
    <div className="block">
      <label htmlFor={name} className="mb-2 block text-xs font-bold uppercase tracking-[0.08em] text-[var(--heading)]">{label}</label>
      <div className="relative">
        <input
          required
          id={name}
          type={isPassword && showPassword ? 'text' : type}
          name={name}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          className={`brand-input h-12 px-4 text-sm ${isPassword ? 'pr-12' : ''}`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((current) => !current)}
            aria-label={showPassword ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
            aria-pressed={showPassword}
            className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-[5px] text-[var(--muted)] transition hover:bg-[var(--interactive-hover-bg)] hover:text-[var(--interactive-hover-text)]"
          >
            {showPassword ? (
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m3 3 18 18" />
                <path d="M10.6 10.7a2 2 0 0 0 2.7 2.7" />
                <path d="M9.9 4.2A10.8 10.8 0 0 1 12 4c5.5 0 9 5 9 8a11.8 11.8 0 0 1-2.1 3.5M6.6 6.6C4.3 8 3 10.3 3 12c0 3 3.5 8 9 8a10.5 10.5 0 0 0 4.1-.8" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 12s3.5-8 9-8 9 8 9 8-3.5 8-9 8-9-8-9-8Z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            )}
          </button>
        )}
      </div>
    </div>
  );
}

const submitClass = 'auth-submit flex w-full items-center justify-center rounded-lg px-5 py-3.5 font-bold transition duration-200 disabled:cursor-not-allowed';
const linkClass = 'auth-link font-bold transition';

async function completeSignIn(token) {
  sessionStorage.setItem('midnimo-session', token);
  const account = await settingsApi('/auth/me');
  const returnTo = new URLSearchParams(window.location.search).get('returnTo');
  window.location.assign(returnTo && /^(?:\/courses\/[^/?#]+|\/checkout)$/.test(returnTo) ? returnTo : firstAllowedPage(account) || '/admin/dashboard');
}

export function SignUpPage({ dark, onToggleTheme }) {
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const passwordRules = [
    { label: 'At least 8 characters', met: password.length >= 8 },
    { label: 'At least one uppercase letter', met: /[A-Z]/.test(password) },
    { label: 'At least one number', met: /\d/.test(password) },
    { label: 'At least one symbol (for example: @ # $ % !)', met: /[^A-Za-z0-9\s]/.test(password) },
  ];

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = data.get('email');
    const confirmEmail = data.get('confirmEmail');
    const submittedPassword = data.get('password');
    const confirmPassword = data.get('confirmPassword');

    if (email !== confirmEmail) {
      setError('Email addresses do not match.');
      setMessage('');
      return;
    }
    if (!passwordRules.every((rule) => rule.met)) {
      setError('Password must meet all four security requirements.');
      setMessage('');
      return;
    }
    if (submittedPassword !== confirmPassword) {
      setError('Passwords do not match.');
      setMessage('');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const result = await api.signup({
        firstName: data.get('firstName'),
        lastName: data.get('lastName'),
        email,
        password: submittedPassword,
      });
      setMessage(result.message);
    } catch (requestError) {
      setMessage('');
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout dark={dark} onToggleTheme={onToggleTheme} eyebrow="Create account" title="Sign up" description="Enter your details to create a student account.">
      <form className="mt-7 space-y-5" onSubmit={handleSubmit}>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="First name" name="firstName" autoComplete="given-name" placeholder="Amina" />
          <Field label="Last name" name="lastName" autoComplete="family-name" placeholder="Hassan" />
        </div>
        <Field label="Email address" type="email" name="email" autoComplete="email" placeholder="student@example.com" />
        <Field label="Confirm email" type="email" name="confirmEmail" autoComplete="email" placeholder="Repeat your email" />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            label="Password"
            type="password"
            name="password"
            autoComplete="new-password"
            placeholder="Create a strong password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <Field label="Confirm password" type="password" name="confirmPassword" autoComplete="new-password" placeholder="Repeat your password" />
        </div>
        <div className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] p-4" aria-live="polite">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.08em] text-[var(--heading)]">Password requirements</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {passwordRules.map((rule) => (
              <li key={rule.label} className={`flex items-start gap-2 text-sm ${rule.met ? 'text-[var(--accent-text)]' : 'text-[var(--muted)]'}`}>
                <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border ${rule.met ? 'border-[var(--accent-text)] bg-[var(--accent-text)] text-white' : 'border-[var(--border)]'}`}>
                  {rule.met && (
                    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="m5 10 3 3 7-7" />
                    </svg>
                  )}
                </span>
                <span>{rule.label}</span>
              </li>
            ))}
          </ul>
        </div>
        {error && <p className="rounded-[5px] bg-[var(--danger-surface)] px-4 py-3 text-sm text-[var(--danger)]">{error}</p>}
        {message && <p className="rounded-[5px] border border-[var(--accent-text)]/30 bg-[var(--accent-text)]/10 px-4 py-3 text-sm text-[var(--accent-text)]">{message}</p>}
        <button type="submit" disabled={submitting} className={`${submitClass} disabled:cursor-not-allowed disabled:opacity-60`}>
          {submitting ? 'Creating account...' : 'Create account'}
        </button>
      </form>
      <GoogleSignIn dark={dark} onSignIn={completeSignIn} />
      <p className="mt-6 text-center text-sm text-[var(--muted)]">Already have an account? <Link to="/login" className={linkClass}>Log in</Link></p>
    </AuthLayout>
  );
}

export function VerifyEmailPage({ dark, onToggleTheme }) {
  const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('token'));
  const request = useRef(null);
  const [error, setError] = useState(token ? '' : 'This verification link is missing its token.');

  useEffect(() => {
    if (!token) return;
    window.history.replaceState(window.history.state, '', window.location.pathname);
    request.current ??= api.verifySignup(token);
    let active = true;
    request.current.then(({ token: sessionToken }) => {
      if (!active) return;
      sessionStorage.setItem('midnimo-session', sessionToken);
      window.location.replace('/student/dashboard');
    }).catch(error => {
      if (active) setError(error.message);
    });
    return () => { active = false; };
  }, [token]);

  return (
    <AuthLayout dark={dark} onToggleTheme={onToggleTheme} title="Verify your email">
      {error ? (
        <>
          <p role="alert">{error}</p>
          <p className="mt-4"><Link className={linkClass} to="/signup">Register again</Link> or <Link className={linkClass} to="/login">log in</Link>.</p>
        </>
      ) : <p role="status">Verifying your email and opening your dashboard…</p>}
    </AuthLayout>
  );
}

export function LoginPage({ dark, onToggleTheme }) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    const form = new FormData(event.currentTarget);
    setMessage('Logging in…');
    try {
      const result = await writeSettings('/auth/login', { email: form.get('email'), password: form.get('password') });
      await completeSignIn(result.token);
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }

  return (
    <main className="auth-page login-page">
      <div className="auth-card login-card">
        <aside className="login-illustration-panel">
          <div>
            <h2>Make time<br />to learn.</h2>
            <p>Pick up where you left off and see what’s next in your courses.</p>
          </div>
          <img src={loginIllustration} alt="" className="login-illustration" />
        </aside>
        <section className="login-form-panel" aria-labelledby="login-title">
          <div className="login-panel-controls">
            <Link to="/home" className="auth-link text-sm font-medium">← Back to website</Link>
            <button type="button" onClick={onToggleTheme} aria-label={dark ? 'Use light mode' : 'Use dark mode'} className="login-theme">
              <ThemeIcon dark={dark} />
            </button>
          </div>
          <div className="login-form-heading">
            <span className="inline-flex items-center gap-2 font-semibold text-[var(--heading)]">
              <img src={logo} alt="" className="size-8 rounded-md" /> Halsan Academy
            </span>
            <h1 id="login-title" className="mt-2 text-[var(--heading)]">Welcome back</h1>
            <p className="mt-2 text-sm text-[var(--muted)]">Log in to your Halsan Academy account.</p>
          </div>
          <form className="login-form mt-4 space-y-3" onSubmit={handleSubmit}>
            <Field label="Email address" type="email" name="email" autoComplete="username" placeholder="you@example.com" />
            <Field label="Password" type="password" name="password" autoComplete="current-password" placeholder="Enter your password" />
            <div className="flex justify-end">
              <Link to="/admin/forgot-password" className={`text-sm ${linkClass}`}>Forgot password?</Link>
            </div>
            {message && <p role={busy ? 'status' : 'alert'} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm">{message}</p>}
            <button type="submit" disabled={busy} className={submitClass + ' disabled:opacity-50'}>{busy ? 'Logging in…' : 'Log in'}</button>
          </form>
          <GoogleSignIn dark={dark} onSignIn={completeSignIn} />
          <p className="mt-4 text-center text-sm text-[var(--muted)]">Don&apos;t have an account? <Link to="/signup" className={linkClass}>Create account</Link></p>
        </section>
      </div>
    </main>
  );
}

export function ForgotPasswordPage({ dark, onToggleTheme }) {
  const [sent, setSent] = useState(false);

  function handleSubmit(event) {
    event.preventDefault();
    setSent(true);
  }

  return (
    <AuthLayout dark={dark} onToggleTheme={onToggleTheme} eyebrow="Account recovery" title="Forgot password?" description="Enter your email address and we will send you a password reset link.">
      <form className="mt-7 space-y-5" onSubmit={handleSubmit}>
        <Field label="Email address" type="email" name="email" autoComplete="email" placeholder="admin@halsan.so" />
        {sent && <p className="rounded-[5px] border border-[var(--accent-text)]/30 bg-[var(--accent-text)]/10 px-4 py-3 text-sm text-[var(--accent-text)]">The reset request is ready to be connected to the backend email service.</p>}
        <button type="submit" className={submitClass}>Send reset link</button>
      </form>
      <p className="mt-6 text-center text-sm"><Link to="/login" className={linkClass}>Back to login</Link></p>
    </AuthLayout>
  );
}

export function SetPasswordPage({ dark, onToggleTheme }) {
  const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('token') || '');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    if (window.location.hash) window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
  }, []);
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    if (data.get('password') !== data.get('confirmPassword')) { setError('Passwords do not match.'); return; }
    setBusy(true); setError('');
    try { const result = await api.setPassword(token, data.get('password')); setMessage(result.message); }
    catch (error) { setError(error.message); }
    finally { setBusy(false); }
  }
  return <AuthLayout dark={dark} onToggleTheme={onToggleTheme} title="Set your password" description="Choose a password to finish setting up your account.">
    {!token ? <p role="alert" className="mt-6 text-[var(--danger)]">Open the private password setup link from your invitation email.</p> : message ? <p role="status" className="mt-6 text-[var(--accent-text)]">{message}</p> : <form onSubmit={submit} className="mt-7 space-y-5">
      <Field label="New password" name="password" type="password" autoComplete="new-password" placeholder="Choose your password" />
      <Field label="Confirm password" name="confirmPassword" type="password" autoComplete="new-password" placeholder="Repeat your password" />
      <p className="text-sm text-[var(--muted)]">Use at least 8 characters, including an uppercase letter, a number and a symbol.</p>
      {error && <p role="alert" className="text-sm text-[var(--danger)]">{error}</p>}
      <button type="submit" disabled={busy} className={submitClass + ' disabled:opacity-50'}>{busy ? 'Saving…' : 'Set Password'}</button>
    </form>}
    <p className="mt-6 text-sm"><Link to="/login" className={linkClass}>Back to login</Link></p>
  </AuthLayout>;
}
