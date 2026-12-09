export default function UserList({ users, loading }) {
  if (loading) return <p className="text-[var(--muted)]">Loading student records...</p>;
  if (!users.length) {
    return (
      <div className="flex min-h-52 flex-col items-center justify-center rounded-[12px] border border-dashed border-[var(--border)] px-6 text-center">
        <div className="mb-4 grid h-12 w-12 place-items-center rounded-full bg-[var(--accent-primary)]/10 text-[var(--accent-text)]">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M19 8v6M22 11h-6" />
          </svg>
        </div>
        <p className="font-heading font-bold text-[var(--heading)]">No students yet</p>
        <p className="mt-1 max-w-xs text-sm text-[var(--muted)]">New student records will appear here.</p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-[var(--border)]">
      {users.map((user) => (
        <li key={user.id} className="flex items-center gap-4 py-4 first:pt-0 last:pb-0">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--accent-primary)] font-heading font-bold text-[var(--on-accent)]">
            {user.name?.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-heading font-bold text-[var(--heading)]">{user.name}</p>
            <p className="truncate text-sm text-[var(--muted)]">{user.email}</p>
          </div>
          <span className="hidden rounded-[5px] bg-[var(--accent-primary)]/15 px-2.5 py-1 text-xs font-bold text-[var(--accent-text)] sm:block">
            Active
          </span>
        </li>
      ))}
    </ul>
  );
}

