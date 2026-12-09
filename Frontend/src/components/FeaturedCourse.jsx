import { Link } from 'react-router';
import { apiAssetUrl } from '../services/api.js';

const money = value => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);

export default function FeaturedCourse({ course }) {
  if (!course) return null;
  return <section aria-labelledby="featured-course-title" className="mx-auto w-full p-[10%]">
    <article className="grid overflow-hidden rounded-[32px] border border-[var(--border)] bg-[var(--surface-raised)] shadow-lg lg:grid-cols-[1.15fr_1fr]">
      <div className="relative min-h-64 bg-[var(--surface)] lg:min-h-[520px]">
        {course.imageUrl ? <img src={apiAssetUrl(course.imageUrl)} alt={course.title} fetchPriority="high" className="h-full w-full object-contain lg:absolute lg:inset-0" /> : <div className="grid h-full min-h-64 place-items-center text-[var(--accent-text)]" aria-hidden="true"><svg viewBox="0 0 24 24" className="h-24 w-24" fill="none" stroke="currentColor" strokeWidth="1"><path d="m2 8 10-5 10 5-10 5L2 8Zm4 3v6c4 3 8 3 12 0v-6M22 8v9" /></svg></div>}
        <span className="absolute left-6 top-6 rounded-full bg-black/55 px-4 py-2 text-xs font-bold uppercase text-white backdrop-blur-sm">Featured</span>
      </div>
      <div className="flex flex-col justify-center p-7 sm:p-10 xl:p-12">
        <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">{course.level === 'all' ? 'All levels' : course.level} <span className="mx-3" aria-hidden="true">·</span>{course.category}</p>
        <h1 id="featured-course-title" className="mt-5 text-3xl font-bold leading-tight text-[var(--heading)] xl:text-4xl">{course.title}</h1>
        <p className="mt-5 line-clamp-3 text-base leading-7 text-[var(--muted)] sm:text-lg">{course.description}</p>
        <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-[var(--muted)]">
          <span className="inline-flex items-center gap-2"><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m8 4 12 8-12 8V4Z" /></svg>{course.lessons} lessons</span>
          {Number(course.totalMinutes) > 0 && <span className="inline-flex items-center gap-2"><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 6v6l4 2" /></svg>{Math.floor(course.totalMinutes / 60)}h {course.totalMinutes % 60}m</span>}
          {course.authorName && <span>by <strong className="text-[var(--heading)]">{course.authorName}</strong></span>}
        </div>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-5 border-t border-[var(--border)] pt-7">
          <div><p className="flex items-baseline gap-3"><span className="text-3xl font-bold text-[var(--heading)]">{course.pricingModel === 'free' ? 'Free' : money(course.price)}</span>{course.pricingModel === 'paid' && Number(course.originalPrice) > Number(course.price) && <del className="text-sm text-[var(--muted)]">{money(course.originalPrice)}</del>}</p><p className="mt-1 text-sm text-[var(--muted)]">{course.chapters} chapters</p></div>
          <Link to={"/courses/" + encodeURIComponent(course.slug)} className="inline-flex items-center gap-4 rounded-full bg-[var(--primary-button-bg)] px-7 py-3.5 text-sm font-bold text-white transition hover:bg-[var(--solid-hover-bg)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-text)]">View course <span aria-hidden="true">→</span></Link>
        </div>
      </div>
    </article>
  </section>;
}
