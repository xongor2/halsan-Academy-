import { Children, cloneElement, isValidElement, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export default function ActionsMenu({ label = 'Actions', children }) {
  const [position, setPosition] = useState(null);
  const trigger = useRef(null);
  const menu = useRef(null);
  const id = useId();
  const items = Children.toArray(children).filter(isValidElement);
  function close(focus = false) { setPosition(null); if (focus) trigger.current?.focus(); }
  useEffect(() => {
    if (!position) return;
    menu.current?.querySelector('button:not(:disabled)')?.focus();
    const outside = event => { if (!menu.current?.contains(event.target) && !trigger.current?.contains(event.target)) close(); };
    const escape = event => { if (event.key === 'Escape') { event.preventDefault(); close(true); } };
    const moved = () => close();
    const another = event => { if (event.detail !== id) close(); };
    document.addEventListener('pointerdown', outside); document.addEventListener('keydown', escape);
    window.addEventListener('scroll', moved, true); window.addEventListener('resize', moved); window.addEventListener('midnimo-actions-opened', another);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); window.removeEventListener('scroll', moved, true); window.removeEventListener('resize', moved); window.removeEventListener('midnimo-actions-opened', another); };
  }, [position, id]);
  function toggle() {
    if (position) { close(true); return; }
    const rect = trigger.current.getBoundingClientRect();
    const height = items.length * 36 + 14;
    window.dispatchEvent(new CustomEvent('midnimo-actions-opened', { detail: id }));
    setPosition({ left: Math.max(8, Math.min(rect.right - 152, window.innerWidth - 160)), top: rect.bottom + height + 8 > window.innerHeight ? Math.max(8, rect.top - height - 8) : rect.bottom + 8 });
  }
  function keyboard(event) {
    if (event.key === 'Tab') { close(); return; }
    if (!['ArrowDown','ArrowUp','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const enabled = [...menu.current.querySelectorAll('button:not(:disabled)')];
    const index = enabled.indexOf(document.activeElement);
    enabled[event.key === 'Home' ? 0 : event.key === 'End' ? enabled.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + enabled.length) % enabled.length]?.focus();
  }
  return <>
    <button ref={trigger} type="button" aria-label={label} aria-haspopup="menu" aria-expanded={Boolean(position)} aria-controls={position ? id : undefined} onClick={toggle} onKeyDown={event => { if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); if (!position) toggle(); } }} className="inline-grid h-9 w-9 place-items-center rounded-lg text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--heading)] focus-visible:outline-2 focus-visible:outline-[var(--accent-text)]">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.7" /><circle cx="12" cy="12" r="1.7" /><circle cx="19" cy="12" r="1.7" /></svg>
    </button>
    {position && createPortal(<div ref={menu} id={id} role="menu" aria-label={label} style={{ position:'fixed', ...position, width:152 }} onKeyDown={keyboard} className="z-[100] max-h-[calc(100svh-16px)] overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-1.5 text-left shadow-xl">
      {items.map(item => cloneElement(item, { type: 'button', role: 'menuitem', className: 'block w-full rounded-lg px-4 py-2 text-left text-sm disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none ' + (/delete/i.test(String(item.props.children) + String(item.props['aria-label'])) ? 'text-[var(--danger)] hover:bg-[var(--danger-surface)] focus:bg-[var(--danger-surface)]' : 'text-[var(--heading)] hover:bg-[var(--surface)] focus:bg-[var(--surface)]'), onClick: event => { close(true); item.props.onClick?.(event); } }))}
    </div>, document.body)}
  </>;
}
