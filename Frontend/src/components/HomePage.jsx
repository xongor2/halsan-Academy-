import PublicHeader from './PublicHeader.jsx';

export default function HomePage({ dark, onToggleTheme }) {
  return (
    <div className="flex min-h-screen flex-col bg-[image:var(--page-gradient)] text-[var(--body)]">
      <PublicHeader dark={dark} onToggleTheme={onToggleTheme} />
      <main className="grid flex-1 place-items-center px-6 py-24 text-center">
        <h1 className="hero-heading text-[var(--heading)]">Coming soon</h1>
      </main>
    </div>
  );
}
