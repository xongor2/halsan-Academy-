import PublicHeader from './PublicHeader.jsx';
import PublicFooter from './PublicFooter.jsx';

const contactEmail = 'info@halsan.so';
const offices = [
  { title: 'Main Office', icon: 'globe', address: 'Via XX Settembre, 1', phones: ['+39 366 259 1124'] },
  { title: 'Branch Office', icon: 'pin', address: 'Dhusamareeb Road, Abudwak, Somalia', phones: ['+252 61 229 9770', '+252 61 5037177'] },
];

const icons = {
  globe: <><circle cx="12" cy="12" r="9" /><ellipse cx="12" cy="12" rx="4" ry="9" /><path d="M3 12h18" /></>,
  pin: <><path d="M19 10c0 5-7 11-7 11s-7-6-7-11a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
  phone: <path d="M5 3h4l2 5-3 2a15 15 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2C10 20 4 14 3 5a2 2 0 0 1 2-2Z" />,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  chat: <path d="M4 5h16v12H9l-5 4V5Z" />,
};

const cardClass = 'rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-9 lg:p-10';
const iconTile = 'grid size-14 shrink-0 place-items-center rounded-2xl bg-[var(--accent-primary)]/10 text-[var(--accent-text)]';
const linkClass = 'break-words transition-colors hover:text-[var(--accent-text)] hover:underline';

function ContactIcon({ name, className = 'size-5 shrink-0' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {icons[name]}
    </svg>
  );
}

function OfficeCard({ office }) {
  return (
    <article className={cardClass}>
      <div className="flex items-center gap-5">
        <span className={iconTile}><ContactIcon name={office.icon} className="size-7" /></span>
        <h2 className="text-[22px]! text-[var(--heading)]">{office.title}</h2>
      </div>
      <address className="mt-6 space-y-4 border-t border-dashed border-[var(--border)] pt-7 not-italic">
        <div className="flex items-start gap-4">
          <ContactIcon name="pin" className="mt-1 size-4 shrink-0 text-[var(--accent-text)]" />
          <span>{office.address}</span>
        </div>
        <div className="flex items-start gap-4">
          <ContactIcon name="phone" className="mt-1 size-4 shrink-0 text-[var(--accent-text)]" />
          <div className="flex flex-col items-start">
            {office.phones.map(phone => <a key={phone} className={linkClass} href={'tel:' + phone.replaceAll(' ', '')}>{phone}</a>)}
          </div>
        </div>
        <div className="flex items-start gap-4">
          <ContactIcon name="mail" className="mt-1 size-4 shrink-0 text-[var(--accent-text)]" />
          <a className={linkClass} href={'mailto:' + contactEmail}>{contactEmail}</a>
        </div>
      </address>
    </article>
  );
}

export default function ContactPage({ dark, onToggleTheme }) {
  return (
    <div className="min-h-screen bg-[image:var(--page-gradient)] text-[var(--body)]">
      <PublicHeader dark={dark} onToggleTheme={onToggleTheme} />
      <main className="relative isolate overflow-hidden px-5 pb-24 sm:px-8 lg:pb-36">
        <div aria-hidden="true" className="pointer-events-none absolute -left-48 top-24 -z-10 size-[34rem] rounded-full bg-[var(--accent-primary)]/10 blur-[120px]" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-52 top-1/2 -z-10 size-[34rem] rounded-full bg-[var(--accent-primary)]/10 blur-[120px]" />
        <section className="mx-auto max-w-3xl pb-16 pt-16 text-center sm:pb-24 sm:pt-20">
          <p className="small-label mb-5 inline-block rounded-full bg-[var(--accent-primary)]/10 px-4 py-2 uppercase tracking-widest text-[var(--accent-text)]">Get in touch</p>
          <h1 className="hero-heading tracking-tight text-[var(--heading)]">Let&apos;s Start a <span className="text-[var(--accent-text)]">Conversation</span></h1>
          <p className="intro-text mx-auto mt-5 max-w-[42rem]">Whether you have a question about our services, pricing, or anything else, our team is ready to answer all your questions.</p>
        </section>

        <div className="mx-auto max-w-[1000px] space-y-14 sm:space-y-24 lg:space-y-28">
          <div className="grid gap-6 md:grid-cols-2 lg:gap-8">
            {offices.map(office => <OfficeCard key={office.title} office={office} />)}
          </div>

          <section aria-labelledby="support-hours-title" className={cardClass + ' flex flex-col gap-5 border-[var(--accent-primary)]/35 bg-linear-to-br from-[var(--accent-primary)]/10 to-[var(--surface)] md:flex-row md:items-start'}>
            <span className={iconTile}><ContactIcon name="clock" className="size-8" /></span>
            <div className="min-w-0 flex-1">
              <h2 id="support-hours-title" className="text-[24px]! text-[var(--heading)]">Business Hours &amp; Support</h2>
              <p className="mt-3 max-w-lg leading-relaxed">Our team is available during standard business hours. For urgent inquiries, please reach out via our branch office hotline.</p>
              <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-sm">
                <dt className="font-bold text-[var(--accent-text)]">Saturday – Thursday:</dt><dd className="text-[var(--heading)]">8:00 AM – 5:00 PM</dd>
                <dt className="font-bold text-[var(--accent-text)]">Friday:</dt><dd className="text-[var(--heading)]">Closed</dd>
              </dl>
            </div>
            <p className="inline-flex items-center gap-2 self-start rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold text-[var(--heading)] md:self-center">
              <ContactIcon name="chat" className="size-4 shrink-0" /> Usually replies within 24 hours
            </p>
          </section>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
