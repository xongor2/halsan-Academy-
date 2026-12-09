export default function OrdersPage() {
  return (
    <section className="grid min-h-[420px] place-items-center" aria-label="Orders">
      <span className="grid h-16 w-16 place-items-center text-[var(--muted)]" title="Orders">
        <svg viewBox="0 0 24 24" className="h-10 w-10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
        </svg>
        <span className="sr-only">Orders</span>
      </span>
    </section>
  );
}
