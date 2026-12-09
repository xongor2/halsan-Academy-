import QuizEditor from './QuizEditor.jsx';
import CourseImage from './CourseImage.jsx';
import ActionsMenu from './ActionsMenu.jsx';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../services/api.js';

const emptyCourse = () => ({
  title: '', description: '', pricingModel: 'free', price: '', originalPrice: '', level: 'all',
  categoryIds: [], visibility: 'public', featureImage: null, featureImagePreview: '', featureImageName: '', clearImage: false,
  introVideo: null, introVideoName: '', clearVideo: false, introVideoUrl: '', topics: [],
  whatLearn: '', targetAudience: '', materials: '', requirements: '', status: 'draft',
});

const inputClass = 'brand-input px-4 py-3 text-sm';
const labelClass = 'mb-2 block text-xs font-bold uppercase tracking-[0.08em] text-[var(--heading)]';
const primaryClass = 'rounded-[5px] bg-[var(--primary-button-bg)] px-5 py-3 text-sm font-bold text-white transition hover:bg-[var(--solid-hover-bg)] hover:shadow-[0_10px_20px_var(--interactive-hover-shadow)] disabled:cursor-not-allowed disabled:opacity-60';
const secondaryClass = 'rounded-[5px] border border-[var(--border)] bg-[var(--surface-raised)] px-5 py-3 text-sm font-bold text-[var(--heading)] transition hover:border-[var(--interactive-hover-border)] hover:bg-[var(--interactive-hover-bg)] hover:text-[var(--interactive-hover-text)] disabled:cursor-not-allowed disabled:opacity-50';

function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'A';
}

function formatDate(value) {
  if (!value) return { date: '—', time: '' };
  const date = new Date(value);
  return {
    date: new Intl.DateTimeFormat('en', { year: 'numeric', month: 'long', day: 'numeric' }).format(date),
    time: new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' }).format(date),
  };
}

function readUpload(file, types, maxBytes, label) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve(null);
    if (!types.includes(file.type)) return reject(new Error(`${label} file type is not supported.`));
    if (file.size > maxBytes) return reject(new Error(`${label} is too large.`));
    const reader = new FileReader();
    reader.onload = () => resolve({ dataUrl: reader.result, name: file.name });
    reader.onerror = () => reject(new Error(`${label} could not be read.`));
    reader.readAsDataURL(file);
  });
}

function Drawer({ title, onClose, children, wide = false }) {
  return (
    <div className="fixed inset-0 z-[90]">
      <button type="button" aria-label="Close drawer" onClick={onClose} className="absolute inset-0 bg-black/45" />
      <aside className={`absolute bottom-0 right-0 top-0 flex w-full flex-col border-l border-[var(--border)] bg-[var(--surface-raised)] shadow-2xl ${wide ? 'max-w-xl' : 'max-w-md'}`}>
        <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-5">
          <h2 className="text-2xl font-bold text-[var(--heading)]">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="grid h-10 w-10 place-items-center rounded-[5px] border border-[var(--border)] text-xl text-[var(--muted)] transition hover:border-[var(--interactive-hover-border)] hover:bg-[var(--interactive-hover-bg)] hover:text-[var(--interactive-hover-text)]">×</button>
        </div>
        {children}
      </aside>
    </div>
  );
}

export default function CoursesPage() {
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [builderOpen, setBuilderOpen] = useState(false);
  const [builderLoading, setBuilderLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(emptyCourse);
  const [builderError, setBuilderError] = useState('');
  const [saving, setSaving] = useState(false);
  const [categorySearch, setCategorySearch] = useState('');
  const [categoryDrawer, setCategoryDrawer] = useState(false);
  const [newCategory, setNewCategory] = useState({ name: '', description: '' });
  const [categoryError, setCategoryError] = useState('');
  const [categorySaving, setCategorySaving] = useState(false);
  const [quizEditor, setQuizEditor] = useState(null);
  const [lessonEditor, setLessonEditor] = useState(null);
  const [lessonError, setLessonError] = useState('');
  const [enrollCourse, setEnrollCourse] = useState(null);
  const [studentSearch, setStudentSearch] = useState('');
  const [students, setStudents] = useState([]);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [enrollMessage, setEnrollMessage] = useState('');
  const [enrollError, setEnrollError] = useState('');
  const [enrollingId, setEnrollingId] = useState(null);

  const loadCourses = useCallback(async () => {
    setError('');
    try {
      const data = await api.getIndividualCourses();
      setCourses(data.courses || []);
    } catch (requestError) {
      setCourses([]);
      setError(requestError.message);
    } finally { setLoading(false); }
  }, []);

  const loadCategories = useCallback(async () => {
    try {
      const data = await api.getCourseCategories();
      setCategories(data.categories || []);
    } catch (requestError) {
      setBuilderError(requestError.message);
    }
  }, []);

  useEffect(() => { loadCourses(); loadCategories(); }, [loadCourses, loadCategories]);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('sample') !== '1') return;
    setForm({
      ...emptyCourse(),
      title: 'Introduction to Community Health — Sample Course',
      description: 'A demonstration course introducing community health, health education, and the role of healthcare workers. This sample content is for previewing the course layout.',
      level: 'beginner',
      whatLearn: 'Understand the role of community health workers.\nExplore health education and communication.\nIdentify community health priorities.',
      targetAudience: 'New health science students and aspiring community health workers.',
      materials: 'Sample lesson notes and practice activities.',
      requirements: 'An interest in community health. No previous training required.',
      topics: [
        { title: 'Getting Started', items: [
          { type: 'lesson', title: 'Welcome to Community Health', lessonFormat: 'text', content: 'Welcome to this sample course. This lesson previews the course content layout and introduces the topics learners will explore.', durationMinutes: 15, freePreview: true },
          { type: 'lesson', title: 'The Role of a Community Health Worker', lessonFormat: 'text', content: 'This demonstration lesson introduces community health roles, communication, and supporting access to services.', durationMinutes: 20, freePreview: false },
        ] },
        { title: 'Health Education', items: [
          { type: 'lesson', title: 'Communicating with Communities', lessonFormat: 'text', content: 'Sample activity. Describe how you would introduce a community health education session and listen to participants.', durationMinutes: 25, freePreview: false },
        ] },
      ],
    });
    setBuilderOpen(true);
  }, []);

  const filteredCourses = useMemo(() => {
    const query = search.trim().toLowerCase();
    return courses.filter((course) => {
      const matchesSearch = !query || [course.title, course.categoryName, course.authorName].some((value) => value?.toLowerCase().includes(query));
      const matchesStatus = statusFilter === 'all' || course.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [courses, search, statusFilter]);

  const visibleCategories = useMemo(() => {
    const query = categorySearch.trim().toLowerCase();
    return categories.filter((category) => !query || category.name.toLowerCase().includes(query));
  }, [categories, categorySearch]);

  const totalMinutes = useMemo(() => form.topics.flatMap((topic) => topic.items).reduce((sum, item) => sum + (item.type === 'lesson' ? Number(item.durationMinutes || 0) : 0), 0), [form.topics]);

  function openCreateBuilder() {
    setEditingId(null); setForm(emptyCourse()); setStep(1); setBuilderError(''); setBuilderOpen(true); window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function openEditBuilder(id) {
    setEditingId(id); setBuilderOpen(true); setBuilderLoading(true); setBuilderError(''); setStep(1);
    try {
      const { course } = await api.getIndividualCourse(id);
      setForm({
        ...emptyCourse(), ...course,
        price: course.price || '', originalPrice: course.originalPrice || '',
        featureImagePreview: course.featureImageUrl || '', featureImageName: course.featureImageName || '',
        introVideoName: course.introVideoName || '',
      });
      window.scrollTo({ top: 0 });
    } catch (requestError) { setBuilderError(requestError.message); }
    finally { setBuilderLoading(false); }
  }

  function closeBuilder() { setBuilderOpen(false); setEditingId(null); setBuilderError(''); setForm(emptyCourse()); }

  function moveToStep(nextStep) {
    if (nextStep > 1 && !form.title.trim()) { setBuilderError('Course title is required before continuing.'); setStep(1); return; }
    setBuilderError(''); setStep(nextStep); window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function saveCourse(status) {
    if (!form.title.trim()) { setBuilderError('Course title is required.'); setStep(1); return; }
    setSaving(true); setBuilderError('');
    try {
      const payload = { ...form, status, totalMinutes };
      if (editingId) await api.updateIndividualCourse(editingId, payload);
      else await api.createIndividualCourse(payload);
      closeBuilder();
      await loadCourses();
    } catch (requestError) { setBuilderError(requestError.message); }
    finally { setSaving(false); }
  }

  async function changeStatus(id, status) {
    setError('');
    try { await api.updateIndividualCourseStatus(id, status); await loadCourses(); }
    catch (requestError) { setError(requestError.message); }
  }

  async function deleteCourse(course) {
    if (!window.confirm(`Delete the course "${course.title}"?`)) return;
    try { await api.deleteIndividualCourse(course.id); await loadCourses(); }
    catch (requestError) { setError(requestError.message); }
  }

  async function chooseFeatureImage(event) {
    try {
      const file = await readUpload(event.target.files?.[0], ['image/jpeg', 'image/png', 'image/gif', 'image/webp'], 5 * 1024 * 1024, 'Featured image');
      if (file) setForm((current) => ({ ...current, featureImage: file, featureImagePreview: file.dataUrl, featureImageName: file.name, clearImage: false }));
    } catch (uploadError) { setBuilderError(uploadError.message); }
    event.target.value = '';
  }

  async function chooseIntroVideo(event) {
    try {
      const file = await readUpload(event.target.files?.[0], ['video/mp4', 'video/webm', 'video/ogg'], 25 * 1024 * 1024, 'Intro video');
      if (file) setForm((current) => ({ ...current, introVideo: file, introVideoName: file.name, clearVideo: false }));
    } catch (uploadError) { setBuilderError(uploadError.message); }
    event.target.value = '';
  }

  function updateTopic(topicIndex, updater) {
    setForm((current) => ({ ...current, topics: current.topics.map((topic, index) => index === topicIndex ? updater(topic) : topic) }));
  }

  function addTopic() { setForm((current) => ({ ...current, topics: [...current.topics, { title: '', items: [] }] })); }
  function removeTopic(index) { setForm((current) => ({ ...current, topics: current.topics.filter((_, topicIndex) => topicIndex !== index) })); }
  function openQuiz(topicIndex, itemIndex = null) {
    const item = itemIndex == null ? { type: 'quiz', title: '', questions: [] } : form.topics[topicIndex].items[itemIndex];
    setQuizEditor({ topicIndex, itemIndex, quiz: structuredClone(item) });
  }
  function saveQuiz(quiz) {
    updateTopic(quizEditor.topicIndex, topic => ({ ...topic, items: quizEditor.itemIndex == null ? [...topic.items, quiz] : topic.items.map((item, index) => index === quizEditor.itemIndex ? quiz : item) }));
    setQuizEditor(null);
  }

  function removeItem(topicIndex, itemIndex) { updateTopic(topicIndex, (topic) => ({ ...topic, items: topic.items.filter((_, index) => index !== itemIndex) })); }

  function openLesson(topicIndex, itemIndex = null) {
    const existing = itemIndex == null ? null : form.topics[topicIndex].items[itemIndex];
    setLessonEditor({
      topicIndex, itemIndex,
      lesson: existing ? { ...existing } : { type: 'lesson', title: '', lessonFormat: 'youtube', content: '', durationMinutes: '', freePreview: false },
    });
    setLessonError('');
  }

  function saveLesson() {
    const lesson = lessonEditor.lesson;
    const duration = Number(lesson.durationMinutes);
    if (!lesson.title.trim()) return setLessonError('Lesson title is required.');
    if (!Number.isInteger(duration) || duration < 1 || duration > 10000) return setLessonError('Lesson duration must be between 1 and 10,000 minutes.');
    if (!lesson.content.trim()) return setLessonError(lesson.lessonFormat === 'youtube' ? 'YouTube link is required.' : 'Lesson text is required.');
    if (lesson.lessonFormat === 'youtube') {
      try {
        const url = new URL(lesson.content);
        if (!['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'].includes(url.hostname.toLowerCase())) throw new Error();
      } catch { return setLessonError('Enter a valid YouTube URL.'); }
    }
    updateTopic(lessonEditor.topicIndex, (topic) => {
      const items = [...topic.items];
      const saved = { ...lesson, title: lesson.title.trim(), content: lesson.content.trim(), durationMinutes: duration, type: 'lesson' };
      if (lessonEditor.itemIndex == null) items.push(saved); else items[lessonEditor.itemIndex] = saved;
      return { ...topic, items };
    });
    setLessonEditor(null); setLessonError('');
  }

  async function createCategory(event) {
    event.preventDefault(); setCategorySaving(true); setCategoryError('');
    try {
      const data = await api.createCourseCategory(newCategory);
      await loadCategories();
      setForm((current) => ({ ...current, categoryIds: [...new Set([...current.categoryIds, Number(data.category.id)])] }));
      setNewCategory({ name: '', description: '' }); setCategorySearch(''); setCategoryDrawer(false);
    } catch (requestError) { setCategoryError(requestError.message); }
    finally { setCategorySaving(false); }
  }

  const loadStudents = useCallback(async (courseId, query = '') => {
    setStudentsLoading(true); setEnrollError('');
    try { const data = await api.getEnrollmentStudents(courseId, query); setStudents(data.students || []); }
    catch (requestError) { setStudents([]); setEnrollError(requestError.message); }
    finally { setStudentsLoading(false); }
  }, []);

  function openEnrollment(course) {
    setEnrollCourse(course); setStudentSearch(''); setEnrollMessage(''); setEnrollError(''); setStudents([]); loadStudents(course.id, '');
  }

  async function enroll(studentId) {
    setEnrollingId(studentId); setEnrollError(''); setEnrollMessage('');
    try {
      const data = await api.enrollStudent(enrollCourse.id, studentId);
      setStudents((current) => current.map((student) => student.id === studentId ? { ...student, enrolled: true } : student));
      setEnrollMessage(data.message);
    } catch (requestError) { setEnrollError(requestError.message); }
    finally { setEnrollingId(null); }
  }

  if (builderOpen) {
    return (
      <section>
        <div className="flex flex-col gap-4 border-b border-[var(--border)] pb-5 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-[var(--heading)]">{editingId ? 'Edit Course' : 'Add New Course'}</h1>
            <p className="mt-2 text-sm text-[var(--muted)]">Build the course basics, curriculum and additional details.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={saving} onClick={() => saveCourse('draft')} className={secondaryClass}>Save as Draft</button>
            <button type="button" disabled={saving} onClick={() => saveCourse('published')} className={primaryClass}>{saving ? 'Saving...' : 'Publish'}</button>
            <button type="button" onClick={closeBuilder} aria-label="Close builder" className={`${secondaryClass} px-4`}>×</button>
          </div>
        </div>

        <div className="my-6 grid gap-2 sm:grid-cols-3">
          {['Basics', 'Curriculum', 'Additional'].map((label, index) => {
            const number = index + 1;
            return <button key={label} type="button" onClick={() => moveToStep(number)} className={`rounded-[5px] border px-4 py-3 text-left text-sm font-bold transition ${step === number ? 'border-[var(--sidebar-active)] bg-[var(--sidebar-active)] text-white' : step > number ? 'border-[var(--accent-text)] text-[var(--accent-text)] hover:bg-[var(--interactive-hover-bg)] hover:text-[var(--interactive-hover-text)]' : 'border-[var(--border)] text-[var(--muted)] hover:bg-[var(--interactive-hover-bg)] hover:text-[var(--interactive-hover-text)]'}`}>{number} {label}</button>;
          })}
        </div>

        {builderError && <div className="mb-5 rounded-[5px] border border-[var(--danger)]/35 bg-[var(--danger-surface)] px-4 py-3 text-sm text-[var(--danger)]" role="alert">{builderError}</div>}
        {builderLoading ? <div className="brand-card p-10 text-center text-[var(--muted)]">Loading course builder...</div> : (
          <>
            {step === 1 && <BasicsStep form={form} setForm={setForm} categories={visibleCategories} categorySearch={categorySearch} setCategorySearch={setCategorySearch} setCategoryDrawer={setCategoryDrawer} chooseFeatureImage={chooseFeatureImage} chooseIntroVideo={chooseIntroVideo} />}
            {step === 2 && <CurriculumStep form={form} setForm={setForm} addTopic={addTopic} removeTopic={removeTopic} updateTopic={updateTopic} removeItem={removeItem} openLesson={openLesson} openQuiz={openQuiz} />}
            {step === 3 && <AdditionalStep form={form} setForm={setForm} totalMinutes={totalMinutes} />}

            <div className="mt-6 flex items-center justify-between border-t border-[var(--border)] pt-5">
              <button type="button" disabled={step === 1} onClick={() => moveToStep(step - 1)} className={secondaryClass}>Back</button>
              {step < 3 ? <button type="button" onClick={() => moveToStep(step + 1)} className={primaryClass}>Next</button> : <button type="button" disabled={saving} onClick={() => saveCourse('published')} className={primaryClass}>{saving ? 'Saving...' : 'Publish Course'}</button>}
            </div>
          </>
        )}

        {categoryDrawer && <CategoryDrawer value={newCategory} setValue={setNewCategory} error={categoryError} saving={categorySaving} onSubmit={createCategory} onClose={() => setCategoryDrawer(false)} />}
        {quizEditor && <QuizEditor quiz={quizEditor.quiz} onSave={saveQuiz} onClose={() => setQuizEditor(null)} />}
        {lessonEditor && <LessonDrawer editor={lessonEditor} setEditor={setLessonEditor} error={lessonError} onSave={saveLesson} onClose={() => setLessonEditor(null)} />}
      </section>
    );
  }

  return (
    <section>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div><h1 className="text-3xl font-bold text-[var(--heading)] sm:text-4xl">Courses</h1><p className="mt-2 text-sm text-[var(--muted)]">Create, publish and manage standalone LMS courses.</p></div>
        <button type="button" onClick={openCreateBuilder} className={primaryClass}>+ Add New Course</button>
      </div>
      {error && <div className="mt-5 rounded-[5px] border border-[var(--danger)]/35 bg-[var(--danger-surface)] px-4 py-3 text-sm text-[var(--danger)]">{error}</div>}
      <div className="brand-card mt-7 p-5 sm:p-7">
        <div className="flex flex-col gap-4 border-b border-[var(--border)] pb-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex w-full flex-col gap-3 sm:flex-row">
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search courses, categories or authors..." className={`${inputClass} w-full sm:max-w-md`} />
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className={`${inputClass} sm:w-44`}><option value="all">All Statuses</option><option value="published">Published</option><option value="draft">Draft</option></select>
          </div>
          <p className="whitespace-nowrap text-sm font-bold text-[var(--body)]">{loading ? '—' : `${filteredCourses.length} courses`}</p>
        </div>
        <div className="overflow-x-auto">
          <table className="mt-5 w-full min-w-[1050px] text-left">
            <thead><tr className="border-b border-[var(--border)] text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--muted)]"><th className="px-3 py-3">Title</th><th className="px-3 py-3">Categories</th><th className="px-3 py-3">Price</th><th className="px-3 py-3">Author</th><th className="px-3 py-3">Date</th><th className="px-3 py-3">Status</th><th className="px-3 py-3 text-right">Actions</th></tr></thead>
            <tbody>{!loading && filteredCourses.map((course) => {
              const created = formatDate(course.createdAt);
              return <tr key={course.id} className="border-b border-[var(--border)] last:border-0">
                <td className="px-3 py-4"><div className="flex min-w-64 items-center gap-3">{course.featureImageUrl ? <CourseImage src={course.featureImageUrl} alt="" className="h-12 w-16 rounded-[5px] object-cover" /> : <span className="grid h-12 w-16 place-items-center rounded-[5px] bg-[var(--accent-text)]/10 text-[var(--accent-text)]">▣</span>}<div><strong className="text-sm text-[var(--heading)]">{course.title}</strong><p className="mt-1 text-xs text-[var(--muted)]">Topic: {course.topicCount} · Lesson: {course.lessonCount} · Quiz: {course.quizCount}</p></div></div></td>
                <td className="max-w-48 px-3 py-4 text-sm text-[var(--muted)]">{course.categoryName || 'Uncategorized'}</td>
                <td className="px-3 py-4 text-sm font-bold text-[var(--heading)]">{Number(course.price) === 0 ? 'Free' : `$${Number(course.price).toFixed(2)}`}</td>
                <td className="px-3 py-4"><div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-full bg-[var(--accent-text)] text-xs font-bold text-white">{initials(course.authorName)}</span><span className="text-sm text-[var(--body)]">{course.authorName}</span></div></td>
                <td className="px-3 py-4 text-sm text-[var(--body)]"><span className="block">{created.date}</span><span className="text-xs text-[var(--muted)]">{created.time}</span></td>
                <td className="px-3 py-4"><select value={course.status} onChange={(event) => changeStatus(course.id, event.target.value)} className={`rounded-full border px-3 py-1.5 text-xs font-bold ${course.status === 'published' ? 'border-[var(--accent-text)]/30 bg-[var(--accent-text)]/10 text-[var(--accent-text)]' : 'border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]'}`}><option value="draft">Draft</option><option value="published">Published</option></select></td>
                <td className="px-3 py-4 text-right"><ActionsMenu label={'Actions for ' + course.title}><button onClick={() => openEditBuilder(course.id)}>Edit</button><button onClick={() => deleteCourse(course)}>Delete</button><button disabled={course.status !== 'published'} title={course.status !== 'published' ? 'Publish this course before enrolling students' : 'Enroll students'} onClick={() => openEnrollment(course)}>Enroll</button></ActionsMenu></td>
              </tr>;
            })}</tbody>
          </table>
        </div>
        {!loading && filteredCourses.length === 0 && <div className="flex min-h-56 flex-col items-center justify-center text-center"><span className="text-4xl text-[var(--accent-text)]">▣</span><h2 className="mt-4 text-lg font-bold text-[var(--heading)]">No individual courses found</h2><p className="mt-1 text-sm text-[var(--muted)]">Create your first standalone LMS course.</p></div>}
      </div>
      {enrollCourse && <EnrollmentDialog course={enrollCourse} search={studentSearch} setSearch={setStudentSearch} students={students} loading={studentsLoading} message={enrollMessage} error={enrollError} enrollingId={enrollingId} onSearch={(event) => { event.preventDefault(); loadStudents(enrollCourse.id, studentSearch); }} onEnroll={enroll} onClose={() => setEnrollCourse(null)} />}
    </section>
  );
}

function BasicsStep({ form, setForm, categories, categorySearch, setCategorySearch, setCategoryDrawer, chooseFeatureImage, chooseIntroVideo }) {
  const thumbnailInput = useRef(null);
  const toggleCategory = (id) => setForm((current) => ({ ...current, categoryIds: current.categoryIds.includes(id) ? current.categoryIds.filter((value) => value !== id) : [...current.categoryIds, id] }));
  return <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
    <div className="brand-card space-y-5 p-5 sm:p-7">
      <label className="block"><span className={labelClass}>Title *</span><input required maxLength={220} value={form.title} onChange={(e) => setForm((c) => ({ ...c, title: e.target.value }))} placeholder="Enter course title" className={`${inputClass} w-full`} /></label>
      <label className="block"><span className={labelClass}>Course Description</span><textarea rows={7} maxLength={30000} value={form.description} onChange={(e) => setForm((c) => ({ ...c, description: e.target.value }))} className={`${inputClass} w-full resize-y`} /></label>
      <div><span className={labelClass}>Pricing Model</span><div className="flex gap-3">{['free', 'paid'].map((model) => <label key={model} className="flex items-center gap-2"><input type="radio" checked={form.pricingModel === model} onChange={() => setForm((c) => ({ ...c, pricingModel: model, ...(model === 'free' ? { price: '', originalPrice: '' } : {}) }))} /><span className="capitalize">{model}</span></label>)}</div></div>
      {form.pricingModel === 'paid' && <div className="grid gap-4 sm:grid-cols-2"><label><span className={labelClass}>Current Price *</span><input type="number" min="0.01" step="0.01" max="9999999999.99" value={form.price} onChange={(e) => setForm((c) => ({ ...c, price: e.target.value }))} className={`${inputClass} w-full`} /></label><label><span className={labelClass}>Original Price</span><input type="number" min="0.01" step="0.01" max="9999999999.99" value={form.originalPrice} onChange={(e) => setForm((c) => ({ ...c, originalPrice: e.target.value }))} className={`${inputClass} w-full`} /></label></div>}
      <label className="block"><span className={labelClass}>Course Level</span><select value={form.level} onChange={(e) => setForm((c) => ({ ...c, level: e.target.value }))} className={`${inputClass} w-full`}><option value="all">All Levels</option><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="expert">Expert</option></select></label>
      <div><div className="mb-3 flex items-center justify-between"><span className={labelClass}>Categories</span><button type="button" onClick={() => setCategoryDrawer(true)} className={`${secondaryClass} px-3 py-2`}>+ Add</button></div><input value={categorySearch} onChange={(e) => setCategorySearch(e.target.value)} placeholder="Search categories..." className={`${inputClass} mb-3 w-full`} /><div className="grid max-h-52 gap-2 overflow-y-auto rounded-[5px] border border-[var(--border)] p-3">{categories.length ? categories.map((category) => <label key={category.id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.categoryIds.includes(Number(category.id))} onChange={() => toggleCategory(Number(category.id))} />{category.name}</label>) : <p className="text-sm text-[var(--muted)]">No categories created yet.</p>}</div></div>
    </div>
    <div className="space-y-6">
      <div className="brand-card p-5"><span className={labelClass}>Visibility</span>{['public', 'private'].map((visibility) => <label key={visibility} className="mb-2 flex items-center gap-2"><input type="radio" checked={form.visibility === visibility} onChange={() => setForm((c) => ({ ...c, visibility }))} /><span className="capitalize">{visibility}</span></label>)}</div>
      <div className="brand-card p-5">
        <h2 className={labelClass}>Course Thumbnail</h2>
        <div className="overflow-hidden rounded-lg border border-dashed border-[var(--border)] bg-[var(--surface-raised)]">
          {form.featureImagePreview ? <CourseImage src={form.featureImagePreview} alt="Course thumbnail preview" className="aspect-video w-full object-contain" /> : <div className="grid aspect-video place-items-center px-4 text-center text-sm text-[var(--muted)]"><div><svg viewBox="0 0 24 24" className="mx-auto mb-3 h-9 w-9" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="8" cy="8" r="1.5" /><path d="m3 17 5-5 4 4 3-3 6 6" /></svg>Upload a thumbnail for this course</div></div>}
        </div>
        <input ref={thumbnailInput} type="file" accept="image/jpeg,image/png,image/gif,image/webp" aria-label="Upload course thumbnail" aria-describedby="thumbnail-help" onChange={chooseFeatureImage} className="hidden" />
        <button type="button" onClick={() => thumbnailInput.current?.click()} className={`${primaryClass} mt-4 w-full`}>{form.featureImagePreview ? 'Change Thumbnail' : 'Upload Thumbnail'}</button>
        {form.featureImageName && <div className="mt-3 flex items-center justify-between gap-2 text-xs text-[var(--muted)]"><span className="truncate" title={form.featureImageName}>{form.featureImageName}</span><button type="button" onClick={() => setForm((c) => ({ ...c, featureImage: null, featureImagePreview: '', featureImageName: '', clearImage: true }))} className="font-bold text-[var(--danger)]">Remove</button></div>}
        <p id="thumbnail-help" className="mt-3 text-xs leading-5 text-[var(--muted)]">JPG, PNG, GIF or WebP. Maximum 5 MB. Save or publish the course to upload your thumbnail.</p>
      </div>
      <div className="brand-card p-5"><span className={labelClass}>Intro Video</span><input type="file" accept="video/mp4,video/webm,video/ogg" onChange={chooseIntroVideo} className="w-full text-sm text-[var(--muted)]" />{form.introVideoName && <div className="mt-3 flex items-center justify-between gap-2 text-xs text-[var(--muted)]"><span className="truncate">{form.introVideoName}</span><button type="button" onClick={() => setForm((c) => ({ ...c, introVideo: null, introVideoName: '', clearVideo: true }))} className="font-bold text-[var(--danger)]">Remove</button></div>}<label className="mt-4 block"><span className={labelClass}>Or add from URL</span><input type="url" value={form.introVideoUrl} onChange={(e) => setForm((c) => ({ ...c, introVideoUrl: e.target.value }))} placeholder="https://..." className={`${inputClass} w-full`} /></label><p className="mt-2 text-xs text-[var(--muted)]">MP4, WebM or OGG. Maximum 25 MB.</p></div>
    </div>
  </div>;
}

function CurriculumStep({ form, setForm, addTopic, removeTopic, updateTopic, removeItem, openLesson, openQuiz }) {
  return <div><div className="mb-5 flex items-center justify-between"><div><h2 className="text-2xl font-bold text-[var(--heading)]">Curriculum</h2><p className="text-sm text-[var(--muted)]">Create ordered topics, lessons and quizzes.</p></div><button type="button" onClick={addTopic} className={primaryClass}>+ Add Topic</button></div>{form.topics.length === 0 ? <div className="brand-card flex min-h-64 flex-col items-center justify-center text-center"><h3 className="text-lg font-bold text-[var(--heading)]">No topics yet</h3><p className="mt-1 text-sm text-[var(--muted)]">Add a topic, then add lessons or quizzes inside it.</p></div> : <div className="space-y-4">{form.topics.map((topic, topicIndex) => <div key={topicIndex} className="brand-card p-5"><div className="flex gap-3"><input value={topic.title} onChange={(e) => updateTopic(topicIndex, (current) => ({ ...current, title: e.target.value }))} placeholder="Topic title" maxLength={220} className={`${inputClass} flex-1`} /><button type="button" onClick={() => removeTopic(topicIndex)} className={`${secondaryClass} px-3 text-[var(--danger)]`}>Remove</button></div><div className="mt-4 space-y-2">{topic.items.map((item, itemIndex) => <div key={itemIndex} className="flex flex-col gap-2 rounded-[5px] border border-[var(--border)] bg-[var(--surface-raised)] p-3 sm:flex-row sm:items-center"><span className="text-xs font-bold uppercase text-[var(--accent-text)]">{item.type}</span><input value={item.title} onChange={(e) => updateTopic(topicIndex, (current) => ({ ...current, items: current.items.map((value, index) => index === itemIndex ? { ...value, title: e.target.value } : value) }))} placeholder={`${item.type === 'quiz' ? 'Quiz' : 'Lesson'} title`} className={`${inputClass} flex-1 py-2`} />{item.type === 'quiz' && <button type="button" onClick={() => openQuiz(topicIndex, itemIndex)} className={`${secondaryClass} px-3 py-2`}>Questions ({item.questions?.length || 0})</button>}{item.type === 'lesson' && <button type="button" onClick={() => openLesson(topicIndex, itemIndex)} className={`${secondaryClass} px-3 py-2`}>Content</button>}<button type="button" onClick={() => removeItem(topicIndex, itemIndex)} className={`${secondaryClass} px-3 py-2 text-[var(--danger)]`}>×</button></div>)}</div><div className="mt-4 flex gap-2 border-t border-[var(--border)] pt-4"><button type="button" onClick={() => openLesson(topicIndex)} className={secondaryClass}>+ Lesson</button><button type="button" onClick={() => openQuiz(topicIndex)} className={secondaryClass}>+ Quiz</button></div></div>)}</div>}</div>;
}

function AdditionalStep({ form, setForm, totalMinutes }) {
  const fields = [['whatLearn', 'What Will I Learn?', 'One outcome per line'], ['targetAudience', 'Target Audience', 'One audience type per line'], ['materials', 'Materials Included', 'One material per line'], ['requirements', 'Requirements / Instructions', 'One requirement per line']];
  return <div className="grid gap-5 lg:grid-cols-2">{fields.map(([key, label, placeholder]) => <label key={key} className="brand-card block p-5"><span className={labelClass}>{label}</span><textarea rows={7} value={form[key]} onChange={(e) => setForm((c) => ({ ...c, [key]: e.target.value }))} placeholder={placeholder} className={`${inputClass} w-full resize-y`} /></label>)}<div className="brand-card p-5 lg:col-span-2"><span className={labelClass}>Total Course Duration</span><p className="text-2xl font-bold text-[var(--heading)]">{Math.floor(totalMinutes / 60)} hours {totalMinutes % 60} minutes</p><p className="mt-1 text-sm text-[var(--muted)]">Automatically calculated from all Lesson Duration values.</p></div></div>;
}

function CategoryDrawer({ value, setValue, error, saving, onSubmit, onClose }) {
  return <Drawer title="Create Category" onClose={onClose}><form onSubmit={onSubmit} className="flex flex-1 flex-col overflow-y-auto p-6">{error && <div className="mb-4 rounded-[5px] bg-[var(--danger-surface)] p-3 text-sm text-[var(--danger)]">{error}</div>}<label><span className={labelClass}>Categories *</span><input required maxLength={120} value={value.name} onChange={(e) => setValue((c) => ({ ...c, name: e.target.value }))} placeholder="Create Category" className={`${inputClass} w-full`} /></label><label className="mt-5"><span className={labelClass}>Description</span><textarea maxLength={500} rows={5} value={value.description} onChange={(e) => setValue((c) => ({ ...c, description: e.target.value }))} placeholder="Optional description of this category" className={`${inputClass} w-full`} /></label><button disabled={saving} className={`${primaryClass} mt-auto`}>{saving ? 'Saving...' : 'Create Category'}</button></form></Drawer>;
}

function LessonDrawer({ editor, setEditor, error, onSave, onClose }) {
  const lesson = editor.lesson;
  const setLesson = (updates) => setEditor((current) => ({ ...current, lesson: { ...current.lesson, ...updates } }));
  return <Drawer title={editor.itemIndex == null ? 'Add Lesson' : 'Edit Lesson'} onClose={onClose} wide><div className="flex-1 space-y-5 overflow-y-auto p-6">{error && <div className="rounded-[5px] bg-[var(--danger-surface)] p-3 text-sm text-[var(--danger)]">{error}</div>}<label className="block"><span className={labelClass}>Lesson Title *</span><input maxLength={220} value={lesson.title} onChange={(e) => setLesson({ title: e.target.value })} className={`${inputClass} w-full`} /></label><label className="block"><span className={labelClass}>Lesson Type</span><select value={lesson.lessonFormat} onChange={(e) => setLesson({ lessonFormat: e.target.value, content: '' })} className={`${inputClass} w-full`}><option value="youtube">YouTube Video</option><option value="text">Text Lesson</option></select></label>{lesson.lessonFormat === 'youtube' ? <label className="block"><span className={labelClass}>YouTube Link *</span><input value={lesson.content} onChange={(e) => setLesson({ content: e.target.value })} placeholder="https://youtube.com/..." className={`${inputClass} w-full`} /></label> : <label className="block"><span className={labelClass}>Lesson Text *</span><textarea rows={12} maxLength={200000} value={lesson.content} onChange={(e) => setLesson({ content: e.target.value })} className={`${inputClass} w-full`} /></label>}<label className="block"><span className={labelClass}>Lesson Duration (minutes) *</span><input type="number" min="1" max="10000" value={lesson.durationMinutes} onChange={(e) => setLesson({ durationMinutes: e.target.value })} className={`${inputClass} w-full`} /></label><label className="flex items-start gap-3"><input type="checkbox" checked={lesson.freePreview} onChange={(e) => setLesson({ freePreview: e.target.checked })} className="mt-1" /><span><strong className="block text-[var(--heading)]">Free Preview</strong><small className="text-[var(--muted)]">Visitors can open this lesson without enrolling or signing in.</small></span></label></div><div className="border-t border-[var(--border)] p-6"><button type="button" onClick={onSave} className={`${primaryClass} w-full`}>Save Lesson</button></div></Drawer>;
}

function EnrollmentDialog({ course, search, setSearch, students, loading, message, error, enrollingId, onSearch, onEnroll, onClose }) {
  return <div className="fixed inset-0 z-[90] grid place-items-center p-4"><button type="button" aria-label="Close enrollment" onClick={onClose} className="absolute inset-0 bg-black/55" /><section className="relative z-10 flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--surface-raised)] shadow-2xl"><div className="flex items-center justify-between border-b border-[var(--border)] p-5"><div><h2 className="text-2xl font-bold text-[var(--heading)]">Enroll students</h2><p className="text-sm text-[var(--muted)]">{course.title}</p></div><button type="button" onClick={onClose} className={`${secondaryClass} px-4`}>×</button></div><form onSubmit={onSearch} className="flex gap-2 border-b border-[var(--border)] p-5"><input value={search} maxLength={120} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, student ID, email or phone..." className={`${inputClass} flex-1`} /><button className={primaryClass}>Search</button></form><div className="overflow-y-auto p-5">{message && <div className="mb-4 rounded-[5px] bg-[var(--accent-text)]/10 p-3 text-sm text-[var(--accent-text)]">{message}</div>}{error && <div className="mb-4 rounded-[5px] bg-[var(--danger-surface)] p-3 text-sm text-[var(--danger)]">{error}</div>}{loading ? <p className="py-10 text-center text-[var(--muted)]">Loading students...</p> : students.length ? <div className="space-y-2">{students.map((student) => <div key={student.id} className="flex items-center gap-3 rounded-[5px] border border-[var(--border)] p-3"><span className="grid h-10 w-10 place-items-center rounded-full bg-[var(--accent-text)] font-bold text-white">{initials(student.name)}</span><div className="min-w-0 flex-1"><strong className="block truncate text-[var(--heading)]">{student.name}</strong><p className="truncate text-xs text-[var(--muted)]">{student.studentId || 'No Student ID'} · {student.email}</p></div><button type="button" disabled={student.enrolled || enrollingId === student.id} onClick={() => onEnroll(student.id)} className={primaryClass}>{student.enrolled ? 'Enrolled' : enrollingId === student.id ? 'Enrolling...' : 'Enroll'}</button></div>)}</div> : <p className="py-10 text-center text-[var(--muted)]">No eligible students found.</p>}</div></section></div>;
}
