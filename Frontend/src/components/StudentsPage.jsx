import ActionsMenu from './ActionsMenu.jsx';
import { useEffect, useState } from 'react';
import StudentActionDialog from './StudentActionDialog.jsx';
import { api } from '../services/api.js';

export default function StudentsPage() {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ students: [], total: 0, page: 1, totalPages: 1, pageSize: 50 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [action, setAction] = useState(null);
  const [message, setMessage] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setLoading(true); setError('');
    api.getStudents(page, query.trim(), controller.signal).then(result => { if (active) { setData(result); if (result.page !== page) setPage(result.page); } })
      .catch(error => { if (active && error.name !== 'AbortError') setError(error.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; controller.abort(); };
  }, [page, query, retry]);
  const first = data.total ? (data.page - 1) * data.pageSize + 1 : 0;
  const last = Math.min(data.page * data.pageSize, data.total);
  const navButton = 'rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-bold text-[var(--heading)] hover:bg-[var(--surface)] disabled:cursor-not-allowed disabled:opacity-40';
  return <section>
    <h1 className="text-3xl font-bold text-[var(--heading)] sm:text-4xl">Students</h1>
    <p className="mt-2 text-sm text-[var(--muted)]">Registered users whose current role is Student.</p>
    {message && <p role="status" className="mt-5 text-sm text-[var(--accent-text)]">{message}</p>}
    <div className="mt-8 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-raised)]">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] p-5"><label className="block w-full max-w-md text-sm font-bold text-[var(--heading)]">Search students<input type="search" value={query} maxLength={100} onChange={event => { setQuery(event.target.value); setPage(1); }} placeholder="Search by name or email" className="brand-input mt-2 px-4 py-3 font-normal" /></label><p className="text-sm text-[var(--muted)]" aria-live="polite">{!loading && !error && `${data.total} ${data.total === 1 ? 'student' : 'students'}`}</p></div>
      {error && <div role="alert" className="m-5 rounded-lg border border-[var(--danger)] p-4 text-sm text-[var(--danger)]">{error}<button type="button" onClick={() => setRetry(current => current + 1)} className="ml-4 font-bold underline">Try again</button></div>}
      <div className="overflow-x-auto"><table className="w-full text-left text-sm" aria-busy={loading}><thead className="bg-[var(--surface)] text-[var(--heading)]"><tr>{['Name','Email','Role','Status','Registered','Action'].map(title => <th key={title} scope="col" className="px-5 py-4 font-bold">{title}</th>)}</tr></thead><tbody>
        {loading ? <tr><td colSpan="6" className="p-10 text-center text-[var(--muted)]" role="status">Loading students…</td></tr> : !error && data.students.length ? data.students.map(student => <tr key={student.id} className="border-t border-[var(--border)]"><td className="px-5 py-5 font-bold text-[var(--heading)]">{student.name}</td><td className="px-5 py-5 text-[var(--muted)]">{student.email}</td><td className="px-5 py-5">{student.role}</td><td className="px-5 py-5"><span className="whitespace-nowrap rounded-md bg-[var(--accent-text)]/10 px-2 py-1 text-xs font-bold text-[var(--accent-text)]">{student.password_setup_pending ? 'Invitation pending' : 'Active'}</span></td><td className="whitespace-nowrap px-5 py-5 text-[var(--muted)]">{new Date(student.created_at).toLocaleDateString('en', { year: 'numeric', month: 'short', day: 'numeric' })}</td><td className="px-5 py-5"><ActionsMenu label={'Actions for ' + student.name}><button onClick={() => setAction({ student, mode: 'edit' })}>Edit</button><button onClick={() => setAction({ student, mode: 'delete' })}>Delete</button></ActionsMenu></td></tr>) : !error && <tr><td colSpan="6" className="p-10 text-center text-[var(--muted)]">{query ? 'No matching students.' : 'No users with the Student role yet.'}</td></tr>}
      </tbody></table></div>
      {!loading && !error && <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] p-5"><p className="text-sm text-[var(--muted)]">Showing {first}–{last} of {data.total} · 50 per page</p>{data.totalPages > 1 && <nav aria-label="Student pagination" className="flex flex-wrap items-center gap-2"><button type="button" disabled={data.page === 1} onClick={() => setPage(1)} className={navButton}>First</button><button type="button" disabled={data.page === 1} onClick={() => setPage(current => current - 1)} className={navButton}>Previous</button><span className="px-2 text-sm text-[var(--muted)]" aria-live="polite">Page {data.page} of {data.totalPages}</span><button type="button" disabled={data.page === data.totalPages} onClick={() => setPage(current => current + 1)} className={navButton}>Next</button><button type="button" disabled={data.page === data.totalPages} onClick={() => setPage(data.totalPages)} className={navButton}>Last</button></nav>}</div>}
    </div>
    {action && <StudentActionDialog student={action.student} mode={action.mode} onClose={() => { setAction(null); }} onSaved={message => { setAction(null); setMessage(message); setRetry(current => current + 1); }} />}
  </section>;
}
