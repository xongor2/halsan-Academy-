import { useEffect, useState } from "react";
import { settingsApi, writeSettings } from "../services/settingsApi.js";
import { Dialog, Notice, buttonClass } from "./SettingsShared.jsx";

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!sessionStorage.getItem("midnimo-session")) return;
    let active = true;
    async function load() {
      try {
        const result = await settingsApi("/notifications");
        if (active) {
          setItems(result);
          setError("");
        }
      } catch (failure) {
        if (active) setError(failure.message);
      }
    }
    load();
    const timer = setInterval(load, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [open]);
  async function act(item, action) {
    try {
      await writeSettings("/notifications/" + item.id, { action }, "PATCH");
      setItems((current) =>
        action === "dismiss"
          ? current.filter((entry) => entry.id !== item.id)
          : current.map((entry) =>
              entry.id === item.id ? { ...entry, isRead: true } : entry,
            ),
      );
      if (action === "read") setSelected(item);
      else setSelected(null);
    } catch (failure) {
      setError(failure.message);
    }
  }
  const unread = items.filter((item) => !item.isRead).length;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={"Notifications, " + unread + " unread"}
        className="relative grid size-10 place-items-center rounded-lg border border-[var(--border)] text-[var(--heading)]"
      >
        <svg
          viewBox="0 0 24 24"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
        </svg>
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 rounded-full bg-[var(--accent-text)] px-1.5 text-xs font-bold text-[var(--background)]">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <Dialog
          title="Announcements"
          drawer
          onClose={() => {
            setOpen(false);
            setSelected(null);
          }}
        >
          <Notice error={error} />
          {!sessionStorage.getItem("midnimo-session") && (
            <p>Please log in to view your announcements.</p>
          )}
          {!items.length && (
            <p className="text-[var(--muted)]">No announcements yet.</p>
          )}
          {selected ? (
            <div>
              <button className={buttonClass} onClick={() => setSelected(null)}>
                ← All announcements
              </button>
              <p className="mt-5 whitespace-pre-wrap break-words leading-8">
                {selected.message}
              </p>
              <button
                className={buttonClass + " mt-5"}
                onClick={() => act(selected, "dismiss")}
              >
                Dismiss
              </button>
            </div>
          ) : (
            <ul className="space-y-4">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="rounded-lg border border-[var(--border)] p-4"
                >
                  <button
                    className="w-full text-left"
                    onClick={() => act(item, "read")}
                  >
                    <p
                      className={
                        "line-clamp-3 whitespace-pre-wrap " +
                        (!item.isRead ? "font-bold text-[var(--heading)]" : "")
                      }
                    >
                      {item.message}
                    </p>
                    <small className="mt-3 block text-[var(--muted)]">
                      {new Date(item.createdAt).toLocaleString()} ·{" "}
                      {item.isRead ? "Read" : "Unread"}
                    </small>
                  </button>
                  <button
                    className="mt-3 text-sm text-[var(--accent-text)]"
                    onClick={() => act(item, "dismiss")}
                  >
                    Dismiss
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Dialog>
      )}
    </>
  );
}
