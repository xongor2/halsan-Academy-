import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { settingsApi } from "../services/settingsApi.js";
import AnnouncementPage from "./AnnouncementPage.jsx";
import QuickControlPage from "./QuickControlPage.jsx";
import QuickPopupPage from "./QuickPopupPage.jsx";
import NewsAdminPage from "./NewsAdminPage.jsx";
import NewsCategoriesPage from "./NewsCategoriesPage.jsx";
import { Notice } from "./SettingsShared.jsx";

const routes = [
  ["/admin/announcement", "announcement", AnnouncementPage],
  ["/admin/quick-control", "quick-control", QuickControlPage],
  ["/admin/quick-pop-up", "quick-pop-up", QuickPopupPage],
  ["/admin/news-categories", "news-categories", NewsCategoriesPage],
  ["/admin/news", "news", NewsAdminPage],
];
export default function SettingsPages() {
  const { pathname } = useLocation();
  const [account, setAccount] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    setLoading(true);
    if (!sessionStorage.getItem("midnimo-session")) {
      setAccount(null);
      setError("Please log in to access Settings.");
      setLoading(false);
      return;
    }
    settingsApi("/auth/me")
      .then((user) => {
        if (active) {
          setAccount(user);
          setError("");
        }
      })
      .catch((failure) => {
        if (active) {
          setAccount(null);
          setError(failure.message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [pathname]);
  const route = routes.find(
    ([path]) => pathname === path || pathname.startsWith(path + "/"),
  );
  if (loading) return <p role="status">Checking access…</p>;
  if (!account)
    return (
      <section>
        <h1 className="font-heading text-3xl font-bold text-[var(--heading)]">
          Settings access
        </h1>
        <Notice error={error} />
        <Link to="/login" className="font-bold text-[var(--accent-text)]">
          Log in to continue →
        </Link>
      </section>
    );
  if (!route || !account.permissions.includes(route[1]))
    return <Notice error="You do not have permission to access this page." />;
  const Page = route[2];
  return <Page />;
}
