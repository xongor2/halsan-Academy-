import { useEffect } from "react";
import { useNavigate } from "react-router";
import { settingsApi } from "../services/settingsApi.js";

export default function LogoutPage() {
  const navigate = useNavigate();
  useEffect(() => {
    let active = true;
    async function logout() {
      try {
        if (sessionStorage.getItem("midnimo-session"))
          await settingsApi("/auth/logout", { method: "POST" });
      } catch {
        /* Local credentials are removed even when the server is unavailable. */
      }
      sessionStorage.removeItem("midnimo-session");
      if (active) navigate("/login", { replace: true });
    }
    logout();
    return () => {
      active = false;
    };
  }, [navigate]);
  return <p role="status">Signing out…</p>;
}
