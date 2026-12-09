import ActionsMenu from './ActionsMenu.jsx';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api.js';

const emptyForm = { name: '', description: '' };

function TagIcon({ className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20.6 13.1 11 22.7 1.3 13V3.3H11l9.6 9.8Z" />
      <circle cx="6.5" cy="8.5" r="1.5" />
    </svg>
  );
}

function formatDate(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(value));
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [drawerError, setDrawerError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadCategories = useCallback(async () => {
    setListError('');
    try {
      const data = await api.getCourseCategories();
      setCategories(data.categories || []);
    } catch (error) {
      setCategories([]);
      setListError(error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const filteredCategories = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return categories;
    return categories.filter((category) =>
      [category.name, category.description].some((value) => value?.toLowerCase().includes(query)),
    );
  }, [categories, search]);

  function openCreateDrawer() {
    setEditingId(null);
    setForm(emptyForm);
    setDrawerError('');
    setDrawerOpen(true);
  }

  function openEditDrawer(category) {
    setEditingId(category.id);
    setForm({ name: category.name, description: category.description || '' });
    setDrawerError('');
    setDrawerOpen(true);
  }

  function closeDrawer() {
    if (saving) return;
    setDrawerOpen(false);
    setDrawerError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setDrawerError('');
    try {
      if (editingId) await api.updateCourseCategory(editingId, form);
      else await api.createCourseCategory(form);
      setDrawerOpen(false);
      setForm(emptyForm);
      await loadCategories();
    } catch (error) {
      setDrawerError(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(category) {
    const confirmed = window.confirm(`Delete "${category.name}"? Courses in it will become Uncategorized.`);
    if (!confirmed) return;

    setListError('');
    try {
      await api.deleteCourseCategory(category.id);
      await loadCategories();
    } catch (error) {
      setListError(error.message);
    }
  }

  return (
    <section>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold leading-tight text-[var(--heading)] sm:text-4xl">Categories</h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">Manage the categories available for individual courses.</p>
        </div>
        <button
          type="button"
          onClick={openCreateDrawer}
          className="inline-flex items-center justify-center gap-2 rounded-[5px] bg-[var(--primary-button-bg)] px-5 py-3 text-sm font-bold text-white transition hover:bg-[var(--solid-hover-bg)] hover:shadow-[0_12px_24px_var(--interactive-hover-shadow)]"
        >
          <span className="text-lg leading-none">+</span>
          Add Category
        </button>
      </div>

      {listError && (
        <div className="mt-6 rounded-[5px] border border-[var(--danger)]/35 bg-[var(--danger-surface)] px-4 py-3 text-sm text-[var(--danger)]" role="alert">
          {listError}
        </div>
      )}

      <div className="brand-card mt-8 p-5 sm:p-7">
        <div className="flex flex-col gap-4 border-b border-[var(--border)] pb-5 sm:flex-row sm:items-center sm:justify-between">
          <label className="relative block w-full max-w-md">
            <span className="sr-only">Search categories</span>
            <svg viewBox="0 0 24 24" className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--muted)]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" />
            </svg>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search categories by name..."
              className="brand-input h-12 pl-11 pr-4 text-sm"
            />
          </label>
          <p className="text-sm font-bold text-[var(--body)]">
            {loading ? '—' : `${filteredCategories.length} ${filteredCategories.length === 1 ? 'category' : 'categories'}`}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="mt-5 w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[var(--border)] text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--muted)]">
                <th className="px-3 py-3">Category</th>
                <th className="px-3 py-3">Description</th>
                <th className="px-3 py-3">Courses</th>
                <th className="px-3 py-3">Created</th>
                <th className="px-3 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {!loading && filteredCategories.map((category) => (
                <tr key={category.id} className="border-b border-[var(--border)] last:border-0">
                  <td className="px-3 py-4">
                    <div className="flex items-center gap-3">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[5px] bg-[var(--accent-text)]/10 text-[var(--accent-text)]">
                        <TagIcon />
                      </span>
                      <strong className="text-sm text-[var(--heading)]">{category.name}</strong>
                    </div>
                  </td>
                  <td className="max-w-sm px-3 py-4 text-sm text-[var(--muted)]">{category.description || '—'}</td>
                  <td className="px-3 py-4">
                    <span className="inline-flex min-w-8 justify-center rounded-full bg-[var(--accent-text)]/10 px-2.5 py-1 text-xs font-bold text-[var(--heading)]">
                      {category.courseCount || 0}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-4 text-sm text-[var(--muted)]">{formatDate(category.createdAt)}</td>
                  <td className="px-3 py-4 text-right"><ActionsMenu label={'Actions for ' + category.name}><button onClick={() => openEditDrawer(category)}>Edit</button><button onClick={() => handleDelete(category)}>Delete</button></ActionsMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!loading && filteredCategories.length === 0 && (
          <div className="flex min-h-56 flex-col items-center justify-center px-5 py-10 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-[var(--accent-text)]/10 text-[var(--accent-text)]"><TagIcon className="h-7 w-7" /></span>
            <h2 className="mt-4 text-lg font-bold text-[var(--heading)]">No course categories found</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">Add your first category or adjust the search.</p>
          </div>
        )}
      </div>

      {drawerOpen && (
        <div className="fixed inset-0 z-[80]">
          <button type="button" aria-label="Close category drawer" onClick={closeDrawer} className="absolute inset-0 bg-black/45" />
          <aside className="absolute bottom-0 right-0 top-0 flex w-full max-w-md flex-col border-l border-[var(--border)] bg-[var(--surface-raised)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--accent-text)]">Course category</p>
                <h2 className="mt-1 text-2xl font-bold text-[var(--heading)]">{editingId ? 'Edit Category' : 'Create Category'}</h2>
              </div>
              <button type="button" onClick={closeDrawer} aria-label="Close" className="grid h-10 w-10 place-items-center rounded-[5px] border border-[var(--border)] text-xl text-[var(--muted)] transition hover:border-[var(--interactive-hover-border)] hover:bg-[var(--interactive-hover-bg)] hover:text-[var(--interactive-hover-text)]">×</button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-y-auto p-6">
              {drawerError && <div className="mb-5 rounded-[5px] border border-[var(--danger)]/35 bg-[var(--danger-surface)] px-4 py-3 text-sm text-[var(--danger)]" role="alert">{drawerError}</div>}

              <label className="block">
                <span className="mb-2 block text-xs font-bold uppercase tracking-[0.08em] text-[var(--heading)]">Categories *</span>
                <input
                  required
                  maxLength={120}
                  value={form.name}
                  onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                  placeholder="Create Category"
                  className="brand-input h-12 px-4"
                />
                <span className="mt-1 block text-right text-xs text-[var(--muted)]">{form.name.length}/120</span>
              </label>

              <label className="mt-5 block">
                <span className="mb-2 block text-xs font-bold uppercase tracking-[0.08em] text-[var(--heading)]">Description</span>
                <textarea
                  rows={5}
                  maxLength={500}
                  value={form.description}
                  onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                  placeholder="Optional description of this category"
                  className="brand-input resize-y px-4 py-3 font-inherit"
                />
                <span className="mt-1 block text-right text-xs text-[var(--muted)]">{form.description.length}/500</span>
              </label>

              <div className="mt-auto flex gap-3 border-t border-[var(--border)] pt-6">
                <button type="button" onClick={closeDrawer} disabled={saving} className="flex-1 rounded-[5px] border border-[var(--border)] px-4 py-3 text-sm font-bold text-[var(--heading)] transition hover:border-[var(--interactive-hover-border)] hover:bg-[var(--interactive-hover-bg)] hover:text-[var(--interactive-hover-text)] disabled:opacity-50">Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 rounded-[5px] bg-[var(--primary-button-bg)] px-4 py-3 text-sm font-bold text-white transition hover:bg-[var(--solid-hover-bg)] disabled:cursor-not-allowed disabled:opacity-60">
                  {saving ? 'Saving...' : editingId ? 'Save Category' : 'Create Category'}
                </button>
              </div>
            </form>
          </aside>
        </div>
      )}
    </section>
  );
}
