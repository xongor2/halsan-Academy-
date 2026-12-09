import { useEffect, useRef, useState } from 'react';
import { api } from '../services/api.js';

export default function NewUserForm({ onClose, onCreated }) {
  const dialog = useRef(null);
  const [roles, setRoles] = useState([]);
  const [emailConfigured, setEmailConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState('manual');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    dialog.current.showModal();
    api.userCreationOptions().then(data => { if (active) { setRoles(data.roles); setEmailConfigured(data.emailConfigured); } })
      .catch(error => { if (active) setError(error.message); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    const data = new FormData(event.currentTarget);
    if (mode === 'manual' && data.get('password') !== data.get('confirmPassword')) { setError('Passwords do not match.'); return; }
    setSaving(true); setError('');
    try {
      const result = await api.createAdmin({ firstName: data.get('firstName'), lastName: data.get('lastName'), email: data.get('email'), roleId: data.get('roleId'), passwordMode: mode, ...(mode === 'manual' ? { password: data.get('password') } : {}) });
      onCreated(result);
    } catch (error) { setError(error.message); setSaving(false); }
  }
  const field = 'brand-input mt-2 w-full px-4 py-3 font-normal';
  return <dialog ref={dialog} onCancel={event => { if (saving) event.preventDefault(); else onClose(); }} className="m-auto max-h-[90svh] w-[calc(100%-32px)] max-w-2xl overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface-raised)] p-6 text-[var(--body)] shadow-xl backdrop:bg-black/50">
    <form onSubmit={submit}>
      <h2 className="text-2xl font-bold text-[var(--heading)]">New user</h2><p className="mt-2 text-sm text-[var(--muted)]">Choose a role and how this user will set their password.</p>
      <div className="mt-6 grid gap-5 sm:grid-cols-2"><label className="font-bold">First name<input name="firstName" required maxLength={50} autoComplete="off" autoFocus className={field} /></label><label className="font-bold">Last name<input name="lastName" required maxLength={49} autoComplete="off" className={field} /></label></div>
      <label className="mt-5 block font-bold">Email address<input name="email" type="email" required maxLength={255} autoComplete="off" className={field} /></label>
      <label className="mt-5 block font-bold">Role<select name="roleId" required defaultValue="" disabled={loading} className={field}><option value="" disabled>{loading ? 'Loading roles…' : 'Select a role'}</option>{roles.map(role => <option key={role.id} value={role.id}>{role.name}</option>)}</select></label>
      {!loading && !roles.length && !error && <p className="mt-2 text-sm text-[var(--muted)]">Create a custom role in Roles first.</p>}
      <fieldset className="mt-6 rounded-lg border border-[var(--border)] p-4"><legend className="px-2 font-bold text-[var(--heading)]">Password setup</legend><div className="space-y-3"><label className="flex items-center gap-3"><input type="radio" name="passwordMode" value="manual" checked={mode === 'manual'} onChange={() => setMode('manual')} className="accent-[var(--primary-button-bg)]" />Set password now</label><label className="flex items-center gap-3"><input type="radio" name="passwordMode" value="invite" checked={mode === 'invite'} onChange={() => setMode('invite')} disabled={!emailConfigured} className="accent-[var(--primary-button-bg)]" />Email a password setup link</label></div>{!emailConfigured && !loading && <p className="mt-3 text-sm text-[var(--muted)]">Email invitations will be available once outgoing email is configured.</p>}</fieldset>
      {mode === 'manual' ? <div className="mt-5 grid gap-5 sm:grid-cols-2"><label className="font-bold">Password<input type="password" name="password" required minLength={8} maxLength={128} autoComplete="new-password" className={field} /><span className="mt-2 block text-xs font-normal text-[var(--muted)]">At least 8 characters with an uppercase letter, a number and a symbol.</span></label><label className="font-bold">Confirm password<input type="password" name="confirmPassword" required minLength={8} maxLength={128} autoComplete="new-password" className={field} /></label></div> : <p className="mt-4 text-sm text-[var(--muted)]">The user will receive a private link that expires after 24 hours. They can log in after choosing their password.</p>}
      {error && <p role="alert" className="mt-4 text-sm text-[var(--danger)]">{error}</p>}
      <div className="mt-6 flex justify-end gap-3"><button type="button" disabled={saving} onClick={onClose} className="rounded-lg border border-[var(--border)] px-5 py-3 font-bold hover:bg-[var(--surface)]">Cancel</button><button type="submit" disabled={saving || loading || !roles.length} className="dark-role-button rounded-lg bg-[var(--primary-button-bg)] px-5 py-3 font-bold text-white hover:bg-[var(--sidebar-active-hover)] disabled:opacity-50">{saving ? 'Creating…' : mode === 'invite' ? 'Create & Send Link' : 'Create User'}</button></div>
    </form>
  </dialog>;
}
