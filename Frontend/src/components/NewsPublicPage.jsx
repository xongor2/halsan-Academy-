import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { settingsApi } from "../services/settingsApi.js";
import PublicHeader from "./PublicHeader.jsx";
import PublicFooter from "./PublicFooter.jsx";
import { cleanHtml } from "./RichTextEditor.jsx";
import { fieldClass, buttonClass, Notice } from "./SettingsShared.jsx";

export function NewsCard({ post }) {
  return (
    <article className="h-full overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-raised)]">
      <Link
        to={"/news/" + post.slug}
        className="block h-full focus-visible:outline-2 focus-visible:outline-[var(--accent-text)]"
      >
        {post.image ? (
          <img
            src={post.image.dataUrl}
            alt=""
            loading="lazy"
            className="aspect-video w-full object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="grid aspect-video place-items-center bg-[var(--surface)] text-5xl text-[var(--accent-text)]"
          >
            ▤
          </div>
        )}
        <div className="p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
            {post.category}
          </p>
          <p className="mt-2 text-xs text-[var(--muted)]">
            {new Date(post.publishedAt).toLocaleDateString()}
          </p>
          <h2 className="mt-3 font-heading text-xl font-bold text-[var(--heading)]">
            {post.title}
          </h2>
          <p className="mt-3 line-clamp-3 leading-7 text-[var(--muted)]">
            {post.excerpt}
          </p>
          <p className="mt-5 font-bold text-[var(--accent-text)]">Read article →</p>
        </div>
      </Link>
    </article>
  );
}

export function HomeNews() {
  const [posts, setPosts] = useState([]);
  useEffect(() => {
    let active = true;
    const load = () =>
      settingsApi("/public/news")
        .then((items) => {
          if (active) setPosts(items.slice(0, 3));
        })
        .catch(() => {});
    load();
    window.addEventListener("midnimo-site-updated", load);
    window.addEventListener("focus", load);
    return () => {
      active = false;
      window.removeEventListener("midnimo-site-updated", load);
      window.removeEventListener("focus", load);
    };
  }, []);
  if (!posts.length) return null;
  return (
    <section className="mx-auto max-w-[1280px] px-5 py-16 sm:px-8">
      <div className="mb-8 flex items-center justify-between gap-4">
        <h2 className="font-heading text-3xl font-bold text-[var(--heading)]">
          Latest News
        </h2>
        <Link className="font-bold text-[var(--accent-text)]" to="/news">
          All news →
        </Link>
      </div>
      <div className="grid gap-5 md:grid-cols-3">
        {posts.map((post) => (
          <NewsCard key={post.id} post={post} />
        ))}
      </div>
    </section>
  );
}

export default function NewsPublicPage({ dark, onToggleTheme }) {
  const { slug } = useParams();
  const [posts, setPosts] = useState([]);
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [shareMessage, setShareMessage] = useState("");
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setNotFound(false);
    setArticle(null);
    setShareMessage("");
    window.scrollTo(0, 0);
    async function load() {
      try {
        const items = await settingsApi("/public/news");
        if (active) setPosts(items);
        if (slug) {
          const post = await settingsApi(
            "/public/news/" + encodeURIComponent(slug),
          );
          if (!post?.title || typeof post.content !== 'string') throw new Error('The article response is incomplete. Please reload to try again.');
          if (active) setArticle(post);
        }
      } catch (failure) {
        if (active) {
          setNotFound(failure.status === 404);
          setError(failure.status === 404 ? "" : failure.message);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [slug]);
  const categories = [...new Set(posts.map((post) => post.category))].sort();
  const visible = posts.filter(
    (post) =>
      (!category || category === post.category) &&
      [post.title, post.excerpt, post.category]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const recent = posts.filter((post) => post.slug !== slug).slice(0, 5);
  const shareUrl = window.location.href;
  async function copyForInstagram() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareMessage(
        "Link copied. Paste it into your Instagram story link sticker, bio, or a message.",
      );
    } catch {
      setShareMessage(
        "Copy this article URL from your address bar, then paste it into Instagram.",
      );
    }
  }
  return (
    <div className="min-h-screen bg-[image:var(--page-gradient)] text-[var(--body)]">
      <PublicHeader dark={dark} onToggleTheme={onToggleTheme} />
      <main>
        {!slug && (
          <section className="bg-[var(--surface)] px-5 py-16 text-center">
            <h1 className="font-heading text-4xl font-bold text-[var(--heading)]">
              News
            </h1>
            <p className="mt-4 text-[var(--muted)]">
              Updates, stories and events from halsan Academy.
            </p>
          </section>
        )}
        <section className="mx-auto max-w-[1280px] px-5 py-12 sm:px-8 lg:px-12">
          {loading && <p role="status">Loading news…</p>}
          <Notice error={error} />
          {notFound && (
            <div>
              <h1 className="font-heading text-3xl font-bold text-[var(--heading)]">
                Article not found
              </h1>
              <Link
                className="mt-4 inline-block text-[var(--accent-text)]"
                to="/news"
              >
                ← All news
              </Link>
            </div>
          )}
          {!slug && (
            <>
              <div className="mb-8 grid gap-5 sm:grid-cols-2">
                <label className="block font-bold">
                  Search news
                  <input
                    type="search"
                    className={fieldClass + " mt-2"}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Title, excerpt or category"
                  />
                </label>
                <label className="block font-bold">
                  Category
                  <select
                    className={fieldClass + " mt-2"}
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    <option value="">All categories</option>
                    {categories.map((name) => (
                      <option key={name}>{name}</option>
                    ))}
                  </select>
                </label>
              </div>
              {!loading && !error && !visible.length && (
                <p className="text-[var(--muted)]">No news to display.</p>
              )}
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {visible.map((post) => (
                  <NewsCard key={post.id} post={post} />
                ))}
              </div>
            </>
          )}
          {article && (
            <>
              <Link
                to="/news"
                className="mb-8 inline-block font-bold text-[var(--accent-text)]"
              >
                ← All news
              </Link>
              <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_260px]">
                <article className="min-w-0">
                  <p className="text-sm font-bold text-[var(--accent-text)]">
                    {article.category}
                  </p>
                  <h1 className="mt-4 font-heading text-3xl font-bold leading-tight text-[var(--heading)] sm:text-5xl">
                    {article.title}
                  </h1>
                  <p className="my-5 text-sm text-[var(--muted)]">
                    {new Date(article.publishedAt).toLocaleString()}
                    {article.author ? " · " + article.author : ""}
                  </p>
                  {article.image && (
                    <img
                      src={article.image.dataUrl}
                      alt={article.title}
                      className="mb-8 w-full rounded-xl"
                    />
                  )}
                  <div
                    className="rich-text-content break-words"
                    dangerouslySetInnerHTML={{
                      __html: cleanHtml(article.content),
                    }}
                  />
                </article>
                <aside className="space-y-8 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
                  <section>
                    <h2 className="font-bold text-[var(--heading)]">
                      Share article
                    </h2>
                    <div className="mt-4 flex flex-wrap gap-3">
                      <a
                        className={buttonClass}
                        target="_blank"
                        rel="noopener noreferrer"
                        href={
                          "https://www.facebook.com/sharer/sharer.php?u=" +
                          encodeURIComponent(shareUrl)
                        }
                      >
                        Facebook
                      </a>
                      <a
                        className={buttonClass}
                        target="_blank"
                        rel="noopener noreferrer"
                        href={
                          "https://twitter.com/intent/tweet?url=" +
                          encodeURIComponent(shareUrl) +
                          "&text=" +
                          encodeURIComponent(article.title)
                        }
                      >
                        X
                      </a>
                      <button
                        type="button"
                        className={buttonClass}
                        onClick={copyForInstagram}
                      >
                        Instagram
                      </button>
                    </div>
                    {shareMessage && (
                      <p role="status" className="mt-4 text-sm leading-6">
                        {shareMessage}
                      </p>
                    )}
                  </section>
                  <section>
                    <h2 className="font-bold text-[var(--heading)]">
                      Recent News
                    </h2>
                    <ul className="mt-4 divide-y divide-[var(--border)]">
                      {recent.map((post) => (
                        <li key={post.id} className="py-3">
                          <Link
                            to={"/news/" + post.slug}
                            className="font-bold hover:text-[var(--accent-text)]"
                          >
                            {post.title}
                          </Link>
                          <small className="mt-1 block text-[var(--muted)]">
                            {new Date(post.publishedAt).toLocaleDateString()}
                          </small>
                        </li>
                      ))}
                    </ul>
                    <Link
                      to="/news"
                      className="mt-4 inline-block font-bold text-[var(--accent-text)]"
                    >
                      All news →
                    </Link>
                  </section>
                </aside>
              </div>
            </>
          )}
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
