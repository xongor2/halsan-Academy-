import OrderConfirmation from './OrderConfirmation.jsx';
import CreateOrder from './CreateOrder.jsx';
import ActionsMenu from './ActionsMenu.jsx';
import CourseImage from './CourseImage.jsx';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { api } from '../services/api.js';

export default function LearningPage({ mode = 'courses' }) {
  return <LearningContent key={mode} mode={mode} />;
}

function LearningContent({ mode }) {
  const portal = useLocation().pathname.startsWith('/student/') ? '/student' : '/admin';
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [busyId,setBusyId]=useState(null);
  const [message,setMessage]=useState('');
  const [pendingAction,setPendingAction]=useState(null);
  async function changeStatus(order,status){
    setBusyId(order.id);setMessage('');
    try{const result=await api.updateOrderStatus(order.id,status);setMessage(result.message);setRetry(value=>value+1);}catch(reason){throw reason;}finally{setBusyId(null);}
  }
  const courses = mode === 'courses';
  const personal = mode === 'my-orders';
  useEffect(() => {
    const controller = new AbortController(); setLoading(true); setError('');
    (courses ? api.getMyCourses(controller.signal) : api.getOrders(personal, controller.signal))
      .then(result => { if (!controller.signal.aborted) setData(courses ? result.courses : result.orders); })
      .catch(reason => { if (!controller.signal.aborted) setError(reason.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [mode, retry, courses, personal]);
  return <section>{pendingAction && <OrderConfirmation action={pendingAction} onClose={()=>setPendingAction(null)} onConfirm={changeStatus} />}{!courses && !personal && <CreateOrder onCreated={message=>{setMessage(message);setRetry(value=>value+1);}} />}{courses && <p className="mb-3 text-xs font-bold uppercase tracking-widest text-[var(--accent-text)]">Individual courses</p>}<h1 className="text-3xl font-bold text-[var(--heading)]">{courses ? 'My Courses' : personal ? 'My Orders' : 'Orders'}</h1><p className="mt-2 text-sm text-[var(--muted)]">{courses ? 'Courses assigned to your account by halsan Academy.' : 'Course orders and payment status.'}</p>
    {message && <p role="status" className="mt-5 text-sm text-[var(--heading)]">{message}</p>}
    {loading && <p role="status" className="py-10">Loading…</p>}
    {error && <p role="alert" className="py-8 text-[var(--danger)]">{error}<button type="button" className="ml-4 underline" onClick={() => setRetry(value => value + 1)}>Try again</button></p>}
    {!loading && !error && (data.length ? courses ? <ul className="mt-7 grid gap-6 md:grid-cols-2 2xl:grid-cols-3">{data.map(course => <li key={course.id}>
      <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-raised)] shadow-sm transition-shadow hover:shadow-lg">
        <CourseImage src={course.imageUrl} alt={course.title} className="aspect-[2.5/1] w-full object-cover" />
        <div className="flex flex-1 flex-col p-5 sm:p-6">
          <span className="self-start rounded-full bg-[var(--accent-text)]/10 px-2.5 py-1 text-[11px] font-bold capitalize text-[var(--accent-text)]">{course.level === 'all' ? 'All levels' : course.level}</span>
          <h2 className="mt-3 text-xl font-bold leading-7 text-[var(--heading)]">{course.title}</h2>
          <p className="mt-3 line-clamp-3 text-sm leading-6 text-[var(--muted)]">{course.description}</p>
          <div className="mt-auto pt-5"><div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
            <div className="flex items-center gap-3 text-xs text-[var(--muted)]"><span className="inline-flex items-center gap-1.5"><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1Zm0 0v15" /></svg>{course.lessons} lessons</span><span className="inline-flex items-center gap-1.5"><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 6v6l4 2" /></svg>{Math.floor(Number(course.totalMinutes || 0)/60)}h {Number(course.totalMinutes || 0)%60}m</span></div>
            {Boolean(course.locked) ? <span className="rounded-[5px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-xs font-bold text-[var(--muted)]" aria-disabled="true">{course.orderStatus === 'cancelled' ? 'Cancelled' : 'Pending payment - Locked'}</span> : <Link to={portal + '/my-courses/' + encodeURIComponent(course.slug)} className="rounded-[5px] bg-[var(--primary-button-bg)] px-3 py-2.5 text-xs font-bold text-white transition hover:bg-[var(--solid-hover-bg)] focus-visible:outline-2 focus-visible:outline-offset-2">Start Learning</Link> }
          </div></div>
        </div>
      </article>
    </li>)}</ul> : <div className="mt-8 overflow-x-auto rounded-xl border border-[var(--border)]"><table className="w-full text-left text-sm"><thead className="bg-[var(--surface)] text-[var(--heading)]"><tr>{['Order','Course',...(!personal ? ['Customer'] : []),'Amount','Payment status','Date',...(!personal?['Actions']:[])].map(title => <th key={title} className="p-4">{title}</th>)}</tr></thead><tbody>{data.map(order => <tr key={order.id} className="border-t border-[var(--border)]"><td className="p-4 font-bold">#{String(order.id).padStart(6,'0')}</td><td className="p-4">{order.courseTitle}</td>{!personal && <td className="p-4">{order.customerName}<span className="block text-xs text-[var(--muted)]">{order.customerEmail}</span></td>}<td className="p-4">{new Intl.NumberFormat('en-US',{style:'currency',currency:order.currency}).format(order.amount)}</td><td className="p-4"><span className="rounded-md bg-[var(--surface)] px-2 py-1">{order.status === 'completed' ? 'Completed' : order.status === 'cancelled' ? 'Cancelled' : 'Pending payment'}</span></td><td className="whitespace-nowrap p-4">{new Date(order.createdAt).toLocaleString()}</td>{!personal&&<td className="p-4"><ActionsMenu label={'Actions for order '+order.id}><button type="button" disabled={busyId!==null||order.status==='completed'} onClick={()=>setPendingAction({order,status:'completed'})}>Complete</button><button type="button" disabled={busyId!==null||order.status==='pending_payment'} onClick={()=>setPendingAction({order,status:'pending_payment'})}>Set to pending</button><button type="button" disabled={busyId!==null||order.status==='cancelled'} onClick={()=>setPendingAction({order,status:'cancelled'})}>Cancel</button></ActionsMenu></td>}</tr>)}</tbody></table></div> : <p className="mt-8 rounded-xl border border-[var(--border)] p-8 text-center text-[var(--muted)]">{courses ? 'No enrolled courses yet.' : 'No orders yet.'} <Link to="/courses" className="font-bold underline">Browse courses</Link></p>)}
  </section>;
}
