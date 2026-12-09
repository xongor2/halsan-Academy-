import { useCallback, useEffect, useRef, useState } from 'react';
import { settingsApi, writeSettings } from '../services/settingsApi.js';

let scriptLoad;

function loadGoogleIdentity() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  if (!scriptLoad) {
    scriptLoad = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.onload = () => {
        const identity = window.google?.accounts?.id;
        if (identity) resolve(identity);
        else reject(new Error('Google sign-in did not load. Reload the page and try again.'));
      };
      script.onerror = () => {
        script.remove();
        scriptLoad = undefined;
        reject(new Error('Google sign-in did not load. Reload the page and try again.'));
      };
      document.head.appendChild(script);
    });
  }
  return scriptLoad;
}

export default function GoogleSignIn({ dark, onSignIn }) {
  const button = useRef(null);
  const busy = useRef(false);
  const [clientId, setClientId] = useState('');
  const [linkCredential, setLinkCredential] = useState('');
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);

  const authenticate = useCallback(async (credential, existingPassword) => {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setLinkCredential('');
    setMessage('');
    try {
      const result = await writeSettings('/auth/google', { credential, existingPassword });
      await onSignIn(result.token);
    } catch (error) {
      if (error.field === 'existingPassword') setLinkCredential(credential);
      setMessage(error.message);
    } finally {
      busy.current = false;
      setPending(false);
    }
  }, [onSignIn]);

  useEffect(() => {
    const controller = new AbortController();
    settingsApi('/auth/google', { signal: controller.signal })
      .then(config => { if (!controller.signal.aborted) setClientId(config.clientId || ''); })
      .catch(() => { /* Keep the email and password form available. */ });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!clientId) return;
    let active = true;
    const container = button.current;

    loadGoogleIdentity().then(identity => {
      if (!active) return;
      identity.initialize({
        client_id: clientId,
        callback: ({ credential }) => {
          if (active) void authenticate(credential);
        },
      });
      identity.renderButton(container, {
        type: 'standard',
        text: 'continue_with',
        theme: dark ? 'filled_black' : 'outline',
        size: 'large',
        shape: 'rectangular',
        width: Math.min(380, Math.floor(container.getBoundingClientRect().width)),
      });
    }).catch(error => {
      if (active) setMessage(error.message);
    });

    return () => {
      active = false;
      container.replaceChildren();
    };
  }, [authenticate, clientId, dark]);

  function linkAccount(event) {
    event.preventDefault();
    const password = new FormData(event.currentTarget).get('existingPassword');
    void authenticate(linkCredential, password);
  }

  if (!clientId) return null;

  return (
    <div className="google-sign-in mt-6 space-y-3 border-t border-[var(--border)] pt-5">
      <div ref={button} className="flex min-h-10 justify-center" inert={pending} />
      {pending && <p role="status" className="text-center text-sm">Continuing with Google…</p>}
      {message && <p role={linkCredential ? 'status' : 'alert'} className="text-sm text-[var(--heading)]">{message}</p>}
      {linkCredential && (
        <form className="space-y-3" onSubmit={linkAccount}>
          <label className="block text-sm font-medium text-[var(--heading)]">
            Existing Halsan Academy password
            <input name="existingPassword" type="password" autoComplete="current-password" className="brand-input mt-2 h-11 px-4" required maxLength={1024} />
          </label>
          <div className="flex flex-wrap gap-3">
            <button type="submit" className="auth-submit rounded-lg px-4 py-2 text-sm font-bold">Link Google account</button>
            <button type="button" className="auth-link px-2 text-sm" onClick={() => { setLinkCredential(''); setMessage(''); }}>Cancel</button>
          </div>
        </form>
      )}
    </div>
  );
}
