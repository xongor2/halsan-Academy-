import { settingsApi } from "./settingsApi.js";
import { useEffect, useState } from "react";

export const heroDefaults = {
  subtitle: "Online learning with halsan Academy",
  title: "Your Mission is Our Mission",
  description:
    "Explore online courses, enroll in the subjects that interest you, and follow your progress as you learn.",
  slides: [],
};
export function useSiteResource(path, fallback) {
  const [value, setValue] = useState(fallback);
  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const result = await settingsApi(path);
        if (active) setValue(result ?? fallback);
      } catch {
        /* Keep the last public content while the server is unavailable. */
      }
    };
    refresh();
    window.addEventListener("midnimo-site-updated", refresh);
    window.addEventListener("focus", refresh);
    const timer = setInterval(refresh, 30000);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("midnimo-site-updated", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [path, fallback]);
  return value;
}
export const emptySocial = {};
