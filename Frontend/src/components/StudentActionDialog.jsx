import { useEffect, useRef, useState } from 'react';
import { api } from '../services/api.js';

export default function StudentActionDialog({ student, mode, onClose, onSaved }) {
  const dialog = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const deleting = mode === 'delete';
  useEffect(() => { if (!dialog.current.open) dialog.current.showModal(); }, []);
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    setBusy(true); setError('');
    try {
      const result = deleting ? await api.deleteStudent(student.id) : await api.updateStudent(student.id, { name: form.get('name'), email: form.get('email') });
      onSaved(result.message);
    } catch (error) { setError(error.message); setBusy(false); }
  }
  return <dialog ref={dialog} aria-labelledby="student-action-title" onCancel={event => { if (busy) event.preventDefault(); else onClose(); }} className="m-auto w-[calc(100%-32px)] max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--surface-raised)] p-6 text-[var(--body)] shadow-xl backdrop:bg-black/50">
    <form onSubmit={submit}><h2 id="student-action-title" className="text-2xl font-bold text-[var(--heading)]">{deleting ? 'Delete student' : 'Edit student'}</h2>
      {deleting ? <p className="mt-4 text-sm leading-6 text-[var(--muted)]">Delete <strong>{student.name}</strong>? This permanently removes their account, course enrollments and progress. This cannot be undone.</p> : <div className="mt-6 space-y-5"><label className="block font-bold">Full name<input name="name" required maxLength={100} defaultValue={student.name} autoFocus className="brand-input mt-2 px-4 py-3 font-normal" /></label><label className="block font-bold">Email address<input name="email" type="email" required maxLength={255} defaultValue={student.email} className="brand-input mt-2 px-4 py-3 font-normal" /></label><p className="text-sm text-[var(--muted)]">Role: Student. Changing the email signs out existing sessions.</p></div>}
      {error && <p role="alert" className="mt-4 text-sm text-[var(--danger)]">{error}</p>}
      <div className="mt-6 flex justify-end gap-3"><button type="button" autoFocus={deleting} disabled={busy} onClick={onClose} className="rounded-lg border border-[var(--border)] px-5 py-3 font-bold hover:bg-[var(--surface)]">Cancel</button><button type="submit" disabled={busy} className={deleting ? 'rounded-lg border border-[var(--danger)] bg-[var(--danger-surface)] px-5 py-3 font-bold text-[var(--danger)] hover:brightness-95 disabled:opacity-50' : 'dark-role-button rounded-lg bg-[var(--primary-button-bg)] px-5 py-3 font-bold text-white hover:bg-[var(--sidebar-active-hover)] active:bg-[var(--primary-button-active)] disabled:opacity-50'}>{busy ? 'Saving…' : deleting ? 'Delete student' : 'Save changes'}</button></div>
    </form>
  </dialog>;
}
