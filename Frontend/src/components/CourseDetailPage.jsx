import { readCart, useCart, writeCart } from '../services/cart.js';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import PublicHeader from './PublicHeader.jsx';
import PublicFooter from './PublicFooter.jsx';
import { api, apiAssetUrl } from '../services/api.js';

function CheckIcon() {
  return <svg viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-text)]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg>;
}
const duration = value => `${Math.floor(Number(value || 0) / 60)}h ${Number(value || 0) % 60}m`;
function DetailList({ title, text }) {
  const lines = (text || '').split('\n').map(line => line.trim()).filter(Boolean);
  return lines.length ? <section className="border-b border-[var(--border)] py-9"><h2 className="text-2xl font-bold text-[var(--heading)] sm:text-3xl">{title}</h2><ul className="mt-6 grid gap-5 sm:grid-cols-2">{lines.map((line, index) => <li key={index} className="flex gap-3 text-[var(--muted)]"><CheckIcon />{line}</li>)}</ul></section> : null;
}

export default function CourseDetailPage({ dark, onToggleTheme }) {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [enrolling, setEnrolling] = useState(false);
  const [enrollError, setEnrollError] = useState('');
  async function enroll() {
    if (course?.pricingModel === 'paid') { try { writeCart([...readCart(),Number(course.id)]); navigate('/checkout'); } catch { setEnrollError('Unable to update cart.'); } return; }
    if (!sessionStorage.getItem('midnimo-session')) { navigate('/login?returnTo=' + encodeURIComponent('/courses/' + slug)); return; }
    setEnrolling(true); setEnrollError('');
    try { const result = await api.enrollSelf(slug); navigate(result.destination || '/admin/my-courses'); }
    catch (error) { if (error.status === 401) navigate('/login?returnTo=' + encodeURIComponent('/courses/' + slug)); else setEnrollError(error.message); }
    finally { setEnrolling(false); }
  }
  const heroHeader = useRef(null);
  const [heroHeight, setHeroHeight] = useState(0);
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const cart = useCart();
  const [cartMessage, setCartMessage] = useState('');
  function addToCart() {
    if (!course) return;
    try {
      const saved = readCart();
      const ids = Array.isArray(saved) ? saved.filter(id => Number.isInteger(id) && id > 0) : [];
      const next = [...new Set([...ids, Number(course.id)])];
      writeCart(next); setCartMessage('Course added to cart.');
    } catch { setCartMessage('Unable to save your cart. Please try again.'); }
  }
  useEffect(() => {
    const controller = new AbortController();
    setCartMessage(''); setCourse(null); setLoading(true); setError(''); window.scrollTo(0, 0);
    api.getPublicCourse(slug, controller.signal).then(data => { if (!controller.signal.aborted) setCourse(data.course); })
      .catch(reason => { if (!controller.signal.aborted) setError(reason.message || 'Unable to load course.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [slug, retry]);
  useEffect(() => {
    const header = heroHeader.current;
    if (!header) return;
    const measure = () => setHeroHeight(header.getBoundingClientRect().height + 40);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    return () => observer.disconnect();
  }, [course]);
  const items = course?.topics.flatMap(topic => topic.items) || [];
  const lessons = items.filter(item => item.type === 'lesson').length;
  const quizzes = items.filter(item => item.type === 'quiz').length;
  return <div className="min-h-screen bg-[image:var(--page-gradient)] text-[var(--body)]">
    <PublicHeader dark={dark} onToggleTheme={onToggleTheme} />
    <main>
      {loading && <p role="status" className="p-16 text-center">Loading course…</p>}
      {error && <div role="alert" className="mx-auto max-w-3xl p-12 text-center"><h1 className="text-2xl font-bold text-[var(--heading)]">{error}</h1><button type="button" className="mt-5 underline" onClick={() => setRetry(value => value + 1)}>Try again</button><Link to="/courses" className="ml-5 underline">Back to courses</Link></div>}
      {course && <div className="relative">
        <div className="absolute inset-x-0 top-0 bg-[var(--inverse-surface)]" style={{ height: heroHeight }} aria-hidden="true" />
        <div className="relative mx-auto grid max-w-[1400px] gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[minmax(0,1fr)_340px] xl:gap-16 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0">
            <header ref={heroHeader} className="flex flex-col pb-10 text-white">
              <nav aria-label="Breadcrumb" className="flex flex-wrap gap-3 text-sm"><Link to="/home" className="hover:underline">Home</Link><span aria-hidden="true">/</span><Link to="/courses" className="hover:underline">Courses</Link><span aria-hidden="true">/</span><span className="opacity-80">{course.title}</span></nav>
              <p className="mt-10 text-xs font-bold uppercase tracking-wider">{course.level === 'all' ? 'All levels' : course.level} · {course.category}</p>
              <h1 className="mt-5 text-3xl font-bold leading-tight sm:text-4xl xl:text-5xl">{course.title}</h1>
              <p className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm"><span>{lessons} lessons · {quizzes} quizzes</span><span>{duration(course.totalMinutes)}</span>{course.authorName && <span>by {course.authorName}</span>}</p>
            </header>
            <section className="border-b border-[var(--border)] pb-9 pt-10"><h2 className="text-2xl font-bold text-[var(--heading)] sm:text-3xl">Course Description</h2><p className="mt-6 whitespace-pre-line leading-8 text-[var(--muted)]">{course.description || 'Course details will be available soon.'}</p></section>
            <DetailList title="What you'll learn" text={course.whatLearn} />
            <DetailList title="Is this course for you?" text={course.targetAudience} />
            <DetailList title="Requirements" text={course.requirements} />
            <section className="py-9"><h2 className="text-2xl font-bold text-[var(--heading)] sm:text-3xl">Curriculum</h2><p className="mt-3 text-sm text-[var(--muted)]">{course.topics.length} chapters · {lessons} lessons · {quizzes} quizzes</p>
              <div className="mt-7 space-y-4">{course.topics.map((topic, index) => <details key={topic.id} className="group overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-raised)]">
                <summary className="flex cursor-pointer list-none items-center gap-4 p-5 [&::-webkit-details-marker]:hidden"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[var(--surface)] font-bold text-[var(--accent-text)]">{String(index + 1).padStart(2, '0')}</span><span className="flex-1"><span className="block font-bold text-[var(--heading)]">{topic.title.replace(/^\s*\d+[.)]\s+/, '')}</span><span className="mt-1 block text-sm text-[var(--muted)]">{topic.items.length} items</span></span><svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg></summary>
                <ol className="border-t border-[var(--border)] px-5 py-3">{topic.items.map((item, itemIndex) => <li key={item.id} className="flex items-center gap-3 py-4 text-sm text-[var(--muted)]"><span className="text-xs">{String(itemIndex + 1).padStart(2, '0')}</span><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--surface)]" aria-hidden="true">{item.type === 'quiz' ? '?' : '▷'}</span><span className="flex-1">{item.title}</span><span>{item.type === 'quiz' ? 'Quiz' : item.durationMinutes ? `${item.durationMinutes} min` : 'Lesson'}</span></li>)}</ol>
              </details>)}</div>
            </section>
            <DetailList title="Materials included" text={course.materials} />
          </div>
          <aside aria-label="Course enrollment" className="self-start lg:sticky lg:top-24">
            <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-raised)] shadow-xl">
              {course.imageUrl && <img src={apiAssetUrl(course.imageUrl)} alt={course.title} className="aspect-video w-full bg-[var(--surface)] object-contain" />}
              <div className="p-6"><div className="flex items-center justify-between gap-3"><p className="text-2xl font-bold text-[var(--heading)]">{course.pricingModel === 'free' ? 'Free' : new Intl.NumberFormat('en-US', {style:'currency',currency:'USD'}).format(course.price)}</p><span className="inline-block shrink-0 rounded-full border border-[var(--border)] px-3 py-1 text-xs font-bold capitalize text-[var(--accent-text)]">{course.level === 'all' ? 'All levels' : course.level}</span></div>
                <div className="mt-6 grid grid-cols-2 gap-3"><button type="button" onClick={enroll} disabled={enrolling} className="flex items-center justify-center rounded-[5px] bg-[var(--primary-button-bg)] px-3 py-2.5 text-center text-sm font-bold text-white transition hover:bg-[var(--solid-hover-bg)]">{enrolling ? 'Enrolling…' : 'Enroll Now'}</button><button type="button" onClick={addToCart} disabled={cart.includes(Number(course.id))} className="flex items-center justify-center gap-2 rounded-[5px] border border-[var(--primary-button-bg)] px-3 py-2.5 text-sm font-bold text-[var(--heading)] transition hover:bg-[var(--interactive-hover-bg)] hover:text-[var(--interactive-hover-text)] disabled:cursor-default disabled:opacity-60"><svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 5h16v15H4zM8 5a4 4 0 0 0 8 0" /></svg>{cart.includes(Number(course.id)) ? 'Added' : 'Add to Cart'}</button></div><p role="status" className="mt-2 text-center text-xs text-[var(--muted)]">{cartMessage}</p><p className="mt-3 text-center text-xs text-[var(--muted)]">{enrollError || (course.pricingModel === 'paid' ? 'An order will be created with payment pending.' : 'Enroll to add this course to My Courses.')}</p>
                <div className="mt-6 border-t border-[var(--border)] pt-6"><h2 className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">What's included</h2><ul className="mt-4 space-y-3 text-sm text-[var(--muted)]">{[`${lessons} lessons`,`${course.topics.length} chapters`,`${quizzes} quizzes`,`${duration(course.totalMinutes)} of content`].map(line => <li key={line} className="flex gap-3"><CheckIcon />{line}</li>)}</ul></div>
              </div>
            </div>
          </aside>
        </div>
      </div>}
    </main>
    <PublicFooter />
  </div>;
}
