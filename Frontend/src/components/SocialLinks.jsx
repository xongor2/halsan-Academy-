import { emptySocial, useSiteResource } from '../services/siteContent.js';

const socialIcons = {
  Facebook: <path d="M14 22v-9h3l.5-4H14V7c0-1 .3-2 2-2h2V1.4A24 24 0 0 0 15 1c-3 0-5 1.9-5 5.4V9H7v4h3v9h4Z" fill="currentColor" stroke="none" />,
  X: <><path d="M4 3h4l12 18h-4L4 3Z" /><path d="m20 3-7 8M4 21l7-8" /></>,
  YouTube: <><rect x="2" y="5" width="20" height="14" rx="4" /><path d="m10 9 5 3-5 3V9Z" fill="currentColor" stroke="none" /></>,
  LinkedIn: <><rect x='3' y='8' width='4' height='13' /><path d='M12 21V8h4v2c5-4 6 1 6 4v7M5 3v1' /></>,
  TikTok: <path d='M14 3v13a4 4 0 1 1-4-4M14 3c1 4 3 5 7 5' />,
  Instagram: <><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></>,
};

export default function SocialLinks({className=''}) {
  const social=useSiteResource('/public/social',emptySocial);
  const links=Object.entries(socialIcons).filter(([name])=>/^https?:\/\//i.test(social[name]||''));
  if(!links.length)return null;
  return <ul className={'flex flex-wrap items-center gap-1 '+className} aria-label="Social media">{links.map(([name,icon])=><li key={name}><a href={social[name]} target="_blank" rel="noopener noreferrer" aria-label={name} title={name} className="grid h-7 w-7 place-items-center rounded-[5px] text-[var(--accent-text)] transition hover:bg-[var(--interactive-hover-bg)] hover:text-[var(--interactive-hover-text)] focus-visible:outline-2 focus-visible:outline-offset-2"><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icon}</svg></a></li>)}</ul>;
}
