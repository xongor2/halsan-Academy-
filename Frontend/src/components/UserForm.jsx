import { useState } from 'react';

const initialForm = { name: '', email: '' };

export default function UserForm({ onCreate, submitting }) {
  const [form, setForm] = useState(initialForm);

  async function handleSubmit(event) {
    event.preventDefault();
    const created = await onCreate(form);
    if (created) setForm(initialForm);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="name" className="mb-2 block text-xs font-bold uppercase tracking-[0.08em] text-[var(--heading)]">
          Full name
        </label>
        <input
          id="name"
          value={form.name}
          onChange={(event) => setForm({ ...form, name: event.target.value })}
          className="brand-input px-4 py-3"
          placeholder="e.g. Amina Hassan"
          required
        />
      </div>
      <div>
        <label htmlFor="email" className="mb-2 block text-xs font-bold uppercase tracking-[0.08em] text-[var(--heading)]">
          Email address
        </label>
        <input
          id="email"
          type="email"
          value={form.email}
          onChange={(event) => setForm({ ...form, email: event.target.value })}
          className="brand-input px-4 py-3"
          placeholder="student@example.com"
          required
        />
      </div>
      <button
        type="submit"
        disabled={submitting}
        className="flex w-full items-center justify-between rounded-[5px] bg-[var(--primary-button-bg)] px-5 py-3.5 font-bold text-white shadow-[0_8px_18px_var(--sidebar-active-shadow)] transition duration-200 hover:-translate-y-0.5 hover:bg-[var(--solid-hover-bg)] hover:shadow-[0_12px_24px_var(--interactive-hover-shadow)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
      >
        <span>{submitting ? 'Saving student...' : 'Register student'}</span>
        <span aria-hidden="true" className="text-xl leading-none">›</span>
      </button>
    </form>
  );
}

