import ActionsMenu from './ActionsMenu.jsx';
import { useEffect, useMemo, useState } from 'react';
import NewUserForm from './NewUserForm.jsx';
import { api } from '../services/api.js';

function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'U';
}

function formatDate(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en', { year: 'numeric', month: 'short', day: 'numeric' }).format(new Date(value));
}

export default function UsersPage({ users, loading, connected, onRefresh }) {
  const [search, setSearch] = useState('');
  const [editingUser, setEditingUser] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');
  const [creating, setCreating] = useState(false);
  const [availableRoles, setAvailableRoles] = useState([]);
  useEffect(() => { let active = true; api.userCreationOptions().then(data => { if (active) setAvailableRoles(data.roles); }).catch(() => {}); return () => { active = false; }; }, []);
  const [message, setMessage] = useState('');

  async function resend(user) {
    setBusyId(user.id); setActionError(''); setMessage('');
    try { const result = await api.resendInvitation(user.id); setMessage(result.message); }
    catch (error) { setActionError(error.message); }
    finally { setBusyId(null); }
  }
  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return users;
    return users.filter((user) => [user.name, user.email, user.role].some((value) => value?.toLowerCase().includes(query)));
  }, [search, users]);

  async function handleEdit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusyId(editingUser.id);
    setActionError('');
    setMessage('');
    try {
      const result = await api.updateAdmin(editingUser.id, {
        name: form.get('name'),
        email: form.get('email'),
        role: form.get('role'),
      });
      setEditingUser(null);
      setMessage(result.message);
      await onRefresh();
    } catch (error) {
      setActionError(error.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(user) {
    if (user.is_system_admin || !window.confirm(`Delete ${user.name}?`)) return;
    setBusyId(user.id);
    setActionError('');
    try {
      await api.deleteAdmin(user.id);
      await onRefresh();
    } catch (error) {
      setActionError(error.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold leading-tight text-[var(--heading)] sm:text-4xl">Users</h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">View registered administrator accounts and their assigned roles.</p>
        </div>
        <button
          type="button" onClick={() => setCreating(true)}
          className="inline-flex items-center justify-center gap-2 rounded-[5px] bg-[var(--primary-button-bg)] px-5 py-3 text-sm font-bold text-white transition hover:bg-[var(--solid-hover-bg)] hover:shadow-[0_12px_24px_var(--interactive-hover-shadow)]"
        >
          <span className="text-lg leading-none">+</span>
          New user
        </button>
      </div>

      <div className="brand-card mt-8 p-5 sm:p-7">
        <div className="flex flex-col gap-4 border-b border-[var(--border)] pb-5 sm:flex-row sm:items-center sm:justify-between">
          <label className="relative block w-full max-w-md">
            <span className="sr-only">Search users</span>
            <svg viewBox="0 0 24 24" className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--muted)]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" />
            </svg>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name, email, or role..."
              className="brand-input h-11 pl-11 pr-4 text-sm"
            />
          </label>
          <p className="text-sm font-bold text-[var(--muted)]">{filteredUsers.length} user{filteredUsers.length === 1 ? '' : 's'}</p>
        </div>

        {!connected && (
          <p className="mt-5 rounded-[5px] border border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/10 px-4 py-3 text-sm text-[var(--body)]">Connect MySQL to load registered users.</p>
        )}
        {actionError && <p className="mt-5 rounded-[5px] bg-[var(--danger-surface)] px-4 py-3 text-sm text-[var(--danger)]">{actionError}</p>}

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[var(--border)] text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--muted)]">
                <th className="px-3 py-3">User</th>
                <th className="px-3 py-3">Role</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Registered</th>
                <th className="px-3 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {!loading && filteredUsers.map((user) => (
                <tr key={user.id} className="border-b border-[var(--border)] last:border-0">
                  <td className="px-3 py-4">
                    <div className="flex items-center gap-3">
                      <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-[var(--inverse-surface)] text-xs font-bold text-white ring-2 ring-[var(--accent-primary)]">
                        {user.avatar ? <img src={user.avatar} alt="" className="size-full object-cover" /> : initials(user.name)}
                      </span>
                      <div>
                        <p className="font-bold text-[var(--heading)]">{user.name}</p>
                        <p className="mt-0.5 text-sm text-[var(--muted)]">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-4 text-sm font-bold text-[var(--body)]">{user.role}</td>
                  <td className="px-3 py-4"><span className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-text)]/10 px-3 py-1.5 text-xs font-bold text-[var(--accent-text)]"><span className="h-2 w-2 rounded-full bg-[var(--accent-text)]" />{user.password_setup_pending ? 'Invitation pending' : 'Active'}</span></td>
                  <td className="px-3 py-4 text-sm text-[var(--muted)]">{formatDate(user.created_at)}</td>
                  <td className="px-3 py-4">
                    <ActionsMenu label={'Actions for ' + user.name}>
                      {Boolean(user.password_setup_pending) && <button type="button" onClick={() => resend(user)} disabled={busyId === user.id} className="rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-bold text-[var(--accent-text)] disabled:opacity-50">Resend invitation</button>}
                      <button
                        type="button"
                        onClick={() => { setActionError(''); setEditingUser(user); }}
                        disabled={Boolean(user.is_system_admin) || busyId === user.id}
                        title={user.is_system_admin ? 'Main Admin cannot be edited' : 'Edit user'}
                        aria-label={`Edit ${user.name}`}
                        className="grid h-9 w-9 place-items-center rounded-[5px] border border-[var(--border)] text-[var(--accent-text)] transition hover:border-[var(--interactive-hover-border)] hover:bg-[var(--interactive-hover-bg)] hover:text-[var(--interactive-hover-text)] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-[var(--border)] disabled:hover:bg-transparent disabled:hover:text-[var(--accent-text)]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(user)}
                        disabled={Boolean(user.is_system_admin) || busyId === user.id}
                        title={user.is_system_admin ? 'Main Admin cannot be deleted' : 'Delete user'}
                        aria-label={`Delete ${user.name}`}
                        className="grid h-9 w-9 place-items-center rounded-[5px] border border-[var(--border)] text-[var(--danger)] transition hover:border-[var(--interactive-hover-border)] hover:bg-[var(--interactive-hover-bg)] hover:text-[var(--interactive-hover-text)] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-[var(--border)] disabled:hover:bg-transparent disabled:hover:text-[var(--danger)]"
                      >
                        Delete
                      </button>
                    </ActionsMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {loading && <p className="py-12 text-center text-sm text-[var(--muted)]">Loading users...</p>}
          {!loading && filteredUsers.length === 0 && <p className="py-12 text-center text-sm text-[var(--muted)]">{search ? 'No users match your search.' : 'No registered users found.'}</p>}
        </div>
      </div>

      {message && <p role="status" className="mt-5 text-sm text-[var(--accent-text)]">{message}</p>}
      {creating && <NewUserForm onClose={() => setCreating(false)} onCreated={result => { setCreating(false); setMessage(result.message); onRefresh(); }} />}
      {editingUser && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-black/55 px-5 py-8" role="dialog" aria-modal="true" aria-labelledby="edit-user-title">
          <div className="w-full max-w-lg rounded-[12px] border border-[var(--border)] bg-[var(--surface-raised)] p-6 shadow-[var(--shadow)] sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--accent-text)]">Account management</p>
                <h2 id="edit-user-title" className="mt-2 text-2xl font-bold text-[var(--heading)]">Edit user</h2>
              </div>
              <button type="button" onClick={() => setEditingUser(null)} aria-label="Close edit form" className="grid h-9 w-9 place-items-center rounded-[5px] border border-[var(--border)] text-[var(--muted)] transition hover:border-[var(--interactive-hover-border)] hover:bg-[var(--interactive-hover-bg)] hover:text-[var(--interactive-hover-text)]">×</button>
            </div>

            <form className="mt-6 space-y-5" onSubmit={handleEdit}>
              <label className="block">
                <span className="mb-2 block text-xs font-bold uppercase tracking-[0.08em] text-[var(--heading)]">Full name</span>
                <input required name="name" defaultValue={editingUser.name} className="brand-input h-12 px-4 text-sm" />
              </label>
              <label className="block">
                <span className="mb-2 block text-xs font-bold uppercase tracking-[0.08em] text-[var(--heading)]">Email address</span>
                <input required type="email" name="email" defaultValue={editingUser.email} className="brand-input h-12 px-4 text-sm" />
              </label>
              <label className="block">
                <span className="mb-2 block text-xs font-bold uppercase tracking-[0.08em] text-[var(--heading)]">Role</span>
                <select name="role" defaultValue={editingUser.role} className="brand-input h-12 px-4 text-sm">
                  {availableRoles.map(role => <option key={role.id} value={role.name}>{role.name}</option>)}
                </select>
              </label>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setEditingUser(null)} className="rounded-[5px] border border-[var(--border)] px-5 py-3 text-sm font-bold text-[var(--heading)] transition hover:border-[var(--interactive-hover-border)] hover:bg-[var(--interactive-hover-bg)] hover:text-[var(--interactive-hover-text)]">Cancel</button>
                <button type="submit" disabled={busyId === editingUser.id} className="rounded-[5px] bg-[var(--primary-button-bg)] px-5 py-3 text-sm font-bold text-white transition hover:bg-[var(--sidebar-active-hover)] active:bg-[var(--primary-button-active)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary-button-bg)] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-[var(--primary-button-bg)] disabled:active:bg-[var(--primary-button-bg)]">{busyId === editingUser.id ? 'Saving...' : 'Save changes'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
