import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { api } from '../services/api.js';

const button = 'inline-flex items-center justify-center gap-2 rounded-[5px] border border-[var(--border)] px-4 py-2.5 text-xs font-bold text-[var(--heading)] transition hover:bg-[var(--surface)] disabled:cursor-not-allowed disabled:opacity-40';
const primary = 'inline-flex items-center justify-center gap-2 rounded-[5px] bg-[var(--primary-button-bg)] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[var(--solid-hover-bg)] disabled:cursor-not-allowed disabled:opacity-40';
export function youtubeEmbed(value) {
  try {
    const url = new URL(value);
    if (!['https:','http:'].includes(url.protocol)) return null;
    let id;
    if (url.hostname === 'youtu.be') id=url.pathname.slice(1);
    else if (['youtube.com','www.youtube.com','m.youtube.com'].includes(url.hostname)) id=url.searchParams.get('v') || url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1];
    return /^[A-Za-z0-9_-]{11}$/.test(id || '') ? 'https://www.youtube-nocookie.com/embed/' + id : null;
  } catch { return null; }
}
function ItemIcon({ quiz, done }) {
  return <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[var(--surface)] text-[var(--accent-text)]" aria-hidden="true">{quiz ? '?' : <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{done ? <path d="m5 12 4 4L19 6" /> : <><circle cx="12" cy="12" r="9" /><path d="m10 8 6 4-6 4V8Z" /></>}</svg>}</span>;
}
export default function CoursePlayerPage() {
  const {slug}=useParams();
  return <Player key={slug} slug={slug} />;
}
function Player({slug}) {
  const portal = useLocation().pathname.startsWith('/student/') ? '/student' : '/admin';
  const [course,setCourse]=useState(null);
  const [selected,setSelected]=useState(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [actionError,setActionError]=useState('');
  const [retry,setRetry]=useState(0);
  const [busy,setBusy]=useState(false);
  const [answers,setAnswers]=useState({});
  const [result,setResult]=useState(null);
  useEffect(()=>{
    const controller=new AbortController();setLoading(true);setError('');
    api.getLearningCourse(slug,controller.signal).then(({course})=>{
      if(controller.signal.aborted)return;
      setCourse(course);const items=course.topics.flatMap(topic=>topic.items);
      setSelected((items.find(item=>item.type==='lesson'&&!item.completed)||items[0])?.id || null);
    }).catch(reason=>{if(!controller.signal.aborted)setError(reason.message);}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return ()=>controller.abort();
  },[slug,retry]);
  const items=course?.topics.flatMap(topic=>topic.items)||[];
  const index=items.findIndex(item=>item.id===selected);
  const item=items[index];
  const lessons=items.filter(item=>item.type==='lesson');
  const completed=lessons.filter(item=>item.completed).length;
  const percent=lessons.length?Math.round(completed/lessons.length*100):0;
  function choose(id){setSelected(id);setAnswers({});setResult(null);setActionError('');}
  async function complete(){
    if(!item||busy)return;
    setBusy(true);setActionError('');
    try {
      await api.completeLesson(slug,item.id);
      setCourse(current=>({...current,topics:current.topics.map(topic=>({...topic,items:topic.items.map(value=>value.id===item.id?{...value,completed:true}:value)}))}));
      if(items[index+1])choose(items[index+1].id);
    }catch(reason){setActionError(reason.message);}finally{setBusy(false);}
  }
  async function submit(event){event.preventDefault();setBusy(true);setActionError('');try{setResult(await api.submitQuiz(slug,item.id,item.questions.map((_,i)=>answers[i])));}catch(reason){setActionError(reason.message);}finally{setBusy(false);}}
  return <section>
    <div className="flex flex-wrap items-start gap-4"><Link to={portal + '/my-courses'} className={button}>← My Courses</Link>{course&&<div><p className="text-[11px] font-bold capitalize text-[var(--accent-text)]">{course.level==='all'?'All levels':course.level}</p><h1 className="mt-1 text-2xl font-bold text-[var(--heading)] sm:text-3xl">{course.title}</h1><p className="mt-2 text-xs text-[var(--muted)]" aria-live="polite">{completed} of {lessons.length} lessons completed</p></div>}</div>
    {loading&&<p role="status" className="py-10">Loading course…</p>}
    {error&&<p role="alert" className="py-10 text-[var(--danger)]">{error}<button type="button" className="ml-4 underline" onClick={()=>setRetry(value=>value+1)}>Try again</button></p>}
    {!loading&&!error&&course&&<><div className="mb-6 mt-5"><p className="mb-1 text-right text-[11px] font-bold text-[var(--muted)]">{percent}% complete</p><div role="progressbar" aria-label="Course progress" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="h-1.5 overflow-hidden rounded-full bg-[var(--border)]"><div className="h-full bg-[var(--accent-text)] transition-[width]" style={{width:percent+'%'}} /></div></div>
      <div className="grid items-start gap-5 xl:grid-cols-[340px_minmax(0,1fr)]">
        <aside aria-label="Course content" className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-raised)]"><h2 className="border-b border-[var(--border)] p-5 text-lg font-bold text-[var(--heading)]">Course Content</h2>{course.topics.map(topic=><details key={topic.id} open className="border-b border-[var(--border)] last:border-0"><summary className="cursor-pointer p-4 text-sm font-bold text-[var(--heading)]">{topic.title.replace(/^\s*\d+[.)]\s+/,'')}<span className="mt-1 block text-xs font-normal text-[var(--muted)]">{topic.items.length} items</span></summary><ul className="space-y-1 px-2 pb-3">{topic.items.map(value=><li key={value.id}><button type="button" disabled={busy} onClick={()=>choose(value.id)} aria-current={value.id===selected?'step':undefined} className={'flex w-full items-center gap-2 rounded-[5px] p-2 text-left text-xs '+(value.id===selected?'bg-[var(--accent-text)]/10 font-bold text-[var(--accent-text)]':'text-[var(--body)] hover:bg-[var(--surface)]')}><ItemIcon quiz={value.type==='quiz'} done={value.completed}/><span className="flex-1">{value.title}</span><span className="text-[10px] text-[var(--muted)]">{value.type==='quiz'?'Quiz':value.durationMinutes?value.durationMinutes+'m':''}</span></button></li>)}</ul></details>)}</aside>
        {item?<article className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] shadow-sm"><header className="flex items-center gap-3 border-b border-[var(--border)] p-5"><ItemIcon quiz={item.type==='quiz'} done={item.completed}/><div><p className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-text)]">{item.type}</p><h2 className="mt-1 text-xl font-bold text-[var(--heading)]">{item.title}</h2>{item.durationMinutes>0&&<p className="mt-1 text-xs text-[var(--muted)]">{item.durationMinutes} minutes</p>}</div></header>
          {item.type==='lesson'?(item.format==='youtube'&&youtubeEmbed(item.content)?<iframe key={item.id} src={youtubeEmbed(item.content)} title={item.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className="aspect-video w-full border-0"/>:<div className="min-h-64 whitespace-pre-wrap p-6 text-sm leading-8 text-[var(--body)] sm:p-8">{item.content||'Lesson content is not available yet.'}</div>):<form onSubmit={submit} className="space-y-6 p-6">{item.questions.length?item.questions.map((question,q)=><fieldset key={q}><legend className="mb-3 text-sm font-bold text-[var(--heading)]">{q+1}. {question.text}</legend>{question.options.map((option,o)=><label key={o} className="mb-2 flex cursor-pointer items-center gap-3 rounded-[5px] border border-[var(--border)] p-3 text-sm"><input required type="radio" name={'question-'+q} checked={answers[q]===o} onChange={()=>{setAnswers(current=>({...current,[q]:o}));setResult(null);}}/>{option}</label>)}</fieldset>):<p className="text-sm text-[var(--muted)]">This quiz has no questions yet.</p>}{item.questions.length>0&&<button type="submit" disabled={busy} className={primary}>{busy?'Checking…':'Submit Answers'}</button>}{result&&<p role="status" className="font-bold text-[var(--accent-text)]">Score: {result.correct} / {result.total}</p>}</form>}
          {actionError&&<p role="alert" className="px-5 py-3 text-sm text-[var(--danger)]">{actionError}</p>}
          <footer className="flex flex-wrap justify-between gap-3 border-t border-[var(--border)] p-4"><button type="button" disabled={index<=0||busy} onClick={()=>choose(items[index-1].id)} className={button}>← Previous Lesson</button>{item.type==='lesson'?<button type="button" disabled={busy||!item.content} onClick={complete} className={primary}>{busy?'Saving…':index===items.length-1?'Complete Lesson':'Complete & Next →'}</button>:<button type="button" disabled={busy||!items[index+1]} onClick={()=>choose(items[index+1].id)} className={primary}>Next Lesson →</button>}</footer>
        </article>:<p className="p-8 text-[var(--muted)]">No lessons are available yet.</p>}
      </div>
    </>}
  </section>;
}
