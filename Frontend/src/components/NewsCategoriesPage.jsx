import { useCallback, useEffect, useState } from "react";
import { settingsApi, writeSettings } from "../services/settingsApi.js";
import {
  Actions,
  DataTable,
  Dialog,
  EmptyRow,
  Field,
  Notice,
  dateText,
  fieldClass,
  primaryClass,
} from "./SettingsShared.jsx";

export default function NewsCategoriesPage() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [message, setMessage] = useState("");
  const load = useCallback(async () => {
    try {
      setItems(await settingsApi("/admin/news-categories"));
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
  const visible = items.filter((item) =>
    (item.name + " " + (item.description || ""))
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  async function save(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await writeSettings(
        "/admin/news-categories" + (draft.id ? "/" + draft.id : ""),
        draft,
        draft.id ? "PUT" : "POST",
      );
      setDraft(null);
      setMessage("Category saved.");
      await load();
    } catch (failure) {
      setFormError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  async function remove(item) {
    if (
      !confirm(
        'Delete category "' +
          item.name +
          '"? Articles will be kept with their category names.',
      )
    )
      return;
    try {
      await settingsApi("/admin/news-categories/" + item.id, {
        method: "DELETE",
      });
      await load();
    } catch (failure) {
      setError(failure.message);
    }
  }
  function open(item) {
    setDraft(item || { name: "", description: "" });
    setFormError("");
  }
  return (
    <section>
      <div className="flex flex-wrap justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold text-[var(--heading)]">
            Categories
          </h1>
          <p className="mt-3 text-[var(--muted)]">
            Manage the news categories used across published articles.
          </p>
        </div>
        <button className={primaryClass} onClick={() => open()}>
          Add Category
        </button>
      </div>
      <Notice
        error={error}
        message={message}
        dismiss={() => {
          setMessage("");
          setError("");
        }}
      />
      <div className="mt-6 max-w-md">
        <Field label="Search categories">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search categories by name..."
            className={fieldClass}
          />
        </Field>
      </div>
      <p className="mt-3 text-sm text-[var(--muted)]">
        {visible.length} results
      </p>
      <DataTable
        headings={["Category", "Description", "Posts", "Created", "Actions"]}
      >
        {!visible.length && (
          <EmptyRow columns={5}>
            {loading
              ? "Loading…"
              : "No categories found. Add a category or change the search."}
          </EmptyRow>
        )}
        {visible.map((item) => (
          <tr key={item.id}>
            <td className="p-4 font-bold">{item.name}</td>
            <td className="p-4">{item.description || "—"}</td>
            <td className="p-4">{item.posts}</td>
            <td className="p-4">{dateText(item.created_at)}</td>
            <td className="p-4">
              <Actions
                onEdit={() => open(item)}
                onDelete={() => remove(item)}
              />
            </td>
          </tr>
        ))}
      </DataTable>
      {draft && (
        <Dialog
          drawer
          busy={busy}
          title={draft.id ? "Edit Category" : "Create Category"}
          onClose={() => setDraft(null)}
        >
          <form onSubmit={save} className="space-y-5">
            <Notice error={formError} />
            <Field label="Categories *">
              <input
                required
                maxLength={100}
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                className={fieldClass}
              />
            </Field>
            <Field label="Description">
              <textarea
                maxLength={500}
                rows={5}
                value={draft.description || ""}
                onChange={(e) =>
                  setDraft({ ...draft, description: e.target.value })
                }
                className={fieldClass}
              />
            </Field>
            <button type="submit" disabled={busy} className={primaryClass}>
              {busy ? "Saving..." : "Save Changes"}
            </button>
          </form>
        </Dialog>
      )}
    </section>
  );
}
