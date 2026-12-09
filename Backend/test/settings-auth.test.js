import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "node:http";
import app from "../src/app.js";
import pool from "../src/config/database.js";

test("Settings admin routes reject unauthenticated requests before database access", async () => {
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = "http://127.0.0.1:" + server.address().port + "/api/settings";
  try {
    for (const path of [
      "/admin/documents/announcements",
      "/admin/documents/popups",
      "/admin/documents/news",
      "/admin/news-categories",
      "/auth/me",
      "/notifications",
    ]) {
      const response = await fetch(base + path);
      assert.equal(response.status, 401, path);
    }
    const response = await fetch(base + "/admin/hero", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    assert.equal(response.status, 401);
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("an authenticated administrator without the specific permission is denied", async () => {
  const original = pool.execute;
  pool.execute = async (sql) => {
    if (sql.includes("portal_sessions"))
      return [[{ account_type: "admin", account_id: 9 }]];
    if (sql.includes("admin_accounts"))
      return [[{ id: 9, name: "Restricted admin", is_system_admin: false }]];
    if (sql.includes("admin_permissions") || sql.includes("admin_role_pages")) return [[]];
    throw new Error("Unexpected data access without permission");
  };
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = "http://127.0.0.1:" + server.address().port + "/api/settings";
  try {
    for (const path of [
      "/admin/documents/announcements",
      "/admin/documents/popups",
      "/admin/documents/news",
      "/admin/news-categories",
    ]) {
      const response = await fetch(base + path, {
        headers: { Authorization: "Bearer test-session" },
      });
      assert.equal(response.status, 403, path);
    }
    const response = await fetch(base + "/admin/social", {
      method: "PUT",
      headers: {
        Authorization: "Bearer test-session",
        "Content-Type": "application/json",
      },
      body: "{}",
    });
    assert.equal(response.status, 403);
  } finally {
    pool.execute = original;
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
});
