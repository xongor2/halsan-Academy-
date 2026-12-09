import PersonalInfo from './PersonalInfo.jsx';
import { useEffect, useRef, useState } from 'react';
import { api } from '../services/api.js';



function EyeIcon({ hidden }) {
  return hidden ? (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 12s3.5-8 9-8 9 8 9 8-3.5 8-9 8-9-8-9-8Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m3 3 18 18" />
      <path d="M10.6 10.7a2 2 0 0 0 2.7 2.7" />
      <path d="M9.9 4.2A10.8 10.8 0 0 1 12 4c5.5 0 9 5 9 8a11.8 11.8 0 0 1-2.1 3.5M6.6 6.6C4.3 8 3 10.3 3 12c0 3 3.5 8 9 8a10.5 10.5 0 0 0 4.1-.8" />
    </svg>
  );
}

function PasswordField({ label, name, value, onChange, autoComplete }) {
  const [visible, setVisible] = useState(false);

  return (
    <label className="block" htmlFor={name}>
      <span className="mb-2 block text-xs font-bold uppercase tracking-[0.08em] text-[var(--heading)]">{label}</span>
      <span className="relative block">
        <input
          id={name}
          name={name}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          className="brand-input h-12 px-4 pr-12 text-sm"
          required
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-[5px] text-[var(--muted)] transition hover:bg-[var(--interactive-hover-bg)] hover:text-[var(--interactive-hover-text)]"
        >
          <EyeIcon hidden={!visible} />
        </button>
      </span>
    </label>
  );
}

export default function ProfilePage({ user, connected }) {
  const fileInputRef = useRef(null);
  const [avatar, setAvatar] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    setAvatar('');
    api.getProfileImage(controller.signal).then(({avatar}) => { if (!controller.signal.aborted) setAvatar(avatar); }).catch(() => {});
    return () => controller.abort();
  }, [user?.id]);
  async function saveAvatar(value) {
    try {
      const {avatar} = await api.saveProfileImage(value);
      setAvatar(avatar); setAvatarError('');
      window.dispatchEvent(new CustomEvent('midnimo-profile-image', {detail:{id:user.id,avatar}}));
    } catch (error) { setAvatarError(error.message); }
  }
  const [avatarError, setAvatarError] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordSubmitting, setPasswordSubmitting] = useState(false);

  const displayName = user?.name || 'Administrator';
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'AD';

  const passwordRules = [
    { label: 'At least 8 characters', met: newPassword.length >= 8 },
    { label: 'At least one uppercase letter', met: /[A-Z]/.test(newPassword) },
    { label: 'At least one number', met: /\d/.test(newPassword) },
    { label: 'At least one symbol (@ # $ % !)', met: /[^A-Za-z0-9\s]/.test(newPassword) },
  ];

  function handleAvatarChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setAvatarError('Use a JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setAvatarError('The image must be 2 MB or smaller.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      saveAvatar(result);
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  }

  function removeAvatar() {
    saveAvatar('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault();
    setPasswordError('');
    setPasswordMessage('');

    if (!passwordRules.every((rule) => rule.met)) {
      setPasswordError('The new password must meet all four security requirements.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirm password do not match.');
      return;
    }
    if (currentPassword === newPassword) {
      setPasswordError('Choose a new password that is different from the current password.');
      return;
    }

    if (!connected) {
      setPasswordError('The authentication API is offline. Connect the backend to save the new password.');
      return;
    }

    const userId = Number(user?.id);
    if (!Number.isInteger(userId)) {
      setPasswordError('The signed-in administrator account could not be identified.');
      return;
    }

    setPasswordSubmitting(true);
    try {
      const result = await api.changeAdminPassword(userId, { currentPassword, newPassword });
      setPasswordMessage(result.message);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      setPasswordError(error.message);
    } finally {
      setPasswordSubmitting(false);
    }
  }

  return (
    <section>
      <h1 className="text-3xl font-bold leading-tight text-[var(--heading)] sm:text-4xl">Profile</h1>
      <p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">Manage your avatar, account details, and password.</p>

      <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <section className="brand-card p-6 sm:p-8">
          <h2 className="text-xl font-bold text-[var(--heading)]">Profile picture</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">JPG, PNG, or WebP. Maximum size 2 MB.</p>

          <div className="mt-7 flex flex-col items-center text-center sm:flex-row sm:text-left">
            <div className="grid h-28 w-28 shrink-0 place-items-center overflow-hidden rounded-full border-4 border-[var(--border)] bg-[var(--sidebar-active)] text-3xl font-bold text-white shadow-[var(--shadow)]">
              {avatar ? <img src={avatar} alt={`${displayName} avatar`} className="h-full w-full object-cover" /> : initials}
            </div>
            <div className="mt-5 sm:ml-6 sm:mt-0">
              <p className="text-lg font-bold text-[var(--heading)]">{displayName}</p>
              <p className="mt-1 text-sm text-[var(--muted)]">{user?.role || 'Administrator'}</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-[5px] bg-[var(--sidebar-active)] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[var(--solid-hover-bg)]"
                >
                  Change avatar
                </button>
                {avatar && (
                  <button
                    type="button"
                    onClick={removeAvatar}
                    className="rounded-[5px] border border-[var(--border)] px-4 py-2.5 text-sm font-bold text-[var(--muted)] transition hover:bg-[var(--interactive-hover-bg)] hover:text-[var(--interactive-hover-text)]"
                  >
                    Remove
                  </button>
                )}
              </div>
              <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleAvatarChange} className="sr-only" />
            </div>
          </div>
          {avatarError && <p className="mt-4 rounded-[5px] bg-[var(--danger-surface)] px-4 py-3 text-sm text-[var(--danger)]">{avatarError}</p>}

          <div className="mt-8 border-t border-[var(--border)] pt-6">
            <h2 className="text-xl font-bold text-[var(--heading)]">Personal info</h2>
            {user?.role?.toLowerCase() === 'student' ? <PersonalInfo email={user?.email} accountId={user?.id} /> : <dl className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className={'rounded-[8px] border border-[var(--border)] bg-[var(--surface)] p-4' + (user?.role?.toLowerCase() === 'student' ? ' sm:col-span-2' : '')}>
                <dt className="text-xs font-bold uppercase tracking-[0.08em] text-[var(--muted)]">Full name</dt>
                <dd className="mt-2 font-bold text-[var(--heading)]">{displayName}</dd>
              </div>
              {user?.role?.toLowerCase() !== 'student' && <div className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] p-4">
                <dt className="text-xs font-bold uppercase tracking-[0.08em] text-[var(--muted)]">Role</dt>
                <dd className="mt-2 font-bold text-[var(--heading)]">{user?.role || 'Administrator'}</dd>
              </div>}
              <div className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:col-span-2">
                <dt className="text-xs font-bold uppercase tracking-[0.08em] text-[var(--muted)]">Email address</dt>
                <dd className="mt-2 break-all font-bold text-[var(--heading)]">{user?.email || 'admin@halsan.so'}</dd>
              </div>
            </dl>}
          </div>
        </section>

        <section className="brand-card p-6 sm:p-8">
          <h2 className="text-xl font-bold text-[var(--heading)]">Change password</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">Use a strong password that you do not use anywhere else.</p>

          <form className="mt-7 space-y-5" onSubmit={handlePasswordSubmit}>
            <PasswordField
              label="Current password"
              name="currentPassword"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              autoComplete="current-password"
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <PasswordField
                label="New password"
                name="newPassword"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                autoComplete="new-password"
              />
              <PasswordField
                label="Confirm new password"
                name="confirmPassword"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                autoComplete="new-password"
              />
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

            {passwordError && <p className="rounded-[5px] bg-[var(--danger-surface)] px-4 py-3 text-sm text-[var(--danger)]">{passwordError}</p>}
            {passwordMessage && <p className="rounded-[5px] border border-[var(--accent-text)]/30 bg-[var(--accent-text)]/10 px-4 py-3 text-sm text-[var(--accent-text)]">{passwordMessage}</p>}

            <button
              type="submit"
              disabled={passwordSubmitting}
              className="flex w-full items-center justify-center rounded-[5px] bg-[var(--sidebar-active)] px-5 py-3.5 font-bold text-white transition hover:bg-[var(--solid-hover-bg)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {passwordSubmitting ? 'Updating password...' : 'Update password'}
            </button>
          </form>
        </section>
      </div>
    </section>
  );
}
