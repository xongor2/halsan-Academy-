import ActionsMenu from './ActionsMenu.jsx';
import { useEffect, useRef } from "react";

export const fieldClass =
  "w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-[var(--body)] focus:outline-2 focus:outline-[var(--accent-text)]";
export const buttonClass =
  "rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-4 py-2.5 text-sm font-bold text-[var(--heading)] hover:border-[var(--accent-text)] disabled:opacity-50 disabled:cursor-not-allowed";
export const primaryClass =
  "rounded-lg bg-[var(--primary-button-bg)] px-5 py-2.5 font-bold text-white hover:bg-[var(--solid-hover-bg)] disabled:opacity-50 disabled:cursor-not-allowed";

export function Field({ label, children, error }) {
  return (
    <label className="block min-w-0">
      <span className="mb-2 block text-sm font-bold text-[var(--heading)]">
        {label}
      </span>
      {children}
      {error && (
        <span className="mt-1 block text-sm text-[var(--danger)]">{error}</span>
      )}
    </label>
  );
}

export function Notice({ error, message, dismiss }) {
  if (!error && !message) return null;
  return (
    <div
      role={error ? "alert" : "status"}
      className={
        "my-4 flex items-start justify-between gap-3 rounded-lg border border-[var(--border)] p-4 " +
        (error ? "text-[var(--danger)]" : "text-[var(--accent-text)]")
      }
    >
      <span>{error || message}</span>
      {dismiss && (
        <button type="button" onClick={dismiss} aria-label="Dismiss message">
          ×
        </button>
      )}
    </div>
  );
}

export function Dialog({
  title,
  onClose,
  children,
  drawer = false,
  busy = false,
  wide = false,
}) {
  const panel = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const busyRef = useRef(busy);
  busyRef.current = busy;
  useEffect(() => {
    const before = document.activeElement;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const element = panel.current;
    (
      element.querySelector("input,textarea,select") ||
      element.querySelector("button") ||
      element
    ).focus();
    function key(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        if (!busyRef.current) closeRef.current();
      }
      if (event.key === "Tab") {
        const focusable = Array.from(
          element.querySelectorAll(
            'button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href],[tabindex="0"],[contenteditable="true"]',
          ),
        ).filter((node) => node.getClientRects().length);
        if (!focusable.length) {
          event.preventDefault();
          element.focus();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (
          event.shiftKey &&
          (document.activeElement === first ||
            document.activeElement === element)
        ) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }
    element.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = oldOverflow;
      element.removeEventListener("keydown", key);
      if (before?.isConnected) before.focus();
    };
  }, []);
  return (
    <div
      className={
        "fixed inset-0 z-[100] flex bg-black/55 " +
        (drawer ? "justify-end" : "items-center justify-center p-4")
      }
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <section
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={
          "flex max-h-full w-full flex-col overflow-auto border border-[var(--border)] bg-[var(--surface-raised)] shadow-2xl " +
          (drawer ? (wide ? "h-full max-w-6xl" : "h-full max-w-2xl") : "max-w-3xl rounded-xl")
        }
      >
        <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-[var(--border)] bg-[var(--surface-raised)] px-6 py-4">
          <h2 className="font-heading text-xl font-bold text-[var(--heading)]">
            {title}
          </h2>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close"
            className={buttonClass}
          >
            ×
          </button>
        </header>
        <div className="p-6">{children}</div>
      </section>
    </div>
  );
}
export function DataTable({ headings, children }) {
  return (
    <div className="mt-6 overflow-x-auto rounded-xl border border-[var(--border)]">
      <table className="w-full text-left text-sm">
        <thead className="bg-[var(--surface)] text-[var(--heading)]">
          <tr>
            {headings.map((label) => (
              <th
                key={label}
                className="whitespace-nowrap px-4 py-4"
                scope="col"
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border)] bg-[var(--surface-raised)]">
          {children}
        </tbody>
      </table>
    </div>
  );
}
export function Actions({ onEdit, onDelete, children }) {
  return <ActionsMenu>{children}{onEdit && <button onClick={onEdit}>Edit</button>}{onDelete && <button onClick={onDelete}>Delete</button>}</ActionsMenu>;
}
export function EmptyRow({ columns, children }) {
  return (
    <tr>
      <td
        colSpan={columns}
        className="px-5 py-10 text-center text-[var(--muted)]"
      >
        {children}
      </td>
    </tr>
  );
}
export const dateText = (value) =>
  value ? new Date(value).toLocaleString() : "—";
