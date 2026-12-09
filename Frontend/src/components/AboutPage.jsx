import PublicHeader from './PublicHeader.jsx';
import PublicFooter from './PublicFooter.jsx';
import graduationPhoto from '../Images/sawiro/WhatsApp-Image-2023-01-31-at-15.34.31.jpg';

const values = [
  ['Accountability and Integrity', <><path d="m12 3 8 4v5c0 5-8 9-8 9s-8-4-8-9V7l8-4Z" /><path d="m8 12 3 3 5-6" /></>],
  ['Responsiveness', <><path d="M20 11a8 8 0 1 0-4 7l5 3-1-10Z" /><path d="M8 11h8M8 7h5" /></>],
  ['Equity', <><path d="M12 3v18M6 21h12M4 7h16M5 7l-3 7h6L5 7ZM19 7l-3 7h6l-3-7Z" /></>],
  ['Teamwork', <><circle cx="12" cy="7" r="3" /><path d="M6 21v-3a6 6 0 0 1 12 0v3M3 8a3 3 0 0 0 0 6M21 8a3 3 0 0 1 0 6" /></>],
  ['Professionalism', <><rect x="3" y="7" width="18" height="14" rx="2" /><path d="M8 7V3h8v4M3 12a24 24 0 0 0 18 0M12 11v4" /></>],
  ['Creativity and Innovation', <><path d="M9 18h6M9 21h6M8 14a7 7 0 1 1 8 0l-1 4H9l-1-4ZM12 1v2M2 7l2 1M22 7l-2 1" /></>],
];

const containerClass = 'mx-auto max-w-[1280px] px-5 py-16 sm:px-8 lg:px-12 lg:py-20';

export default function AboutPage({ dark, onToggleTheme }) {
  return (
    <div className="min-h-screen bg-[image:var(--page-gradient)] text-[var(--body)]">
      <PublicHeader dark={dark} onToggleTheme={onToggleTheme} />
      <main>
        <section className="bg-[var(--surface)]">
          <div className={containerClass + ' text-center'}>
            <p className="mb-5 text-xs font-extrabold uppercase tracking-[0.2em] text-[var(--accent-text)]">About halsan Academy</p>
            <h1 className="mx-auto max-w-4xl hero-heading font-heading tracking-tight text-[var(--heading)]">Learn online with halsan Academy</h1>
            <p className="mx-auto mt-6 max-w-3xl text-lg leading-8 text-[var(--muted)]">Explore online courses and build practical skills at your own pace.</p>
          </div>
        </section>

        <section aria-labelledby="introduction-heading" className={containerClass + ' grid items-center gap-10 lg:grid-cols-2 lg:gap-16'}>
          <figure className="relative">
            <img src={graduationPhoto} alt="halsan Academy graduates in black graduation gowns" width={1600} height={1553} className="aspect-[4/3] w-full rounded-2xl object-cover object-[center_35%]" />
            <figcaption className="about-since-float absolute bottom-4 left-4 rounded-lg bg-[var(--inverse-surface)] px-5 py-3 text-white">
              <span className="block font-heading text-2xl font-bold text-[var(--accent-primary)]">E-learning</span>
              <span className="text-sm">Courses you can study online</span>
            </figcaption>
          </figure>
          <div>
            <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.2em] text-[var(--accent-text)]">Our platform</p>
            <h2 id="introduction-heading" className="font-heading text-3xl font-bold text-[var(--heading)] sm:text-4xl">Introduction</h2>
            <p className="mt-5 leading-8 text-[var(--muted)]">halsan Academy is an e-learning platform where you can browse courses, enroll online, and access your lessons from your account.</p>
            <p className="mt-4 leading-8 text-[var(--muted)]">Your dashboard keeps your courses and learning progress together so you can pick up where you left off.</p>
          </div>
        </section>

        <section aria-labelledby="mission-heading" className="bg-[var(--inverse-surface)] text-white">
          <div className={containerClass + ' grid gap-8 lg:grid-cols-[1fr_2fr] lg:gap-16'}>
            <div>
              <svg viewBox="0 0 24 24" className="mb-5 size-12 text-[var(--accent-primary)]" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></svg>
              <h2 id="mission-heading" className="font-heading text-3xl font-bold sm:text-4xl">Our Mission</h2>
            </div>
            <p className="text-lg leading-9 text-white/90 sm:text-xl">Our mission is to make online learning accessible through clear lessons, practical courses, and a flexible pace.</p>
          </div>
        </section>

        <section aria-labelledby="values-heading" className={containerClass}>
          <div className="mb-9">
            <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.2em] text-[var(--accent-text)]">What guides us</p>
            <h2 id="values-heading" className="font-heading text-3xl font-bold text-[var(--heading)] sm:text-4xl">Our Core Values</h2>
          </div>
          <div className="values-glass-grid grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {values.map(([name, icon]) => (
              <article key={name} className="value-glass-card flex items-center gap-4 rounded-lg p-6">
                <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-[var(--surface-raised)] text-[var(--accent-text)]">
                  <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icon}</svg>
                </span>
                <h3 className="font-heading text-lg font-bold text-[var(--heading)]">{name}</h3>
              </article>
            ))}
          </div>
          <a href="/courses" className="mt-9 inline-flex rounded-lg bg-[var(--heading)] px-6 py-3 font-bold text-[var(--background)] transition-opacity hover:opacity-85">Explore online courses <span aria-hidden="true" className="ml-3">→</span></a>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
