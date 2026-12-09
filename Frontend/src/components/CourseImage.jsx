import { useEffect, useState } from 'react';
import { fetchAdminImage } from '../services/api.js';

export default function CourseImage({ src, alt = '', className = '' }) {
  const protectedImage = Boolean(src && /^\/(?:admin\/individual-courses|learning\/my-courses)\//.test(src));
  const [loaded, setLoaded] = useState(null);
  useEffect(() => {
    if (!protectedImage) return;
    const controller = new AbortController();
    let objectUrl;
    setLoaded(null);
    fetchAdminImage(src, controller.signal).then(blob => {
      if (controller.signal.aborted) return;
      objectUrl = URL.createObjectURL(blob);
      setLoaded({ src, url: objectUrl });
    }).catch(() => { /* Keep the fallback visible when an image is unavailable. */ });
    return () => { controller.abort(); if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [src, protectedImage]);
  const display = protectedImage ? (loaded?.src === src ? loaded.url : null) : src;
  return display ? <img src={display} alt={alt} className={className} /> : <span role={alt ? 'img' : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true} className={`inline-grid place-items-center bg-[var(--surface)] text-[var(--muted)] ${className}`}>▣</span>;
}
