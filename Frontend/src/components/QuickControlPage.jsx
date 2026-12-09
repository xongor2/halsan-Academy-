import { useCallback, useEffect, useState } from "react";
import {
  announceSiteChange,
  readImage,
  settingsApi,
  writeSettings,
} from "../services/settingsApi.js";
import { heroDefaults } from "../services/siteContent.js";
import {
  Dialog,
  Field,
  Notice,
  buttonClass,
  fieldClass,
  primaryClass,
} from "./SettingsShared.jsx";

const platforms = [
  "Facebook",
  "Instagram",
  "X",
  "LinkedIn",
  "YouTube",
  "TikTok",
];
export default function QuickControlPage() {
  const [hero, setHero] = useState(heroDefaults);
  const [social, setSocial] = useState({});
  const [editor, setEditor] = useState(null);
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [message, setMessage] = useState("");
  const load = useCallback(async () => {
    try {
      const [savedHero, savedSocial] = await Promise.all([
        settingsApi("/public/hero"),
        settingsApi("/public/social"),
      ]);
      setHero(savedHero || heroDefaults);
      setSocial(savedSocial);
      setError("");
    } catch (failure) {
      setError(failure.message);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  function open(type) {
    setEditor(type);
    setDraft(structuredClone(type === "hero" ? hero : social));
    setFormError("");
  }
  async function upload(event) {
    const selected = Array.from(event.target.files);
    event.target.value = "";
    if (draft.slides.length + selected.length > 6) {
      setFormError("At most six images are allowed.");
      return;
    }
    setBusy(true);
    setFormError("");
    try {
      const images = await Promise.all(
        selected.map((file) => readImage(file, 2)),
      );
      setDraft((current) => ({
        ...current,
        slides: [...current.slides, ...images],
      }));
    } catch (failure) {
      setFormError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  async function save(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setFormError("");
    try {
      let payload = draft;
      if (editor === "hero") {
        const slides = await Promise.all(
          draft.slides.map(async (slide) => {
            if (slide.dataUrl.startsWith("data:")) return slide;
            const response = await fetch(slide.dataUrl);
            if (!response.ok) throw new Error("Unable to load a slider image.");
            const blob = await response.blob();
            return readImage(
              new File([blob], slide.name, { type: blob.type }),
              2,
            );
          }),
        );
        payload = { ...draft, slides };
      }
      const saved = await writeSettings("/admin/" + editor, payload, "PUT");
      if (editor === "hero") setHero(saved);
      else setSocial(saved);
      setEditor(null);
      setMessage("Changes saved.");
      announceSiteChange();
    } catch (failure) {
      setFormError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section>
      <h1 className="font-heading text-3xl font-bold text-[var(--heading)]">
        Quick Control
      </h1>
      <p className="mt-3 text-[var(--muted)]">
        Manage the homepage hero and footer social links.
      </p>
      <Notice
        error={error}
        message={message}
        dismiss={() => {
          setError("");
          setMessage("");
        }}
      />
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <button
          onClick={() => open("hero")}
          className="brand-card p-7 text-left"
        >
          <h2 className="font-heading text-xl font-bold text-[var(--heading)]">
            Hero Section
          </h2>
          <p className="mt-3 leading-7 text-[var(--muted)]">
            Manage the main heading, introduction, and slider images at the top
            of the website.
          </p>
          <p className="mt-5 font-bold text-[var(--accent-text)]">
            {hero.slides.length} slides · Edit hero →
          </p>
        </button>
        <button
          onClick={() => open("social")}
          className="brand-card p-7 text-left"
        >
          <h2 className="font-heading text-xl font-bold text-[var(--heading)]">
            Social Links
          </h2>
          <p className="mt-3 leading-7 text-[var(--muted)]">
            Manage the connected social platforms in the website footer.
          </p>
          <p className="mt-5 font-bold text-[var(--accent-text)]">
            {Object.values(social).filter(Boolean).length} connected platforms ·
            Edit links →
          </p>
        </button>
      </div>
      {editor && (
        <Dialog
          title={editor === "hero" ? "Hero Section" : "Social Links"}
          busy={busy}
          onClose={() => setEditor(null)}
        >
          <form onSubmit={save} className="space-y-5">
            <Notice error={formError} />
            {editor === "hero" ? (
              <>
                <Field label="Sub title">
                  <input
                    maxLength={160}
                    value={draft.subtitle}
                    onChange={(e) =>
                      setDraft({ ...draft, subtitle: e.target.value })
                    }
                    className={fieldClass}
                  />
                </Field>
                <Field label="Title">
                  <input
                    maxLength={240}
                    value={draft.title}
                    onChange={(e) =>
                      setDraft({ ...draft, title: e.target.value })
                    }
                    className={fieldClass}
                  />
                </Field>
                <Field label="Description">
                  <textarea
                    rows={4}
                    maxLength={1500}
                    value={draft.description}
                    onChange={(e) =>
                      setDraft({ ...draft, description: e.target.value })
                    }
                    className={fieldClass}
                  />
                </Field>
                <Field label="Slider Images · JPG, PNG, WebP · 2 MB each · maximum 6">
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    disabled={busy || draft.slides.length >= 6}
                    onChange={upload}
                    className={fieldClass}
                  />
                </Field>
                <ol className="grid gap-4 sm:grid-cols-2">
                  {draft.slides.map((slide, index) => (
                    <li
                      key={index}
                      className="rounded-lg border border-[var(--border)] p-3"
                    >
                      <img
                        src={slide.dataUrl}
                        alt={"Slide " + (index + 1)}
                        className="aspect-video w-full rounded object-cover"
                      />
                      <p className="mt-2 truncate text-sm">
                        {index + 1}. {slide.name}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busy || index === 0}
                          className={buttonClass}
                          onClick={() => {
                            const slides = [...draft.slides];
                            [slides[index - 1], slides[index]] = [
                              slides[index],
                              slides[index - 1],
                            ];
                            setDraft({ ...draft, slides });
                          }}
                        >
                          Move up
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          className={buttonClass}
                          onClick={() =>
                            setDraft({
                              ...draft,
                              slides: draft.slides.filter(
                                (_, i) => i !== index,
                              ),
                            })
                          }
                        >
                          Remove
                        </button>
                      </div>
                    </li>
                  ))}
                </ol>
              </>
            ) : (
              platforms.map((platform) => (
                <Field
                  key={platform}
                  label={platform === "X" ? "X (Twitter)" : platform}
                >
                  <input
                    type="url"
                    maxLength={500}
                    value={draft[platform] || ""}
                    placeholder="https://"
                    onChange={(e) =>
                      setDraft({ ...draft, [platform]: e.target.value })
                    }
                    className={fieldClass}
                  />
                </Field>
              ))
            )}
            <div className="flex gap-3">
              <button type="submit" disabled={busy} className={primaryClass}>
                {busy ? "Saving..." : "Save Changes"}
              </button>
              <button
                type="button"
                disabled={busy}
                className={buttonClass}
                onClick={() => setEditor(null)}
              >
                Cancel
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </section>
  );
}
