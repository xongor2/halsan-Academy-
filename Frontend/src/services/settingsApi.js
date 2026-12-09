const base =
  (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000/api" : "/api")) + "/settings";

export async function settingsApi(path, options = {}) {
  const token = sessionStorage.getItem("midnimo-session");
  const response = await fetch(base + path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...options.headers,
    },
    signal: options.signal || AbortSignal.timeout(60000),
  }).catch(() => {
    throw new Error(
      "Unable to reach the server. Check that the backend and database are running.",
    );
  });
  const result = await response.json().catch(() => {
    throw new Error('The server response could not be loaded. Please try again.');
  });
  if (!response.ok) {
    const error = new Error(
      result.message || "Unable to complete this request.",
    );
    error.status = response.status;
    error.field = result.field;
    throw error;
  }
  return result;
}
export const writeSettings = (path, value, method = "POST") =>
  settingsApi(path, { method, body: JSON.stringify(value) });
export function announceSiteChange() {
  window.dispatchEvent(new Event("midnimo-site-updated"));
}

export async function readImage(file, maxMB) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    throw new Error("Choose JPG, PNG, or WebP.");
  if (file.size > maxMB * 1024 * 1024)
    throw new Error("Each image must be at most " + maxMB + " MB.");
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ dataUrl: reader.result, name: file.name });
    reader.onerror = () => reject(new Error("Unable to read image."));
    reader.readAsDataURL(file);
  });
}
