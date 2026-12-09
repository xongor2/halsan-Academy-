import { createHash, randomBytes } from "node:crypto";
import { Router } from "express";
import pool from "../config/database.js";
import { verifyPassword } from "../config/bootstrapAuth.js";
import sanitizeHtml from "sanitize-html";
import { pageKeys, pageSections } from '../config/adminPages.js';

const router = Router();
const permissions = [
  "announcement",
  "quick-control",
  "quick-pop-up",
  "news",
  "news-categories",
];
const audiences = ["Campus Students", "Campus Teachers", "Other Staff"];
const pages = [
  "Home",
  "Academic",
  "Courses",
  "Admissions",
  "News",
  "About Us",
  "Contact",
];
const kinds = new Set(["announcements", "popups", "news"]);
const permissionFor = {
  announcements: "announcement",
  popups: "quick-pop-up",
  news: "news",
};
const hash = (value) => createHash("sha256").update(value).digest("hex");

export async function ensureSettingsSchema() {
  const queries = [
    `CREATE TABLE IF NOT EXISTS admin_announcement_receipts (
      announcement_id INT UNSIGNED NOT NULL,user_id INT UNSIGNED NOT NULL,
      is_read BOOLEAN DEFAULT FALSE,dismissed BOOLEAN DEFAULT FALSE,
      PRIMARY KEY(announcement_id,user_id))`,
    `CREATE TABLE IF NOT EXISTS portal_accounts (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, name VARCHAR(100) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE, reference_id VARCHAR(100) NOT NULL UNIQUE,
      audience VARCHAR(40) NOT NULL, password_hash VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS portal_sessions (
      token_hash CHAR(64) PRIMARY KEY, account_type VARCHAR(10) NOT NULL, account_id INT UNSIGNED NOT NULL,
      expires_at DATETIME NOT NULL, INDEX (expires_at))`,
    `CREATE TABLE IF NOT EXISTS admin_permissions (
      admin_id INT UNSIGNED NOT NULL, permission_key VARCHAR(80) NOT NULL,
      PRIMARY KEY(admin_id, permission_key), FOREIGN KEY(admin_id) REFERENCES admin_accounts(id) ON DELETE CASCADE)`,
    `CREATE TABLE IF NOT EXISTS site_settings (
      setting_key VARCHAR(40) PRIMARY KEY, payload LONGTEXT NOT NULL,
      updated_at TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3))`,
    `CREATE TABLE IF NOT EXISTS site_documents (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, kind VARCHAR(30) NOT NULL, slug VARCHAR(240) NULL,
      payload LONGTEXT NOT NULL, creator_id INT UNSIGNED NOT NULL,
      created_at TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP(3),
      updated_at TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      UNIQUE KEY document_slug(kind,slug), INDEX(kind,updated_at))`,
    `CREATE TABLE IF NOT EXISTS news_categories (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, name VARCHAR(100) NOT NULL UNIQUE,
      description VARCHAR(500) NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS announcement_receipts (
      announcement_id INT UNSIGNED NOT NULL, user_id INT UNSIGNED NOT NULL,
      is_read BOOLEAN DEFAULT FALSE, dismissed BOOLEAN DEFAULT FALSE,
      PRIMARY KEY(announcement_id,user_id),
      FOREIGN KEY(announcement_id) REFERENCES site_documents(id) ON DELETE CASCADE,
      FOREIGN KEY(user_id) REFERENCES portal_accounts(id) ON DELETE CASCADE)`,
  ];
  for (const sql of queries) await pool.query(sql);
  await pool.execute(
    "INSERT IGNORE INTO site_settings(setting_key,payload) VALUES('news-lock','{}')",
  );
}

function fail(message, status = 400, field) {
  const error = new Error(message);
  error.status = status;
  error.field = field;
  throw error;
}
function text(value, max, field, required = false) {
  if (value != null && typeof value !== "string")
    fail("Invalid " + field, 400, field);
  const result = (value || "").trim();
  if (required && !result) fail(field + " is required.", 400, field);
  if (result.length > max) fail(field + " is too long.", 400, field);
  return result;
}
function choice(value, options, field) {
  if (!options.includes(value)) fail("Choose a valid " + field, 400, field);
  return value;
}
function integer(value, min, max, field) {
  const result = Number(value);
  if (!Number.isInteger(result) || result < min || result > max)
    fail("Invalid " + field, 400, field);
  return result;
}
function id(value) {
  return integer(value, 1, 4294967295, "ID");
}
function url(value, field = "URL", max = 500) {
  const result = text(value, max, field);
  if (result) {
    try {
      if (!["http:", "https:"].includes(new URL(result).protocol))
        throw new Error();
    } catch {
      fail("Enter a valid HTTP(S) URL.", 400, field);
    }
  }
  return result;
}
export function image(value, maxMB, field, required = false) {
  if (!value) {
    if (required) fail(field + " is required.", 400, field);
    return null;
  }
  const data = typeof value === "string" ? value : value.dataUrl;
  const match =
    typeof data === "string" &&
    data.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/);
  if (!match) fail("Choose JPG, PNG or WebP.", 400, field);
  const bytes = Buffer.from(match[2], "base64");
  const valid =
    (match[1] === "jpeg" &&
      bytes[0] === 255 &&
      bytes[1] === 216 &&
      bytes[2] === 255) ||
    (match[1] === "png" &&
      bytes
        .subarray(0, 8)
        .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) ||
    (match[1] === "webp" &&
      bytes.toString("ascii", 0, 4) === "RIFF" &&
      bytes.toString("ascii", 8, 12) === "WEBP");
  if (!valid || bytes.length > maxMB * 1024 * 1024)
    fail("Invalid image or image exceeds " + maxMB + " MB.", 400, field);
  return {
    dataUrl: data,
    name: text(value.name || "image." + match[1], 255, field),
  };
}
export function content(value) {
  if (typeof value !== "string" || Buffer.byteLength(value) > 24 * 1024 * 1024)
    fail("Content must be at most 24 MB.", 400, "content");
  const source = /<[a-z][\s\S]*>/i.test(value)
    ? value
    : "<p>" +
      value
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll("\n", "<br>") +
      "</p>";
  const clean = sanitizeHtml(source, {
    allowedTags: [
      "p",
      "div",
      "br",
      "h1",
      "h2",
      "h3",
      "strong",
      "b",
      "em",
      "i",
      "u",
      "s",
      "strike",
      "ul",
      "ol",
      "li",
      "a",
      "img",
      "blockquote",
      "pre",
      "code",
      "hr",
      "span",
    ],
    allowedAttributes: {
      a: ["href", "title"],
      img: ["src", "alt"],
      "*": ["style"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesByTag: { img: ["data"] },
    allowedStyles: { "*": { "text-align": [/^(left|center|right|justify)$/] } },
    exclusiveFilter: (frame) => frame.tag === "img" && !frame.attribs.src,
  });
  for (const match of clean.matchAll(/<img[^>]*src="([^"]*)"/g))
    image(match[1], 3, "content image", true);
  if (
    !sanitizeHtml(clean, { allowedTags: [], allowedAttributes: {} }).trim() &&
    !clean.includes("<img")
  )
    fail("Content is required.", 400, "content");
  return clean;
}
function read(row) {
  return {
    ...(typeof row.payload === 'string' || Buffer.isBuffer(row.payload) ? JSON.parse(String(row.payload)) : row.payload),
    id: row.id,
    slug: row.slug,
    creatorId: row.creator_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    author: row.author,
  };
}
async function documents(kind, connection = pool, lock = false) {
  const columns = kind === "news"
    ? "d.id,d.slug,d.creator_id,d.created_at,d.updated_at,CAST(JSON_REMOVE(d.payload,'$.content') AS CHAR) AS payload"
    : "d.*";
  const [rows] = await connection.execute(
    `SELECT ${columns}, a.name AS author FROM site_documents d LEFT JOIN admin_accounts a ON a.id=d.creator_id WHERE d.kind=? ORDER BY d.updated_at DESC,d.id DESC${lock ? " FOR UPDATE" : ""}`,
    [kind],
  );
  return rows.map(read);
}
async function documentById(kind, value, connection = pool, lock = false) {
  const [rows] = await connection.execute(
    "SELECT * FROM site_documents WHERE kind=? AND id=?" +
      (lock ? " FOR UPDATE" : ""),
    [kind, id(value)],
  );
  if (!rows.length) fail("Record not found.", 404);
  return read(rows[0]);
}
async function transaction(work) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function authenticate(req, _res, next) {
  try {
    const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    if (!token || token.length > 200) fail("Please log in.", 401);
    const [sessions] = await pool.execute(
      "SELECT * FROM portal_sessions WHERE token_hash=? AND expires_at>UTC_TIMESTAMP()",
      [hash(token)],
    );
    if (!sessions.length) fail("Your session has expired. Please log in.", 401);
    const session = sessions[0];
    const table =
      session.account_type === "admin" ? "admin_accounts" : "portal_accounts";
    const [users] = await pool.execute(
      "SELECT * FROM " + table + " WHERE id=?",
      [session.account_id],
    );
    if (!users.length) fail("Account not found.", 401);
    const account = users[0];
    let granted = [];
    let pageGrants = [];
    if (session.account_type === "admin") {
      const [rows] = await pool.execute(
        "SELECT permission_key FROM admin_permissions WHERE admin_id=?",
        [account.id],
      );
      granted = account.is_system_admin
        ? permissions
        : rows.map((row) => row.permission_key);
      if (account.is_system_admin) pageGrants = pageKeys;
      else {
        const [pages] = await pool.execute('SELECT p.page_key FROM admin_role_pages p JOIN admin_roles r ON r.id=p.role_id WHERE r.name=?', [account.role]);
        pageGrants = pages.map(row => row.page_key);
      }
    }
    req.account = {
      id: account.id,
      name: account.name,
      email: account.email,
      role: account.role,
      created_at: account.created_at,
      type: session.account_type,
      is_system_admin: Boolean(account.is_system_admin),
      audience: account.audience,
      permissions: [...new Set([...granted, ...pageGrants.filter(key => permissions.includes(key))])],
      page_permissions: pageGrants,
      page_sections: pageSections,
    };
    req.tokenHash = hash(token);
    next();
  } catch (error) {
    next(error);
  }
}
function permit(key) {
  return (req, _res, next) => {
    if (req.account?.type !== "admin" || !req.account.permissions.includes(key))
      return next(
        Object.assign(
          new Error("You do not have permission to access this page."),
          { status: 403 },
        ),
      );
    next();
  };
}
const attempts = new Map();
router.post("/auth/login", async (req, res) => {
  const address = req.ip;
  const now = Date.now();
  const attempt = attempts.get(address);
  if (attempt && attempt.expires > now && attempt.count >= 10)
    return res
      .status(429)
      .json({ message: "Too many attempts. Try again in 15 minutes." });
  attempts.set(address, {
    count: attempt?.expires > now ? attempt.count + 1 : 1,
    expires: attempt?.expires > now ? attempt.expires : now + 900000,
  });
  if (attempts.size > 10000)
    for (const [key, value] of attempts)
      if (value.expires < now) attempts.delete(key);
  const email = text(req.body.email, 255, "email", true).toLowerCase();
  const password = req.body.password;
  if (typeof password !== "string" || !password || password.length > 1024)
    fail(
      "Password is required and must be at most 1024 characters.",
      400,
      "password",
    );
  let type = "admin";
  let [rows] = await pool.execute(
    "SELECT * FROM admin_accounts WHERE email=?",
    [email],
  );
  if (!rows.length) {
    type = "portal";
    [rows] = await pool.execute("SELECT * FROM portal_accounts WHERE email=?", [
      email,
    ]);
  }
  if (!rows.length || rows[0].password_setup_pending || !verifyPassword(password, rows[0].password_hash))
    fail("Email or password is incorrect.", 401);
  const token = randomBytes(32).toString("hex");
  await pool.execute(
    "INSERT INTO portal_sessions(token_hash,account_type,account_id,expires_at) VALUES(?,?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 12 HOUR))",
    [hash(token), type, rows[0].id],
  );
  attempts.delete(address);
  res.json({ token });
});
router.get("/auth/me", authenticate, (req, res) => res.json(req.account));
router.post("/auth/logout", authenticate, async (req, res) => {
  await pool.execute("DELETE FROM portal_sessions WHERE token_hash=?", [
    req.tokenHash,
  ]);
  res.json({ ok: true });
});

router.get('/admin/announcement-roles', authenticate, permit('announcement'), async (_req,res) => {
  const [roles] = await pool.execute("SELECT name FROM admin_roles WHERE LOWER(TRIM(name))<>'main admin' ORDER BY name");
  res.json(roles.map(role => role.name));
});
router.get(
  "/admin/recipients",
  authenticate,
  permit("announcement"),
  async (req, res) => {
    const audience = text(req.query.audience, 50, "audience", true);
    if (audience.toLowerCase() === "main admin") return res.json([]);
    const query = text(req.query.search, 100, "search");
    const [rows] = await pool.execute(
      "SELECT id,name,email,CAST(id AS CHAR) AS referenceId FROM admin_accounts WHERE role=? AND (name LIKE ? OR email LIKE ? OR CAST(id AS CHAR) LIKE ?) ORDER BY name LIMIT 20",
      [audience, "%" + query + "%", "%" + query + "%", "%" + query + "%"],
    );
    res.json(rows);
  },
);

export async function validateDocument(kind, body, connection) {
  if (kind === "announcements") {
    const audience = text(body.audience, 50, "audience", true);
    if (audience.toLowerCase() === "main admin") fail("Main Admin cannot be selected as an announcement audience.",400,"audience");
    const [roles] = await connection.execute('SELECT name FROM admin_roles WHERE name=?', [audience]);
    if (!roles.length) fail('Choose an existing role.',400,'audience');
    const recipientType = choice(
      body.recipientType,
      ["Individual", "Group"],
      "recipientType",
    );
    let recipientId = null;
    let recipientName = null;
    if (recipientType === "Individual") {
      recipientId = id(body.recipientId);
      const [rows] = await connection.execute(
        "SELECT name FROM admin_accounts WHERE id=? AND role=?",
        [recipientId, audience],
      );
      if (!rows.length)
        fail("Recipient does not belong to this audience.", 400, "recipientId");
      recipientName = rows[0].name;
    }
    return {
      audience,
      recipientType,
      recipientId,
      recipientName,
      message: text(body.message, 2000, "message", true),
    };
  }
  if (kind === "popups") {
    const design = choice(body.design, ["Image", "Custom Content"], "design");
    const delay =
      body.delay === "" || body.delay == null
        ? null
        : integer(body.delay, 1, 2147483, "delay");
    return {
      name: text(body.name, 180, "name", true),
      type: choice(body.type, ["Right Sidebar", "Screen Modal"], "type"),
      design,
      image: design === "Image" ? image(body.image, 4, "image", true) : null,
      destination:
        design === "Image" ? url(body.destination, "destination") : "",
      title:
        design === "Custom Content" ? text(body.title, 220, "title", true) : "",
      body:
        design === "Custom Content" ? text(body.body, 10000, "body", true) : "",
      footer:
        design === "Custom Content" ? text(body.footer, 500, "footer") : "",
      page: choice(body.page, pages, "page"),
      delay,
      delayUnit: choice(
        body.delayUnit || "seconds",
        ["seconds", "minutes"],
        "delayUnit",
      ),
      scroll: delay
        ? null
        : body.scroll === "" || body.scroll == null
          ? null
          : integer(body.scroll, 1, 100, "scroll"),
      maxDisplays: integer(body.maxDisplays ?? 1, 1, 1000, "maxDisplays"),
      window: integer(body.window ?? 1, 1, 8760, "window"),
      windowUnit: choice(
        body.windowUnit || "days",
        ["hours", "days"],
        "windowUnit",
      ),
      status: choice(
        body.status || "Inactive",
        ["Active", "Inactive"],
        "status",
      ),
    };
  }
  let category = text(body.category, 100, "category", true);
  const status = choice(body.status, ["Draft", "Published"], "status");
  let publishedAt = body.publishedAt
    ? new Date(body.publishedAt)
    : status === "Published"
      ? new Date()
      : null;
  if (publishedAt && Number.isNaN(publishedAt.getTime()))
    fail("Invalid publication date.", 400, "publishedAt");
  await connection.execute(
    "INSERT IGNORE INTO news_categories(name) VALUES(?)",
    [category],
  );
  const [categoryRows] = await connection.execute(
    "SELECT name FROM news_categories WHERE name=?",
    [category],
  );
  category = categoryRows[0].name;
  return {
    title: text(body.title, 220, "title", true),
    category,
    excerpt: text(body.excerpt, 500, "excerpt"),
    content: content(body.content),
    status,
    publishedAt: publishedAt?.toISOString() || null,
    image: image(body.image, 3, "image"),
  };
}
function slugify(value) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 200);
}

router.use(
  "/admin/documents/:kind",
  (req, _res, next) => {
    if (!kinds.has(req.params.kind))
      return next(Object.assign(new Error("Not found."), { status: 404 }));
    req.documentKind = req.params.kind;
    next();
  },
  authenticate,
  (req, res, next) => permit(permissionFor[req.documentKind])(req, res, next),
);
router.get("/admin/documents/:kind", async (req, res) => {
  const items = await documents(req.params.kind);
  if (req.params.kind === "announcements")
    items.sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt) || b.id - a.id,
    );
  res.json(
    req.params.kind === "news"
      ? items.map(({ content: _content, ...item }) => item)
      : items,
  );
});
router.get("/admin/documents/:kind/:id", async (req, res) =>
  res.json(await documentById(req.params.kind, req.params.id)),
);
function sendImage(res, value) {
  if (!value) fail("Image not found.", 404);
  const match = value.dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  res.set("Cache-Control", "no-cache");
  res.set("X-Content-Type-Options", "nosniff");
  res.type(match[1]).send(Buffer.from(match[2], "base64"));
}
router.get("/admin/documents/:kind/:id/image", async (req, res) => {
  sendImage(res, (await documentById(req.params.kind, req.params.id)).image);
});
async function saveDocument(req, res) {
  const kind = req.params.kind;
  const savedId = await transaction(async (connection) => {
    if (kind === "news")
      await connection.execute(
        "SELECT setting_key FROM site_settings WHERE setting_key='news-lock' FOR UPDATE",
      );
    const existing = req.params.id
      ? await documentById(kind, req.params.id, connection, true)
      : null;
    const value = await validateDocument(kind, req.body, connection);
    let slug = null;
    if (kind === "news") {
      const base = slugify(
        text(req.body.slug || value.title, 240, "slug", true),
      );
      if (!base)
        fail("Slug must contain URL-safe letters or numbers.", 400, "slug");
      // Serialize slug allocation and category associations across concurrent writers.
      await connection.execute(
        "SELECT setting_key FROM site_settings WHERE setting_key='news-lock' FOR UPDATE",
      );
      let suffix = 1;
      slug = base;
      while (true) {
        const [rows] = await connection.execute(
          "SELECT id FROM site_documents WHERE kind=? AND slug=? AND id<>?",
          [kind, slug, existing?.id || 0],
        );
        if (!rows.length) break;
        slug = base + "-" + ++suffix;
      }
    }
    if (existing) {
      await connection.execute(
        "UPDATE site_documents SET payload=?,slug=?,updated_at=CURRENT_TIMESTAMP(3) WHERE id=?",
        [JSON.stringify(value), slug, existing.id],
      );
      return existing.id;
    }
    const [result] = await connection.execute(
      "INSERT INTO site_documents(kind,slug,payload,creator_id) VALUES(?,?,?,?)",
      [kind, slug, JSON.stringify(value), req.account.id],
    );
    return result.insertId;
  });
  res.json(await documentById(kind, savedId));
}
router.post("/admin/documents/:kind", saveDocument);
router.put("/admin/documents/:kind/:id", saveDocument);
router.delete("/admin/documents/:kind/:id", async (req, res) => {
  await transaction(async (connection) => {
    await documentById(req.params.kind, req.params.id, connection, true);
    await connection.execute("DELETE FROM site_documents WHERE id=?", [
      id(req.params.id),
    ]);
  });
  res.json({ ok: true });
});
router.post("/admin/documents/popups/:id/duplicate", async (req, res) => {
  const existing = await documentById("popups", req.params.id);
  const {
    id: oldId,
    createdAt,
    updatedAt,
    creatorId,
    slug,
    author,
    ...payload
  } = existing;
  const [result] = await pool.execute(
    "INSERT INTO site_documents(kind,payload,creator_id) VALUES(?,?,?)",
    [
      "popups",
      JSON.stringify({
        ...payload,
        name: existing.name.slice(0, 173) + " (copy)",
        status: "Inactive",
      }),
      req.account.id,
    ],
  );
  res.json(await documentById("popups", result.insertId));
});
router.patch("/admin/documents/popups/:id/status", async (req, res) => {
  await transaction(async (connection) => {
    const existing = await documentById(
      "popups",
      req.params.id,
      connection,
      true,
    );
    existing.status = choice(req.body.status, ["Active", "Inactive"], "status");
    await connection.execute(
      "UPDATE site_documents SET payload=?,updated_at=CURRENT_TIMESTAMP(3) WHERE id=?",
      [JSON.stringify(existing), existing.id],
    );
  });
  res.json({ ok: true });
});

router.use("/admin/news-categories", authenticate, permit("news-categories"));
async function categories() {
  const [rows] =
    await pool.query(`SELECT c.*, COUNT(d.id) AS posts FROM news_categories c
    LEFT JOIN site_documents d ON d.kind='news'
    AND JSON_UNQUOTE(JSON_EXTRACT(d.payload,'$.category')) COLLATE utf8mb4_unicode_ci=c.name COLLATE utf8mb4_unicode_ci
    GROUP BY c.id ORDER BY c.name`);
  return rows;
}
router.get("/admin/news-categories", async (_req, res) =>
  res.json(await categories()),
);
async function saveCategory(req, res) {
  const name = text(req.body.name, 100, "name", true);
  const description = text(req.body.description, 500, "description") || null;
  try {
    await transaction(async (connection) => {
      await connection.execute(
        "SELECT setting_key FROM site_settings WHERE setting_key='news-lock' FOR UPDATE",
      );
      if (req.params.id) {
        const [rows] = await connection.execute(
          "SELECT * FROM news_categories WHERE id=? FOR UPDATE",
          [id(req.params.id)],
        );
        if (!rows.length) fail("Category not found.", 404);
        await connection.execute(
          "UPDATE news_categories SET name=?,description=? WHERE id=?",
          [name, description, id(req.params.id)],
        );
        await connection.execute(
          "UPDATE site_documents SET payload=JSON_SET(payload,'$.category',?) WHERE kind='news' AND LOWER(JSON_UNQUOTE(JSON_EXTRACT(payload,'$.category')))=LOWER(?)",
          [name, rows[0].name],
        );
      } else
        await connection.execute(
          "INSERT INTO news_categories(name,description) VALUES(?,?)",
          [name, description],
        );
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY")
      fail("A category with that name already exists.", 409, "name");
    throw error;
  }
  res.json({ ok: true });
}
router.post("/admin/news-categories", saveCategory);
router.put("/admin/news-categories/:id", saveCategory);
router.delete("/admin/news-categories/:id", async (req, res) => {
  await transaction(async (connection) => {
    await connection.execute("SELECT setting_key FROM site_settings WHERE setting_key='news-lock' FOR UPDATE");
    const [result] = await connection.execute("DELETE FROM news_categories WHERE id=?", [id(req.params.id)]);
    if (!result.affectedRows) fail("Category not found.", 404);
  });
  res.json({ ok: true });
});
router.get(
  "/admin/news-category-suggestions",
  authenticate,
  permit("news"),
  async (_req, res) => {
    const [rows] = await pool.query("SELECT name FROM news_categories");
    const posts = await documents("news");
    res.json([
      ...new Set([
        "Campus",
        "Education",
        "Events",
        ...rows.map((row) => row.name),
        ...posts.map((post) => post.category),
      ]),
    ]);
  },
);

async function setting(key) {
  const [rows] = await pool.execute(
    "SELECT payload FROM site_settings WHERE setting_key=?",
    [key],
  );
  return rows.length ? JSON.parse(rows[0].payload) : null;
}
router.get("/public/hero", async (_req, res) =>
  res.json(await setting("hero")),
);
router.get("/public/social", async (_req, res) =>
  res.json((await setting("social")) || {}),
);
router.put(
  "/admin/hero",
  authenticate,
  permit("quick-control"),
  async (req, res) => {
    const data = req.body;
    if (!Array.isArray(data.slides) || data.slides.length > 6)
      fail("At most six slider images are allowed.", 400, "slides");
    const value = {
      subtitle: text(data.subtitle, 160, "subtitle"),
      title: text(data.title, 240, "title"),
      description: text(data.description, 1500, "description"),
      slides: data.slides.map((slide) => image(slide, 2, "slides", true)),
    };
    await pool.execute(
      "INSERT INTO site_settings(setting_key,payload) VALUES(?,?) ON DUPLICATE KEY UPDATE payload=VALUES(payload)",
      ["hero", JSON.stringify(value)],
    );
    res.json(value);
  },
);
router.put(
  "/admin/social",
  authenticate,
  permit("quick-control"),
  async (req, res) => {
    const value = Object.fromEntries(
      ["Facebook", "Instagram", "X", "LinkedIn", "YouTube", "TikTok"].map(
        (key) => [key, url(req.body[key], key)],
      ),
    );
    await pool.execute(
      "INSERT INTO site_settings(setting_key,payload) VALUES(?,?) ON DUPLICATE KEY UPDATE payload=VALUES(payload)",
      ["social", JSON.stringify(value)],
    );
    res.json(value);
  },
);
export function due(post) {
  return Boolean(
    post.status === "Published" &&
    post.publishedAt &&
    new Date(post.publishedAt).getTime() <= Date.now(),
  );
}
router.get("/public/news", async (_req, res) => {
  const posts = (await documents("news"))
    .filter(due)
    .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
  res.json(posts.map(({ content: _content, ...post }) => ({...post, image: post.image ? {dataUrl:'/api/settings/public/news/'+encodeURIComponent(post.slug)+'/image',name:post.image.name} : null})));
});
router.get("/public/news/:slug", async (req, res) => {
  const post = await publishedArticle(req.params.slug);
  res.json({...post,image:post.image ? {dataUrl:'/api/settings/public/news/'+encodeURIComponent(post.slug)+'/image',name:post.image.name} : null});
});
router.get("/public/news/:slug/image", async (req, res) => {
  const post = await publishedArticle(req.params.slug);
  sendImage(res, post.image);
});
async function publishedArticle(slug) {
  const [rows] = await pool.execute("SELECT d.*, a.name AS author FROM site_documents d LEFT JOIN admin_accounts a ON a.id=d.creator_id WHERE d.kind='news' AND d.slug=?", [slug]);
  const post = rows.length ? read(rows[0]) : null;
  if (!post || !due(post)) fail("Article not found.", 404);
  return post;
}
router.get("/public/popup", async (req, res) => {
  const page = choice(req.query.page, pages, "page");
  res.json(
    (await documents("popups")).find(
      (popup) => popup.status === "Active" && popup.page === page,
    ) || null,
  );
});
router.get("/public/popups/:id/image", async (req, res) => {
  const popup = await documentById("popups", req.params.id);
  if (popup.status !== "Active") fail("Image not found.", 404);
  sendImage(res, popup.image);
});

router.get("/notifications", authenticate, async (req, res) => {
  if (req.account.type !== "admin") return res.json([]);
  const [rows] = await pool.execute(
    `SELECT d.*, r.is_read FROM site_documents d
    LEFT JOIN admin_announcement_receipts r ON r.announcement_id=d.id AND r.user_id=?
    WHERE d.kind='announcements' AND (r.dismissed IS NULL OR r.dismissed=FALSE)
    AND JSON_UNQUOTE(JSON_EXTRACT(d.payload,'$.audience'))=?
    AND (JSON_UNQUOTE(JSON_EXTRACT(d.payload,'$.recipientType'))='Group' OR CAST(JSON_UNQUOTE(JSON_EXTRACT(d.payload,'$.recipientId')) AS UNSIGNED)=?)
    ORDER BY d.created_at DESC,d.id DESC`,
    [req.account.id, req.account.role, req.account.id],
  );
  res.json(rows.map((row) => ({ ...read(row), isRead: Boolean(row.is_read) })));
});
router.patch("/notifications/:id", authenticate, async (req, res) => {
  if (req.account.type !== "admin") fail("Recipient access required.", 403);
  const item = await documentById("announcements", req.params.id);
  if (
    item.audience !== req.account.role ||
    (item.recipientType === "Individual" && item.recipientId !== req.account.id)
  )
    fail("Not found.", 404);
  const action = choice(req.body.action, ["read", "dismiss"], "action");
  await pool.execute(
    `INSERT INTO admin_announcement_receipts(announcement_id,user_id,is_read,dismissed) VALUES(?,?,TRUE,?)
    ON DUPLICATE KEY UPDATE is_read=TRUE,dismissed=GREATEST(dismissed,VALUES(dismissed))`,
    [item.id, req.account.id, action === "dismiss"],
  );
  res.json({ ok: true });
});
router.use((error, _req, res, _next) => {
  if (!error.status)
    console.error("Settings API:", error.code || error.message);
  res
    .status(error.status || 500)
    .json({
      message: error.status
        ? error.message
        : "Settings could not be saved or loaded. Please try again.",
      field: error.field,
    });
});
export default router;
