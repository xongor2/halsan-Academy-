import { Link, NavLink } from 'react-router';
import PublicPopup from './PublicPopup.jsx';
import SocialLinks from './SocialLinks.jsx';
import footerLogo from '../Images/logo/Footer Logo.png';

const quickLinks = [
  ['Home', '/home'],
  ['Courses', '/courses'],
  ['Blog', '/news'],
  ['Contact', '/contact'],
];

const services = [
  'Business Consulting',
  'Capacity Building',
  'Auditing & Finance',
  'Web Development',
  'Digital Marketing',
];

const linkClass = 'rounded-sm transition-colors hover:text-[var(--accent-primary)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-primary)]';
const titleClass = 'text-xl! font-bold text-white';

function FooterIcon({ children }) {
  return (
    <svg viewBox="0 0 24 24" className="mt-1 size-5 shrink-0 text-[var(--accent-primary)]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

export default function PublicFooter() {
  return (
    <>
      <PublicPopup />
      <footer id="contact" className="scroll-mt-24 bg-[#1b222c] text-[#a0aec0]">
        <div className="mx-auto max-w-[1640px] px-5 pt-12 sm:px-8 lg:px-12 lg:pt-14">
          <div className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-[1.35fr_.7fr_1.05fr_1fr]">
            <div>
              <Link to="/home" aria-label="Halsan Academy home" className={linkClass + ' inline-block'}>
                <img src={footerLogo} alt="" width={164} height={45} loading="lazy" className="block h-auto w-[164px]" />
              </Link>
              <p className="text-xs font-semibold tracking-wider">E-learning Platform</p>
              <p className="mt-7 max-w-[34ch] leading-relaxed">
                Your partner in business growth. We combine extensive financial expertise with digital innovation to help you succeed.
              </p>
              <SocialLinks className="mt-5" />
            </div>

            <nav aria-labelledby="footer-links-title">
              <h2 id="footer-links-title" className={titleClass}>Quick Links</h2>
              <ul className="mt-6 space-y-3 leading-relaxed">
                {quickLinks.map(([label, path]) => (
                  <li key={path}>
                    <NavLink to={path} className={({ isActive }) => linkClass + (isActive ? ' text-[var(--accent-primary)]' : '')}>
                      {label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>

            <section aria-labelledby="footer-services-title">
              <h2 id="footer-services-title" className={titleClass}>Our Services</h2>
              <ul className="mt-6 space-y-3 leading-relaxed">
                {services.map(service => <li key={service}>{service}</li>)}
              </ul>
            </section>

            <section aria-labelledby="footer-contact-title">
              <h2 id="footer-contact-title" className={titleClass}>Contact Info</h2>
              <address className="mt-6 space-y-4 not-italic leading-relaxed">
                <div className="flex items-start gap-3">
                  <FooterIcon><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></FooterIcon>
                  <span>Via XX Settembre, 1</span>
                </div>
                <div className="flex items-start gap-3">
                  <FooterIcon><path d="M5 3h4l2 5-3 2a15 15 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2C10 20 4 14 3 5a2 2 0 0 1 2-2Z" /></FooterIcon>
                  <div className="flex flex-col items-start">
                    <a href="tel:+252615037177" className={linkClass}>+252 61 5037177</a>
                    <a href="tel:+393662591124" className={linkClass}>+39 366 259 1124</a>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <FooterIcon><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m3 6 9 7 9-7" /></FooterIcon>
                  <a href="mailto:info@halsan.so" className={linkClass}>info@halsan.so</a>
                </div>
              </address>
            </section>
          </div>

          <p className="mt-12 border-t border-[#2d3748] py-7 text-sm">
            © {new Date().getFullYear()} HALSAN Business &amp; Tech Solutions. All rights reserved.
          </p>
        </div>
      </footer>
    </>
  );
}
