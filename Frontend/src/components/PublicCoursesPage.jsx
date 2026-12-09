import { Link } from 'react-router';
import FeaturedCourse from './FeaturedCourse.jsx';
import { useEffect, useState } from 'react';
import PublicHeader from './PublicHeader.jsx';
import PublicFooter from './PublicFooter.jsx';
import { api, apiAssetUrl } from '../services/api.js';

export default function PublicCoursesPage({ dark, onToggleTheme }) {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [query, setQuery] = useState('');
  const [pricing, setPricing] = useState('all');
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError('');
    api.getPublicCourses(controller.signal).then(data => { if (!controller.signal.aborted) setCourses(data.courses); })
      .catch(() => { if (!controller.signal.aborted) setError('Unable to load courses. Please try again.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [retry]);
  useEffect(() => { window.scrollTo(0, 0); }, []);
  const visible = courses.filter(course => (pricing === 'all' || course.pricingModel === pricing) && `${course.title} ${course.description || ''} ${course.category}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="min-h-screen bg-[image:var(--page-gradient)] text-[var(--body)]">
    <PublicHeader dark={dark} onToggleTheme={onToggleTheme} />
    <main>
      {loading ? <div className="mx-auto mt-8 h-96 max-w-[1400px] animate-pulse rounded-[32px] bg-[var(--surface)]" aria-hidden="true" /> : !error && <FeaturedCourse course={courses[0]} />}
      <section id="course-catalog" aria-label="Course catalog" className="mx-auto max-w-[1280px] px-5 py-12 sm:px-8">
        <div className="mb-8 flex flex-wrap items-end gap-5">
          <label className="block min-w-0 flex-1 text-sm font-bold text-[var(--heading)]">Search courses<input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search by title or category" className="brand-input mt-2 px-4 py-3 font-normal" /></label>
          <label className="block text-sm font-bold text-[var(--heading)]">Price<select value={pricing} onChange={event => setPricing(event.target.value)} className="brand-input mt-2 px-4 py-3 font-normal"><option value="all">All courses</option><option value="free">Free</option><option value="paid">Paid</option></select></label>
        </div>
        {loading && <p role="status" className="py-12 text-center">Loading courses…</p>}
        {error && <div role="alert" className="rounded-xl border border-[var(--danger)] p-6 text-[var(--danger)]">{error}<button type="button" onClick={() => setRetry(value => value + 1)} className="ml-4 font-bold underline">Try again</button></div>}
        {!loading && !error && <><p className="mb-5 text-sm text-[var(--muted)]" aria-live="polite">{visible.length} {visible.length === 1 ? 'course' : 'courses'}</p>
          {visible.length ? <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{visible.map(course => <li key={course.id}>
            <Link to={"/courses/" + encodeURIComponent(course.slug)} className="flex h-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-text)] flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-raised)] transition-shadow hover:shadow-lg">
              {course.imageUrl ? <img src={apiAssetUrl(course.imageUrl)} alt="" loading="lazy" className="aspect-video w-full object-cover" /> : <div className="grid aspect-video place-items-center bg-[var(--surface)] text-[var(--accent-text)]" aria-hidden="true"><svg viewBox="0 0 24 24" className="h-16 w-16" fill="none" stroke="currentColor" strokeWidth="1.3"><path d="m2 8 10-5 10 5-10 5L2 8Zm4 3v6c4 3 8 3 12 0v-6M22 8v9" /></svg></div>}
              <div className="flex flex-1 flex-col p-6">
                <div className="flex items-center justify-between gap-3 text-xs font-bold"><span className="text-[var(--accent-text)]">{course.category}</span><span className="capitalize text-[var(--muted)]">{course.level === 'all' ? 'All levels' : course.level}</span></div>
                <h2 className="mt-4 text-xl font-bold leading-7 text-[var(--heading)]">{course.title}</h2>
                <p className="mt-3 flex-1 text-sm leading-7 text-[var(--muted)]">{course.description}</p>
                <div className="mt-6 flex items-center justify-between gap-3 border-t border-[var(--border)] pt-5"><p className="text-xs text-[var(--muted)]">{course.chapters} chapters · {course.lessons} lessons</p><p className="text-lg font-bold text-[var(--heading)]">{course.pricingModel === 'free' ? 'Free' : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(course.price)}</p></div>
              </div>
            </Link>
          </li>)}</ul> : <p className="rounded-xl border border-[var(--border)] p-12 text-center text-[var(--muted)]">{courses.length ? 'No courses match your search.' : 'Courses will be available soon.'}</p>}
        </>}
      </section>
    </main>
    <PublicFooter />
  </div>;
}
