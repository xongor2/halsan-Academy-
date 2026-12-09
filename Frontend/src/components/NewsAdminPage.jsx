import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import {
  readImage,
  settingsApi,
  writeSettings,
  announceSiteChange,
} from "../services/settingsApi.js";
import RichTextEditor from "./RichTextEditor.jsx";
import {
  Actions,
  DataTable,
  Dialog,
  EmptyRow,
  Field,
  Notice,
  buttonClass,
  dateText,
  fieldClass,
  primaryClass,
} from "./SettingsShared.jsx";

const blank = () => ({
  title: "",
  slug: "",
  category: "",
  excerpt: "",
  content: "",
  status: "Draft",
  publishedAt: "",
  image: null,
});
const slugify = (value) =>
  value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 200);
function localDate(value) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
function NewsForm({
  draft,
  setDraft,
  busy,
  processing,
  setProcessing,
  onSave,
  onClose,
  error,
  suggestions,
}) {
  const [manualSlug, setManualSlug] = useState(Boolean(draft.id));
  const [uploadError, setUploadError] = useState("");
  function change(values) {
    setDraft((current) => ({ ...current, ...values }));
  }
  async function upload(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    setProcessing(true);
    try {
      change({ image: await readImage(file, 3) });
      setUploadError("");
    } catch (failure) {
      setUploadError(failure.message);
    } finally {
      setProcessing(false);
    }
  }
  return (
    <form onSubmit={onSave}>
      <Notice error={error || uploadError} />
      <div className="mb-6 flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={busy || processing}
          className={primaryClass}
        >
          {processing
            ? "Processing image..."
            : busy
              ? "Saving..."
              : "Save Post"}
        </button>
        <button
          type="button"
          disabled={busy || processing}
          onClick={onClose}
          className={buttonClass}
        >
          ← Back to News
        </button>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0 space-y-5 rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-5">
          <Field label="Title *">
            <input
              required
              maxLength={220}
              value={draft.title}
              onChange={(e) =>
                change({
                  title: e.target.value,
                  ...(!manualSlug ? { slug: slugify(e.target.value) } : {}),
                })
              }
              className={fieldClass}
            />
          </Field>
          <Field label="Slug (URL) *">
            <input
              required
              maxLength={240}
              value={draft.slug}
              onChange={(e) => {
                setManualSlug(true);
                change({ slug: e.target.value });
              }}
              onBlur={() => change({ slug: slugify(draft.slug) })}
              className={fieldClass}
            />
            <small className="text-[var(--muted)]">
              /news/{draft.slug || "article-slug"}
            </small>
          </Field>
          <Field label="Excerpt">
            <textarea
              maxLength={500}
              rows={3}
              value={draft.excerpt}
              onChange={(e) => change({ excerpt: e.target.value })}
              className={fieldClass}
            />
          </Field>
          <div>
            <p className="mb-3 font-bold text-[var(--heading)]">Content *</p>
            <RichTextEditor
              label="Article content"
              initialValue={draft.content}
              onChange={(content) => change({ content })}
              maxImageMB={3}
              onBusyChange={setProcessing}
            />
          </div>
        </div>
        <aside className="space-y-5 rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-5">
          <Field label="Category *">
            <input
              required
              maxLength={100}
              list="news-category-suggestions"
              value={draft.category}
              onChange={(e) => change({ category: e.target.value })}
              className={fieldClass}
            />
            <datalist id="news-category-suggestions">
              {suggestions.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </Field>
          <Field label="Status *">
            <select
              value={draft.status}
              onChange={(e) => change({ status: e.target.value })}
              className={fieldClass}
            >
              <option>Draft</option>
              <option>Published</option>
            </select>
          </Field>
          <Field label="Published Date">
            <input
              type="datetime-local"
              value={draft.publishedAt}
              onChange={(e) => change({ publishedAt: e.target.value })}
              className={fieldClass}
            />
          </Field>
          <Field label="Featured Image · maximum 3 MB">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={busy || processing}
              onChange={upload}
              className={fieldClass}
            />
          </Field>
          {draft.image && (
            <div>
              <img
                src={draft.image.dataUrl}
                alt="Featured image preview"
                className="aspect-video w-full rounded-lg object-cover"
              />
              <button
                type="button"
                disabled={busy || processing}
                className={buttonClass + " mt-3"}
                onClick={() => change({ image: null })}
              >
                Remove image
              </button>
            </div>
          )}
        </aside>
      </div>
    </form>
  );
}
export default function NewsAdminPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const isNew = location.pathname.endsWith("/new");
  const [items, setItems] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [draft, setDraft] = useState(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [busy, setBusy] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [message, setMessage] = useState("");
  const load = useCallback(async () => {
    try {
      const [posts, names] = await Promise.all([
        settingsApi("/admin/documents/news"),
        settingsApi("/admin/news-category-suggestions"),
      ]);
      setItems(posts);
      setSuggestions(names);
      setError("");
    } catch (failure) {
      setError(failure.message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    setDraft(isNew ? blank() : null);
    setFormError("");
    window.scrollTo(0, 0);
  }, [isNew]);
  async function edit(item) {
    try {
      const record = await settingsApi("/admin/documents/news/" + item.id);
      setDraft({ ...record, publishedAt: localDate(record.publishedAt) });
      setFormError("");
    } catch (failure) {
      setError(failure.message);
    }
  }
  function close() {
    if (busy || processing) return;
    setDraft(null);
    if (isNew) navigate("/admin/news");
  }
  async function save(event) {
    event.preventDefault();
    if (busy || processing) return;
    if (new Blob([draft.content]).size > 24 * 1024 * 1024) {
      setFormError("Content must be at most 24 MB.");
      return;
    }
    const doc = new DOMParser().parseFromString(draft.content, "text/html");
    if (!doc.body.textContent.trim() && !doc.querySelector("img")) {
      setFormError("Content is required.");
      return;
    }
    setBusy(true);
    setFormError("");
    try {
      await writeSettings(
        "/admin/documents/news" + (draft.id ? "/" + draft.id : ""),
        {
          ...draft,
          publishedAt: draft.publishedAt
            ? new Date(draft.publishedAt).toISOString()
            : null,
        },
        draft.id ? "PUT" : "POST",
      );
      setDraft(null);
      setMessage("Post saved.");
      if (isNew) navigate("/admin/news");
      await load();
      announceSiteChange();
    } catch (failure) {
      setFormError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  async function remove(item) {
    if (!confirm('Delete "' + item.title + '"?')) return;
    try {
      await settingsApi("/admin/documents/news/" + item.id, {
        method: "DELETE",
      });
      await load();
      announceSiteChange();
    } catch (failure) {
      setError(failure.message);
    }
  }
  const categoryNames = [...new Set(items.map((item) => item.category))].sort();
  const visible = items.filter(
    (item) =>
      (!status || item.status === status) &&
      (!category || item.category === category) &&
      [item.title, item.category, item.author]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  const form = draft && (
    <NewsForm
      key={draft.id || "new"}
      draft={draft}
      setDraft={setDraft}
      busy={busy}
      processing={processing}
      setProcessing={setProcessing}
      onSave={save}
      onClose={close}
      error={formError}
      suggestions={suggestions}
    />
  );
  if (isNew)
    return (
      <section>
        <h1 className="mb-6 font-heading text-3xl font-bold text-[var(--heading)]">
          New Post
        </h1>
        {form}
      </section>
    );
  return (
    <section>
      <div className="flex flex-wrap justify-between gap-4">
        <h1 className="font-heading text-3xl font-bold text-[var(--heading)]">
          News
        </h1>
        <Link to="/admin/news/new" className={primaryClass}>
          New Post
        </Link>
      </div>
      <Notice
        error={error}
        message={message}
        dismiss={() => {
          setError("");
          setMessage("");
        }}
      />
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {[
          ["Total Posts", items.length],
          ["Published", items.filter((p) => p.status === "Published").length],
          ["Drafts", items.filter((p) => p.status === "Draft").length],
        ].map(([name, count]) => (
          <div key={name} className="brand-card p-5">
            <p className="text-sm text-[var(--muted)]">{name}</p>
            <p className="mt-2 text-2xl font-bold text-[var(--heading)]">
              {count}
            </p>
          </div>
        ))}
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <Field label="Search posts">
          <input
            className={fieldClass}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Title, category or author"
          />
        </Field>
        <Field label="Status">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className={fieldClass}
          >
            <option value="">All statuses</option>
            <option>Draft</option>
            <option>Published</option>
          </select>
        </Field>
        <Field label="Category">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={fieldClass}
          >
            <option value="">All categories</option>
            {categoryNames.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </Field>
      </div>
      <p className="mt-3 text-sm text-[var(--muted)]">
        {visible.length} results
      </p>
      <DataTable
        headings={[
          "Post",
          "Category",
          "Author",
          "Published",
          "Status",
          "Actions",
        ]}
      >
        {!visible.length && (
          <EmptyRow columns={6}>
            {loading ? "Loading…" : "No posts match your filters."}
          </EmptyRow>
        )}
        {visible.map((item) => (
          <tr key={item.id}>
            <td className="p-4">
              <div className="flex min-w-56 items-center gap-3">
                {item.image ? (
                  <img
                    src={item.image.dataUrl}
                    alt=""
                    className="size-14 shrink-0 rounded object-cover"
                  />
                ) : (
                  <span className="grid size-14 shrink-0 place-items-center rounded bg-[var(--surface)]">
                    ▤
                  </span>
                )}
                <div>
                  <p className="font-bold text-[var(--heading)]">
                    {item.title}
                  </p>
                  <p className="mt-1 line-clamp-2 max-w-sm text-xs text-[var(--muted)]">
                    {item.excerpt}
                  </p>
                </div>
              </div>
            </td>
            <td className="p-4">{item.category}</td>
            <td className="p-4">{item.author}</td>
            <td className="p-4">{dateText(item.publishedAt)}</td>
            <td className="p-4">{item.status}</td>
            <td className="p-4">
              <Actions
                onEdit={() => edit(item)}
                onDelete={() => remove(item)}
              />
            </td>
          </tr>
        ))}
      </DataTable>
      {draft && (
        <Dialog
          wide
          drawer
          title="Edit Post"
          busy={busy || processing}
          onClose={close}
        >
          {form}
        </Dialog>
      )}
    </section>
  );
}
