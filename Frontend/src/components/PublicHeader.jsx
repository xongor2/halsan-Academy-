import CartLink from './CartLink.jsx';
import { useState } from 'react';
import { Link } from 'react-router';
import logo from '../Images/logo/logo.png';

const navigationItems = [
  ['Home', '/home'],
  ['Courses', '/courses'],
  ['Blog', '/news'],
  ['Contact', '/contact'],
];

function NavigationIcon({ item }) {
  const paths = {
    Home: <><path d="m3 11 9-8 9 8" /><path d="M5 10v10h14V10M9 20v-6h6v6" /></>,
    Courses: <><path d="m2 9 10-5 10 5-10 5L2 9Z" /><path d="M6 11.5V16c3 2.7 9 2.7 12 0v-4.5M22 9v6" /></>,
    Blog: <><path d="M4 5h16v14H4z" /><path d="M8 9h8M8 13h8M8 17h5" /></>,
    Contact: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></>,
  };

  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[item]}
    </svg>
  );
}

function ThemeIcon({ dark }) {
  return dark ? (
    <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20.2 15.3A8.5 8.5 0 1 1 8.7 3.8a7 7 0 0 0 11.5 11.5Z" />
    </svg>
  );
}

export default function PublicHeader({ dark, onToggleTheme }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const isLoggedIn = Boolean(sessionStorage.getItem('midnimo-session'));
  const portalTarget = isLoggedIn ? '/admin/dashboard' : '/login';
  const portalLabel = isLoggedIn ? 'Dashboard' : 'Student Portal';

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface-raised)] text-[var(--body)]">
      <div className="mx-auto flex min-h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-8 lg:px-10">
        <div className="flex min-w-0 items-center gap-5 xl:gap-8">
        <Link to="/home" className="flex min-w-0 items-center gap-2" aria-label="halsan Academy Home">
          <img src={logo} alt="halsan Academy logo" className="h-10 w-10 shrink-0 rounded-[4px] object-contain" />
          <div className="relative h-[37px] w-20 shrink-0 sm:w-[160px]" aria-label="Halsan Academy">
            <p className="brand-name-typing absolute left-0 top-0 whitespace-nowrap font-heading text-[18px] font-bold leading-none text-[var(--accent-primary)]">Halsan</p>
            <p className="brand-science-enter absolute left-0 top-[22px] whitespace-nowrap text-[15px] font-normal leading-none text-[var(--heading)]">Academy</p>
          </div>
        </Link>

        <nav className="hidden items-center gap-4 xl:gap-5 lg:flex" aria-label="Public navigation">
          {navigationItems.map(([item, path]) => (
            <Link key={item} to={path} className="public-nav-link flex items-center gap-1.5 text-xs font-semibold text-[var(--heading)] transition hover:text-[var(--interactive-hover-bg)]"><NavigationIcon item={item} />{item}</Link>
          ))}
        </nav>

        </div>
        <div className="ml-auto flex shrink-0 items-center gap-3">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={dark ? 'Use light mode' : 'Use dark mode'}
          className="grid size-8 shrink-0 place-items-center rounded-[5px] text-[var(--heading)] transition hover:bg-[var(--interactive-hover-bg)] hover:text-[var(--interactive-hover-text)]"
        >
          <ThemeIcon dark={dark} />
        </button>
        <CartLink />
        <Link
          to={portalTarget}
          className="hidden items-center gap-2 rounded-[5px] border border-[var(--border)] px-3 py-2 text-xs font-semibold text-[var(--heading)] transition hover:bg-[var(--interactive-hover-bg)] hover:text-[var(--interactive-hover-text)] sm:flex"
        >
          {isLoggedIn ? (
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" />
            </svg>
          )}
          {portalLabel}
        </Link>

        <button
          type="button"
          onClick={() => setMenuOpen((current) => !current)}
          aria-expanded={menuOpen}
          aria-controls="public-mobile-menu"
          aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-[5px] border border-[var(--border)] text-[var(--heading)] transition hover:bg-[var(--interactive-hover-bg)] hover:text-[var(--interactive-hover-text)] lg:hidden"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            {menuOpen ? <path d="m6 6 12 12M18 6 6 18" /> : <path d="M4 6h16M4 12h16M4 18h16" />}
          </svg>
        </button>
        </div>
      </div>

      {menuOpen && (
        <nav id="public-mobile-menu" className="border-t border-[var(--border)] px-4 py-4 lg:hidden" aria-label="Mobile public navigation">
          <div className="mx-auto grid max-w-[1440px] gap-1">
            {navigationItems.map(([item, path]) => (
              <Link key={item} to={path} onClick={() => setMenuOpen(false)} className="public-nav-link flex items-center gap-2 rounded-[5px] px-3 py-2.5 text-sm font-bold text-[var(--heading)] transition hover:bg-[var(--interactive-hover-bg)] hover:text-[var(--interactive-hover-text)]"><NavigationIcon item={item} />{item}</Link>
            ))}
            <Link to={portalTarget} onClick={() => setMenuOpen(false)} className="rounded-[5px] px-3 py-2.5 text-sm font-bold text-[var(--heading)] transition hover:bg-[var(--interactive-hover-bg)] hover:text-[var(--interactive-hover-text)]">{portalLabel}</Link>
          </div>
        </nav>
      )}
    </header>
  );
}
