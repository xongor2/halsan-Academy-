import { useEffect, useState } from 'react';
import { api } from '../services/api.js';
import NotificationBell from './NotificationBell.jsx';
import { Link } from 'react-router';
import logo from '../Images/logo/logo.png';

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

export default function Header({ account, connected, dark, onToggleTheme, onToggleSidebar }) {
  const [profile, setProfile] = useState(null);
  useEffect(() => {
    if (!account?.id) return;
    const controller = new AbortController();
    api.getProfileImage(controller.signal).then(({avatar}) => { if (!controller.signal.aborted) setProfile({id:account.id,avatar}); }).catch(() => {});
    const changed = event => { if (event.detail.id === account.id) setProfile(event.detail); };
    window.addEventListener('midnimo-profile-image',changed);
    return () => { controller.abort(); window.removeEventListener('midnimo-profile-image',changed); };
  },[account?.id]);
  const name = account?.name || '';
  const initials = name.split(/\s+/).filter(Boolean).slice(0,2).map(part => part[0].toUpperCase()).join('');
  const avatar = profile?.id === account?.id ? profile.avatar : '';

  return (
    <header className="sticky top-0 z-50 h-[76px] border-b border-[var(--border)] bg-[var(--surface-raised)]">
      <div className="flex h-full items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="fixed left-3 top-[84px] z-[60] grid h-10 w-10 place-items-center rounded-[5px] border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--heading)] shadow-sm transition hover:border-[var(--interactive-hover-border)] hover:bg-[var(--interactive-hover-bg)] hover:text-[var(--interactive-hover-text)] lg:hidden"
            aria-label="Open navigation"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <Link to="/home" className="flex min-w-0 items-center gap-3" aria-label="Go to Home">
            <img
              src={logo}
              alt="halsan Academy logo"
              className="h-12 w-12 shrink-0 rounded-[4px] object-contain"
            />
            <div className="relative h-[38px] w-[174px] shrink-0" aria-label="halsan Academy">
              <p className="brand-name-typing absolute left-0 top-0 whitespace-nowrap font-heading text-[15px] font-bold leading-none text-[var(--heading)] sm:text-base">
                halsan
              </p>
              <p className="brand-science-enter absolute left-0 top-[19px] whitespace-nowrap text-[17px] font-normal leading-none text-[var(--accent-text)] sm:text-lg">
                Academy
              </p>
            </div>
          </Link>
        </div>

        <label className="relative hidden max-w-md flex-1 md:block">
          <span className="sr-only">Search dashboard</span>
          <svg viewBox="0 0 24 24" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" />
          </svg>
          <input
            type="search"
            placeholder="Search students, programs..."
            className="brand-input h-10 pl-10 pr-4 text-sm"
          />
        </label>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <span
            className={`hidden items-center gap-2 rounded-full border px-3 py-2 text-xs font-bold xl:flex ${
              connected
                ? 'border-[var(--accent-primary)]/40 text-[var(--accent-text)]'
                : 'border-[var(--accent-primary)]/50 text-[var(--muted)]'
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${connected ? 'bg-[var(--accent-primary)]' : 'bg-[var(--accent-primary)]'}`} />
            {connected ? 'System online' : 'API offline'}
          </span>
          <button
            type="button"
            onClick={onToggleTheme}
            className="grid h-10 w-10 place-items-center rounded-[5px] border border-[var(--border)] text-[var(--heading)] transition hover:border-[var(--interactive-hover-border)] hover:bg-[var(--interactive-hover-bg)] hover:text-[var(--interactive-hover-text)]"
            aria-label={dark ? 'Use light mode' : 'Use dark mode'}
          >
            <ThemeIcon dark={dark} />
          </button>
          <NotificationBell />
          <div className="flex flex-row-reverse items-center gap-3 border-l border-[var(--border)] pl-2 sm:pl-3">
            <span className="grid h-10 w-10 shrink-0 overflow-hidden place-items-center rounded-full bg-[var(--inverse-surface)] font-heading text-xs font-bold text-white ring-2 ring-[var(--accent-primary)] ring-offset-2 ring-offset-[var(--surface-raised)]">
              {avatar ? <img src={avatar} alt={name} className="h-full w-full object-cover" /> : initials}
            </span>
            <div className="hidden max-w-36 text-right sm:block">
              <p className="truncate font-heading text-xs font-bold text-[var(--heading)]" title={name}>{name}</p>
              <p className="mt-0.5 text-[11px] text-[var(--muted)]">{account?.role}</p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

