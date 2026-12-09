import { useCallback, useEffect, useState } from "react";
import {
  readImage,
  settingsApi,
  writeSettings,
} from "../services/settingsApi.js";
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
import { PopupView, popupSummary } from "./PublicPopup.jsx";

const blank = () => ({
  name: "",
  type: "Screen Modal",
  design: "Custom Content",
  title: "",
  body: "",
  footer: "",
  image: null,
  destination: "",
  page: "Home",
  delay: "",
  delayUnit: "seconds",
  scroll: "",
  maxDisplays: 1,
  window: 1,
  windowUnit: "days",
  status: "Inactive",
});
function validate(popup) {
  if (!popup.name.trim()) return "Popup name is required.";
  if (popup.design === "Image" && !popup.image) return "Choose a popup image.";
  if (
    popup.design === "Custom Content" &&
    (!popup.title.trim() || !popup.body.trim())
  )
    return "Title and body are required.";
  if (popup.destination && !/^https?:\/\//i.test(popup.destination))
    return "Destination must be an HTTP(S) URL.";
  return "";
}
export default function QuickPopupPage() {
  const [items, setItems] = useState([]);
  const [draft, setDraft] = useState(null);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [message, setMessage] = useState("");
  const load = useCallback(async () => {
    try {
      setItems(await settingsApi("/admin/documents/popups"));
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
  function change(values) {
    setDraft((current) => ({ ...current, ...values }));
  }
  function open(item) {
    setDraft(structuredClone(item || blank()));
    setFormError("");
  }
  async function upload(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    setBusy(true);
    try {
      change({ image: await readImage(file, 4) });
      setFormError("");
    } catch (failure) {
      setFormError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  async function save(event) {
    event.preventDefault();
    const validation = validate(draft);
    if (validation) {
      setFormError(validation);
      return;
    }
    if (busy) return;
    setBusy(true);
    setFormError("");
    try {
      await writeSettings(
        "/admin/documents/popups" + (draft.id ? "/" + draft.id : ""),
        draft,
        draft.id ? "PUT" : "POST",
      );
      setDraft(null);
      setMessage("Popup saved.");
      await load();
    } catch (failure) {
      setFormError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  async function action(item, type) {
    if (type === "delete" && !confirm('Delete "' + item.name + '"?')) return;
    setBusy(true);
    try {
      if (type === "delete")
        await settingsApi("/admin/documents/popups/" + item.id, {
          method: "DELETE",
        });
      if (type === "duplicate")
        await writeSettings(
          "/admin/documents/popups/" + item.id + "/duplicate",
          {},
        );
      if (type === "status")
        await writeSettings(
          "/admin/documents/popups/" + item.id + "/status",
          { status: item.status === "Active" ? "Inactive" : "Active" },
          "PATCH",
        );
      setMessage("Popup updated.");
      await load();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  function showPreview() {
    const validation = validate(draft);
    if (validation) {
      setFormError(validation);
      return;
    }
    setPreview(structuredClone(draft));
  }
  return (
    <section>
      <div className="flex flex-wrap justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold text-[var(--heading)]">
            Quick Pop Up
          </h1>
          <p className="mt-3 text-[var(--muted)]">Popups · {items.length}</p>
        </div>
        <button className={primaryClass} onClick={() => open()}>
          Create Pop Up
        </button>
      </div>
      <Notice
        error={error}
        message={message}
        dismiss={() => {
          setError("");
          setMessage("");
        }}
      />
      <DataTable
        headings={[
          "Popup Name / Title",
          "Popup Type",
          "Design",
          "Display Page",
          "Trigger",
          "Status",
          "Created",
          "Actions",
        ]}
      >
        {!items.length && (
          <EmptyRow columns={8}>
            {loading ? "Loading…" : "No popups yet. Create your first popup."}
          </EmptyRow>
        )}
        {items.map((item) => (
          <tr key={item.id}>
            <td className="p-4">{item.name}</td>
            <td className="p-4">{item.type}</td>
            <td className="p-4">{item.design}</td>
            <td className="p-4">{item.page}</td>
            <td className="min-w-48 p-4">{popupSummary(item)}</td>
            <td className="p-4">
              <button
                type="button"
                role="switch"
                aria-checked={item.status === "Active"}
                disabled={busy}
                onClick={() => action(item, "status")}
                className={buttonClass}
              >
                {item.status}
              </button>
            </td>
            <td className="p-4">{dateText(item.createdAt)}</td>
            <td className="p-4">
              <Actions
                onEdit={() => open(item)}
                onDelete={() => action(item, "delete")}
              >
                <button onClick={() => setPreview(item)}>Preview</button>
                <button
                  disabled={busy}
                  onClick={() => action(item, "duplicate")}
                >
                  Duplicate
                </button>
              </Actions>
            </td>
          </tr>
        ))}
      </DataTable>
      {draft && !preview && (
        <Dialog
          drawer
          title={draft.id ? "Edit Pop Up" : "Create Pop Up"}
          busy={busy}
          onClose={() => setDraft(null)}
        >
          <form onSubmit={save} className="space-y-6">
            <Notice error={formError} />
            <Field label="Popup Name *">
              <input
                required
                maxLength={180}
                value={draft.name}
                onChange={(e) => change({ name: e.target.value })}
                className={fieldClass}
              />
            </Field>
            <Field label="Popup Type *">
              <select
                value={draft.type}
                onChange={(e) => change({ type: e.target.value })}
                className={fieldClass}
              >
                <option>Right Sidebar</option>
                <option>Screen Modal</option>
              </select>
            </Field>
            <Field label="Design Type *">
              <select
                value={draft.design}
                onChange={(e) =>
                  change({
                    design: e.target.value,
                    ...(e.target.value === "Custom Content"
                      ? { image: null, destination: "" }
                      : {}),
                  })
                }
                className={fieldClass}
              >
                <option>Image</option>
                <option>Custom Content</option>
              </select>
            </Field>
            {draft.design === "Image" ? (
              <>
                <Field label="Image * · maximum 4 MB">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={busy}
                    onChange={upload}
                    className={fieldClass}
                  />
                </Field>
                {draft.image && (
                  <div>
                    <img
                      src={draft.image.dataUrl}
                      alt="Popup preview"
                      className="max-h-60 rounded-lg object-contain"
                    />
                    <button
                      type="button"
                      className={buttonClass}
                      onClick={() => change({ image: null })}
                    >
                      Remove image
                    </button>
                  </div>
                )}
                <Field label="Destination Link">
                  <input
                    type="url"
                    maxLength={500}
                    value={draft.destination}
                    onChange={(e) => change({ destination: e.target.value })}
                    className={fieldClass}
                  />
                </Field>
              </>
            ) : (
              <>
                <Field label="Title *">
                  <input
                    required
                    maxLength={220}
                    value={draft.title}
                    onChange={(e) => change({ title: e.target.value })}
                    className={fieldClass}
                  />
                </Field>
                <Field label="Body *">
                  <textarea
                    required
                    maxLength={10000}
                    rows={7}
                    value={draft.body}
                    onChange={(e) => change({ body: e.target.value })}
                    className={fieldClass}
                  />
                </Field>
                <Field label="Footer">
                  <textarea
                    maxLength={500}
                    rows={2}
                    value={draft.footer}
                    onChange={(e) => change({ footer: e.target.value })}
                    className={fieldClass}
                  />
                </Field>
              </>
            )}
            <Field label="Display Page *">
              <select
                value={draft.page}
                onChange={(e) => change({ page: e.target.value })}
                className={fieldClass}
              >
                {[
                  "Home",
                  "Academic",
                  "Courses",
                  "Admissions",
                  "News",
                  "About Us",
                  "Contact",
                ].map((page) => (
                  <option key={page}>{page}</option>
                ))}
              </select>
            </Field>
            <fieldset className="grid gap-4 rounded-lg border border-[var(--border)] p-4 sm:grid-cols-2">
              <legend className="font-bold text-[var(--heading)]">
                Display Trigger
              </legend>
              <Field label="Show After">
                <input
                  type="number"
                  min={1}
                  max={2147483}
                  value={draft.delay ?? ""}
                  onChange={(e) =>
                    change({
                      delay: e.target.value,
                      ...(e.target.value ? { scroll: "" } : {}),
                    })
                  }
                  className={fieldClass}
                />
              </Field>
              <Field label="Time Unit">
                <select
                  value={draft.delayUnit}
                  onChange={(e) => change({ delayUnit: e.target.value })}
                  className={fieldClass}
                >
                  <option value="seconds">Seconds</option>
                  <option value="minutes">Minutes</option>
                </select>
              </Field>
              <Field label="Show After Scroll (%)">
                <input
                  type="number"
                  min={1}
                  max={100}
                  disabled={Boolean(draft.delay)}
                  value={draft.scroll ?? ""}
                  onChange={(e) => change({ scroll: e.target.value })}
                  className={fieldClass}
                />
              </Field>
            </fieldset>
            <fieldset className="grid gap-4 rounded-lg border border-[var(--border)] p-4 sm:grid-cols-2">
              <legend className="font-bold text-[var(--heading)]">
                Repeat Frequency
              </legend>
              <Field label="Maximum Displays">
                <input
                  required
                  type="number"
                  min={1}
                  max={1000}
                  value={draft.maxDisplays}
                  onChange={(e) => change({ maxDisplays: e.target.value })}
                  className={fieldClass}
                />
              </Field>
              <Field label="Within Every">
                <input
                  required
                  type="number"
                  min={1}
                  max={8760}
                  value={draft.window}
                  onChange={(e) => change({ window: e.target.value })}
                  className={fieldClass}
                />
              </Field>
              <Field label="Window Unit">
                <select
                  value={draft.windowUnit}
                  onChange={(e) => change({ windowUnit: e.target.value })}
                  className={fieldClass}
                >
                  <option value="hours">Hours</option>
                  <option value="days">Days</option>
                </select>
              </Field>
            </fieldset>
            <p className="text-sm text-[var(--muted)]">{popupSummary(draft)}</p>
            <Field label="Status">
              <select
                value={draft.status}
                onChange={(e) => change({ status: e.target.value })}
                className={fieldClass}
              >
                <option>Inactive</option>
                <option>Active</option>
              </select>
            </Field>
            <div className="flex flex-wrap gap-3">
              <button type="submit" disabled={busy} className={primaryClass}>
                {busy ? "Saving..." : "Save Pop Up"}
              </button>
              <button
                type="button"
                disabled={busy}
                className={buttonClass}
                onClick={showPreview}
              >
                Preview Pop Up
              </button>
            </div>
          </form>
        </Dialog>
      )}
      {preview && (
        <PopupView popup={preview} onClose={() => setPreview(null)} />
      )}
    </section>
  );
}
