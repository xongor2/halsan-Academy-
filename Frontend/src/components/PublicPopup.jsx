import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import { settingsApi } from "../services/settingsApi.js";
import { Dialog } from "./SettingsShared.jsx";

export function popupSummary(popup) {
  const trigger = popup.delay
    ? "After " + popup.delay + " " + popup.delayUnit
    : popup.scroll
      ? "After " + popup.scroll + "% scroll"
      : "Immediately";
  return (
    trigger +
    " · " +
    popup.maxDisplays +
    " display(s) every " +
    popup.window +
    " " +
    popup.windowUnit
  );
}
export function PopupView({ popup, onClose }) {
  return (
    <Dialog
      title={popup.name}
      drawer={popup.type === "Right Sidebar"}
      onClose={onClose}
    >
      {popup.design === "Image" ? (
        popup.destination ? (
          <a href={popup.destination} target="_blank" rel="noopener noreferrer">
            <img
              src={popup.image.dataUrl}
              alt={popup.name}
              className="w-full rounded-lg"
            />
          </a>
        ) : (
          <img
            src={popup.image.dataUrl}
            alt={popup.name}
            className="w-full rounded-lg"
          />
        )
      ) : (
        <>
          <h2 className="font-heading text-2xl font-bold text-[var(--heading)]">
            {popup.title}
          </h2>
          <p className="mt-5 whitespace-pre-wrap break-words leading-8">
            {popup.body}
          </p>
          {popup.footer && (
            <p className="mt-6 border-t border-[var(--border)] pt-4 text-sm text-[var(--muted)]">
              {popup.footer}
            </p>
          )}
        </>
      )}
    </Dialog>
  );
}
function publicGroup(path, hash) {
  if (path === "/home" && hash === "#courses") return "Courses";
  if (path === "/home" || path === "/") return "Home";
  if (path === "/about") return "About Us";
  if (path === "/contact") return "Contact";
  if (path === "/news" || path.startsWith("/news/")) return "News";
  if (path === "/academic" || path.startsWith("/academic/")) return "Academic";
  if (path === "/admissions" || path.startsWith("/admissions/"))
    return "Admissions";
  // /courses belongs to the administrator in this application.
  if (path === "/public/courses" || path.startsWith("/public/courses/"))
    return "Courses";
  return null;
}
export default function PublicPopup() {
  const { pathname, hash } = useLocation();
  const [shown, setShown] = useState(null);
  const generation = useRef(0);
  useEffect(() => {
    const page = publicGroup(pathname, hash);
    const current = ++generation.current;
    let cleanup = () => {};
    setShown(null);
    if (!page) return;
    settingsApi("/public/popup?page=" + encodeURIComponent(page))
      .then((popup) => {
        if (!popup || current !== generation.current) return;
        const key = "midnimo-popup-" + popup.id + "-" + popup.updatedAt;
        const windowMs =
          popup.window * (popup.windowUnit === "days" ? 86400000 : 3600000);
        let opened = false;
        function open() {
          if (opened || current !== generation.current) return;
          try {
            const parsed = JSON.parse(localStorage.getItem(key) || "[]");
            const history = Array.isArray(parsed)
              ? parsed.filter(
                  (time) =>
                    Number.isFinite(time) && time > Date.now() - windowMs,
                )
              : [];
            if (history.length >= popup.maxDisplays) return;
            history.push(Date.now());
            localStorage.setItem(key, JSON.stringify(history));
          } catch {
            return;
          }
          opened = true;
          setShown(popup);
        }
        if (popup.delay) {
          const deadline = Date.now() + popup.delay * (popup.delayUnit === "minutes" ? 60000 : 1000);
          let timer;
          function waitForDeadline() {
            if (current !== generation.current) return;
            const remaining = deadline - Date.now();
            if (remaining <= 0) open();
            else timer = setTimeout(waitForDeadline, Math.min(remaining, 2147483647));
          }
          waitForDeadline();
          cleanup = () => clearTimeout(timer);
        } else if (popup.scroll) {
          function onScroll() {
            const height =
              document.documentElement.scrollHeight - window.innerHeight;
            const progress = height > 0 ? (window.scrollY / height) * 100 : 100;
            if (progress >= popup.scroll) open();
          }
          window.addEventListener("scroll", onScroll, { passive: true });
          onScroll();
          cleanup = () => window.removeEventListener("scroll", onScroll);
        } else open();
      })
      .catch(() => {});
    return () => {
      generation.current++;
      cleanup();
    };
  }, [pathname, hash]);
  return shown ? (
    <PopupView popup={shown} onClose={() => setShown(null)} />
  ) : null;
}
