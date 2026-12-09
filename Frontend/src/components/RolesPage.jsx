import ActionsMenu from './ActionsMenu.jsx';
import { useEffect, useRef, useState } from 'react';
import { settingsApi } from '../services/settingsApi.js';

const base = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000/api' : '/api');
async function roleRequest(options = {}, id) {
  const response = await fetch(base + '/admin/roles' + (id ? '/' + id : ''), { ...options, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + sessionStorage.getItem('midnimo-session') } });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Unable to load roles.');
  return data;
}

export default function RolesPage() {
  const [roles, setRoles] = useState([]);
  const [sections, setSections] = useState([]);
  const [selected, setSelected] = useState([]);
  const [editingRole, setEditingRole] = useState(null);
  const [roleName, setRoleName] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [query, setQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [canCreate, setCanCreate] = useState(false);
  const dialog = useRef(null);
  useEffect(() => {
    let active = true;
    Promise.all([roleRequest(), settingsApi('/auth/me')]).then(([data, user]) => {
      if (active) { setRoles(data.roles); setSections(data.sections); setCanCreate(Boolean(user.is_system_admin)); }
    }).catch(error => { if (active) setError(error.message); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  async function save(event) {
    event.preventDefault();
    if (saving) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    setSaving(true); setFormError(''); setMessage('');
    try {
      await roleRequest({ method: editingRole ? 'PUT' : 'POST', body: JSON.stringify({ name: data.get('name'), pages: selected }) }, editingRole?.id);
      form.reset(); setSelected([]); dialog.current.close(); setMessage(editingRole ? 'Role updated successfully.' : 'Role created successfully.');
      const result = await roleRequest(); setRoles(result.roles);
    } catch (error) { setFormError(error.message); }
    finally { setSaving(false); }
  }
  function edit(role) {
    setEditingRole(role); setRoleName(role.name); setSelected(role.pages); setFormError(''); dialog.current.showModal();
  }
  async function remove(role) {
    if (!window.confirm(`Delete the role "${role.name}"? This cannot be undone.`)) return;
    setDeletingId(role.id); setError(''); setMessage('');
    try {
      await roleRequest({ method: 'DELETE' }, role.id);
      setRoles(current => current.filter(item => item.id !== role.id));
      setMessage('Role deleted successfully.');
    } catch (error) { setError(error.message); }
    finally { setDeletingId(null); }
  }
  const visible = roles.filter(role => (role.name).toLowerCase().includes(query.trim().toLowerCase()));
  const button = 'rounded-lg bg-[var(--primary-button-bg)] px-5 py-3 font-bold text-white transition hover:bg-[var(--sidebar-active-hover)] disabled:opacity-50 dark-role-button';
  return <section>
    <div className="flex flex-wrap items-end justify-between gap-5">
      <div><h1 className="text-3xl font-bold text-[var(--heading)] sm:text-4xl">Roles</h1><p className="mt-2 text-sm text-[var(--muted)]">View administrator roles and create new roles for your team.</p></div>
      <button type="button" disabled={!canCreate || loading} onClick={() => { setFormError(''); setEditingRole(null); setRoleName(''); setSelected([]); dialog.current.showModal(); }} className={button}>+ Add Role</button>
    </div>
    {error && <p role="alert" className="mt-6 rounded-lg border border-[var(--danger)] p-4 text-[var(--danger)]">{error}</p>}
    {message && <p role="status" className="mt-6 text-[var(--accent-text)]">{message}</p>}
    <div className="mt-8 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-raised)]">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] p-5"><label className="block w-full max-w-md text-sm font-bold text-[var(--heading)]">Search roles<input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search by role name" className="brand-input mt-2 px-4 py-3 font-normal" /></label><p className="text-sm text-[var(--muted)]">{visible.length} {visible.length === 1 ? 'role' : 'roles'}</p></div>
      <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-[var(--surface)] text-[var(--heading)]"><tr>{['Role','Page access','Users','Type','Created','Actions'].map(title => <th key={title} scope="col" className="px-5 py-4 font-bold">{title}</th>)}</tr></thead><tbody>
        {loading ? <tr><td colSpan="6" className="p-8 text-center" role="status">Loading roles…</td></tr> : visible.length ? visible.map(role => <tr key={role.id} className="border-t border-[var(--border)]"><td className="px-5 py-5 font-bold text-[var(--heading)]">{role.name}</td><td className="max-w-md px-5 py-5 text-[var(--muted)]">{role.is_system ? 'All pages' : role.pages.length + ' pages'}</td><td className="px-5 py-5">{role.user_count}</td><td className="px-5 py-5"><span className="rounded-md border border-[var(--border)] px-2 py-1 text-xs">{role.is_system ? 'System' : 'Custom'}</span></td><td className="whitespace-nowrap px-5 py-5 text-[var(--muted)]">{new Date(role.created_at).toLocaleDateString('en', { year: 'numeric', month: 'short', day: 'numeric' })}</td><td className="px-5 py-5"><ActionsMenu label={'Actions for ' + role.name}><button type="button" onClick={() => edit(role)} disabled={!canCreate || Boolean(role.is_system) || deletingId !== null} aria-label={'Edit ' + role.name} title={role.is_system ? 'System role is protected' : 'Edit role'} className="rounded-lg border border-[var(--border)] px-3 py-2 font-bold text-[var(--accent-text)] hover:bg-[var(--surface)] disabled:cursor-not-allowed disabled:opacity-40">Edit</button><button type="button" onClick={() => remove(role)} disabled={!canCreate || Boolean(role.is_system) || Number(role.user_count) > 0 || deletingId !== null} aria-label={'Delete ' + role.name} title={role.is_system ? 'System role is protected' : Number(role.user_count) > 0 ? 'Reassign users before deleting' : 'Delete role'} className="rounded-lg border border-[var(--border)] px-3 py-2 font-bold text-[var(--danger)] hover:bg-[var(--danger-surface)] disabled:cursor-not-allowed disabled:opacity-40">{deletingId === role.id ? 'Deleting…' : 'Delete'}</button></ActionsMenu></td></tr>) : <tr><td colSpan="6" className="p-10 text-center text-[var(--muted)]">{query ? 'No matching roles.' : error ? 'Roles could not be loaded.' : 'No roles yet. Create your first role.'}</td></tr>}
      </tbody></table></div>
    </div>
    <dialog ref={dialog} onCancel={event => { if (saving) event.preventDefault(); }} className="m-auto w-[calc(100%-32px)] max-w-2xl max-h-[90svh] overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface-raised)] p-6 text-[var(--body)] shadow-xl backdrop:bg-black/50">
      <form onSubmit={save}><h2 className="text-2xl font-bold text-[var(--heading)]">{editingRole ? 'Edit Role' : 'Add Role'}</h2><p className="mt-2 text-sm text-[var(--muted)]">Choose the pages this role can access. Unchecked pages stay restricted.</p>
        <label className="mt-6 block font-bold text-[var(--heading)]">Role name <span aria-hidden="true">*</span><input name="name" value={roleName} onChange={event => setRoleName(event.target.value)} required maxLength={50} autoFocus placeholder="e.g. Registrar" className="brand-input mt-2 px-4 py-3 font-normal" /></label>
        <div className="mt-6 flex items-center justify-between gap-3"><h3 className="font-bold text-[var(--heading)]">Page access <span className="text-sm font-normal text-[var(--muted)]">({selected.length} selected)</span></h3><button type="button" className="text-sm font-bold text-[var(--accent-text)] hover:underline" onClick={() => setSelected(selected.length === sections.flatMap(section => section.pages).length ? [] : sections.flatMap(section => section.pages.map(page => page[0])))}>{selected.length === sections.flatMap(section => section.pages).length ? 'Clear all' : 'Select all'}</button></div>
        <div className="mt-4 space-y-4">{sections.map(section => <fieldset key={section.title} className="rounded-lg border border-[var(--border)] p-4"><legend className="px-2 text-sm font-bold text-[var(--heading)]">{section.title}</legend><div className="grid gap-3 sm:grid-cols-2">{section.pages.map(([key, label]) => <label key={key} className="flex cursor-pointer items-center gap-3 text-sm"><input type="checkbox" checked={selected.includes(key)} onChange={event => setSelected(current => event.target.checked ? [...current,key] : current.filter(item => item !== key))} className="h-4 w-4 accent-[var(--primary-button-bg)]" />{label}</label>)}</div></fieldset>)}</div>

        {formError && <p role="alert" className="mt-4 text-sm text-[var(--danger)]">{formError}</p>}
        <div className="mt-6 flex justify-end gap-3"><button type="button" disabled={saving} onClick={() => dialog.current.close()} className="rounded-lg border border-[var(--border)] px-5 py-3 font-bold hover:bg-[var(--surface)]">Cancel</button><button type="submit" disabled={saving || !selected.length} className={button}>{saving ? 'Saving…' : editingRole ? 'Save Changes' : 'Create Role'}</button></div>
      </form>
    </dialog>
  </section>;
}
