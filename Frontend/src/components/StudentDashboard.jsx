import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../services/api.js';

export default function StudentDashboard({ account }) {
  const [data,setData]=useState(null);
  const [error,setError]=useState('');
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();setError('');setData(null);
    api.getStudentDashboard(controller.signal).then(result=>{if(!controller.signal.aborted)setData(result);}).catch(reason=>{if(!controller.signal.aborted)setError(reason.message);});
    return ()=>controller.abort();
  },[account.id,retry]);
  const courses=data?.courses||[];
  const completed=courses.filter(course=>Number(course.lessons)>0&&Number(course.completed)===Number(course.lessons)).length;
  const lessonCount=courses.reduce((total,course)=>total+Number(course.completed),0);
  const totalLessons=courses.reduce((total,course)=>total+Number(course.lessons),0);
  return <section>
    <p className="text-xs font-bold uppercase tracking-widest text-[var(--accent-text)]">Student dashboard</p>
    <h1 className="mt-3 text-3xl font-bold text-[var(--heading)]">Welcome back, {account.name}</h1>
    <p className="mt-2 text-sm text-[var(--muted)]">Track your courses and continue your learning.</p>
    {error&&<p role="alert" className="mt-8 text-[var(--danger)]">{error}<button type="button" className="ml-4 underline" onClick={()=>setRetry(value=>value+1)}>Try again</button></p>}
    {!data&&!error&&<p role="status" className="py-10">Loading your dashboard…</p>}
    {data&&<>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[['Enrolled courses',courses.length],['In progress',courses.length-completed],['Completed courses',completed],['Lessons completed',lessonCount]].map(([label,value])=><div key={label} className="brand-card p-5"><p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">{label}</p><p className="mt-3 text-3xl font-bold text-[var(--heading)]">{value}</p></div>)}</div>
      <div className="mt-8 grid items-start gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-5 sm:p-6"><div className="flex items-center justify-between gap-4"><h2 className="text-xl font-bold text-[var(--heading)]">My learning</h2><Link to="/student/my-courses" className="text-xs font-bold text-[var(--accent-text)]">View all →</Link></div>
          <p className="mt-2 text-xs text-[var(--muted)]">{lessonCount} of {totalLessons} lessons completed</p>
          {courses.length?<ul className="mt-5 divide-y divide-[var(--border)]">{courses.map(course=>{const percent=Number(course.lessons)?Math.round(Number(course.completed)/Number(course.lessons)*100):0;return <li key={course.id} className="py-5"><div className="flex items-start justify-between gap-3"><h3 className="font-bold text-[var(--heading)]">{course.title}</h3><span className="text-xs text-[var(--muted)]">{percent}%</span></div><div role="progressbar" aria-label={course.title+' progress'} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="my-3 h-1.5 overflow-hidden rounded-full bg-[var(--border)]"><div className="h-full bg-[var(--accent-text)]" style={{width:percent+'%'}}/></div><div className="flex items-center justify-between gap-3"><span className="text-xs text-[var(--muted)]">{course.completed} / {course.lessons} lessons</span><Link to={'/student/my-courses/'+encodeURIComponent(course.slug)} className="rounded-[5px] bg-[var(--primary-button-bg)] px-3 py-2 text-xs font-bold text-white hover:bg-[var(--solid-hover-bg)]">{percent===100?'Review course':'Continue learning'}</Link></div></li>;})}</ul>:<p className="py-10 text-sm text-[var(--muted)]">You have not enrolled in any courses yet. <Link to="/courses" className="font-bold underline">Explore courses</Link></p>}
        </section>
        <div className="space-y-6"><section className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-6"><h2 className="text-xl font-bold text-[var(--heading)]">My profile</h2><dl className="mt-5 space-y-3 text-sm">{[['Name',account.name],['Email',account.email],['Role',account.role]].map(([label,value])=><div key={label}><dt className="text-xs text-[var(--muted)]">{label}</dt><dd className="mt-1 break-words text-[var(--heading)]">{value}</dd></div>)}</dl><Link to="/student/profile" className="mt-5 inline-block text-xs font-bold text-[var(--accent-text)]">View profile →</Link></section>
          <section className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-6"><div className="flex items-center justify-between gap-3"><h2 className="text-xl font-bold text-[var(--heading)]">Recent orders</h2><Link to="/student/my-orders" className="text-xs font-bold text-[var(--accent-text)]">View all →</Link></div>{data.orders.length?<ul className="mt-4 divide-y divide-[var(--border)]">{data.orders.map(order=><li key={order.id} className="py-3"><p className="text-sm font-bold text-[var(--heading)]">{order.courseTitle}</p><p className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-[var(--muted)]"><span>#{String(order.id).padStart(6,'0')} · {new Intl.NumberFormat('en-US',{style:'currency',currency:order.currency}).format(order.amount)}</span><span>{order.status==='completed'?'Completed':'Pending payment'}</span></p></li>)}</ul>:<p className="mt-5 text-sm text-[var(--muted)]">No orders yet.</p>}</section>
        </div>
      </div>
    </>}
  </section>;
}
