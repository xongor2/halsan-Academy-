import { useCallback, useEffect, useState } from "react";
import { settingsApi, writeSettings } from "../services/settingsApi.js";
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
  audience: "",
  recipientType: "",
  recipientId: null,
  recipientName: "",
  message: "",
});

export default function AnnouncementPage() {
  const [audiences,setAudiences] = useState([]);
  useEffect(() => { let active=true; settingsApi('/admin/announcement-roles').then(roles=>{if(active)setAudiences(roles);}).catch(failure=>{if(active)setError(failure.message);});return()=>{active=false;}; }, []);
  const [items, setItems] = useState([]);
  const [draft, setDraft] = useState(null);
  const [search, setSearch] = useState("");
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [message, setMessage] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await settingsApi("/admin/documents/announcements"));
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
    let active = true;
    if (
      !draft?.audience ||
      draft.recipientType !== "Individual" ||
      draft.recipientId
    ) {
      setPeople([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const result = await settingsApi(
          "/admin/recipients?audience=" +
            encodeURIComponent(draft.audience) +
            "&search=" +
            encodeURIComponent(search),
        );
        if (active) {
          setPeople(result);
          setFormError("");
        }
      } catch (failure) {
        if (active) setFormError(failure.message);
      } finally {
        if (active) setSearching(false);
      }
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [draft?.audience, draft?.recipientType, draft?.recipientId, search]);

  function change(values) {
    setDraft((current) => ({ ...current, ...values }));
  }
  function open(item) {
    setDraft(item || blank());
    setFormError("");
    setSearch("");
  }
  const ready =
    draft?.audience &&
    draft.recipientType &&
    (draft.recipientType === "Group" || draft.recipientId) &&
    draft.message.trim();
  async function save(event) {
    event.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    setFormError("");
    try {
      await writeSettings(
        "/admin/documents/announcements" + (draft.id ? "/" + draft.id : ""),
        draft,
        draft.id ? "PUT" : "POST",
      );
      setDraft(null);
      setMessage("Announcement saved.");
      await load();
    } catch (failure) {
      setFormError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  async function remove(item) {
    if (!confirm("Delete this announcement?")) return;
    try {
      await settingsApi("/admin/documents/announcements/" + item.id, {
        method: "DELETE",
      });
      await load();
    } catch (failure) {
      setError(failure.message);
    }
  }
  return (
    <section>
      <div className="flex flex-wrap justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold text-[var(--heading)]">
            Announcement
          </h1>
          <p className="mt-3 text-[var(--muted)]">
            Send announcements to campus students, campus teachers, or other
            staff.
          </p>
        </div>
        <button className={primaryClass} onClick={() => open()}>
          Create Announcement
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
          "Audience",
          "Recipient",
          "Message",
          "Sent By",
          "Sent At",
          "Actions",
        ]}
      >
        {!items.length && (
          <EmptyRow columns={6}>
            {loading
              ? "Loading…"
              : "No announcements yet. Create the first announcement."}
          </EmptyRow>
        )}
        {items.map((item) => (
          <tr key={item.id}>
            <td className="p-4">{item.audience}</td>
            <td className="p-4">
              {item.recipientType === "Group"
                ? "Everyone in " + item.audience
                : item.recipientName}
            </td>
            <td className="max-w-sm whitespace-pre-wrap break-words p-4">
              {item.message}
            </td>
            <td className="p-4">{item.author}</td>
            <td className="p-4">{dateText(item.createdAt)}</td>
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
          title={draft.id ? "Edit Announcement" : "Create Announcement"}
          drawer
          busy={busy}
          onClose={() => setDraft(null)}
        >
          <form onSubmit={save} className="space-y-5">
            <Notice error={formError} />
            <Field label="Audience *">
              <select
                required
                value={draft.audience}
                onChange={(e) => {
                  change({
                    audience: e.target.value,
                    recipientType: "",
                    recipientId: null,
                    recipientName: "",
                  });
                  setSearch("");
                }}
                className={fieldClass}
              >
                <option value="">Select audience</option>
                {audiences.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </Field>
            {draft.audience && (
              <Field label="Send To *">
                <select
                  required
                  value={draft.recipientType}
                  onChange={(e) =>
                    change({
                      recipientType: e.target.value,
                      recipientId: null,
                      recipientName: "",
                    })
                  }
                  className={fieldClass}
                >
                  <option value="">Select recipient type</option>
                  <option>Individual</option>
                  <option>Group</option>
                </select>
              </Field>
            )}
            {draft.recipientType === "Individual" &&
              (draft.recipientId ? (
                <div className="rounded-lg bg-[var(--surface)] p-4">
                  {draft.recipientName}
                  <button
                    type="button"
                    className="ml-4 font-bold text-[var(--accent-text)]"
                    onClick={() =>
                      change({ recipientId: null, recipientName: "" })
                    }
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div>
                  <Field label="Search recipients">
                    <input
                      className={fieldClass}
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Name, email or reference ID"
                    />
                  </Field>
                  <p className="mt-2 text-sm text-[var(--muted)]">
                    {searching
                      ? "Searching…"
                      : !people.length
                        ? "No matching people."
                        : ""}
                  </p>
                  <ul className="mt-2 space-y-2">
                    {people.map((person) => (
                      <li key={person.id}>
                        <button
                          type="button"
                          className={buttonClass + " w-full text-left"}
                          onClick={() =>
                            change({
                              recipientId: person.id,
                              recipientName: person.name,
                            })
                          }
                        >
                          {person.name}
                          <small className="block">
                            {person.referenceId || person.email}
                          </small>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            {(draft.recipientType === "Group" || draft.recipientId) && (
              <Field label="Message *">
                <textarea
                  required
                  maxLength={2000}
                  rows={6}
                  value={draft.message}
                  onChange={(e) => change({ message: e.target.value })}
                  className={fieldClass}
                />
                <small>{draft.message.length}/2000</small>
              </Field>
            )}
            <button
              type="submit"
              disabled={!ready || busy}
              className={primaryClass}
            >
              {busy ? "Saving..." : draft.id ? "Save Changes" : "Submit"}
            </button>
          </form>
        </Dialog>
      )}
    </section>
  );
}
