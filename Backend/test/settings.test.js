import assert from "node:assert/strict";
import test from "node:test";
import {
  content,
  due,
  image,
  validateDocument,
} from "../src/routes/settingsRoutes.js";

const popup = {
  name: "Open day",
  type: "Screen Modal",
  design: "Custom Content",
  title: "Welcome",
  body: "Join us",
  page: "Home",
  maxDisplays: 1,
  window: 1,
  windowUnit: "days",
  status: "Inactive",
};

test("group announcements do not require or retain a person ID", async () => {
  const result = await validateDocument(
    "announcements",
    {
      audience: "Campus Students",
      recipientType: "Group",
      recipientId: 123,
      message: " Hello ",
    },
    { execute: async () => [[{name:"Campus Students"}]] },
  );
  assert.equal(result.message, "Hello");
  assert.equal(result.recipientId, null);
});

test("an individual recipient must belong to the selected audience", async () => {
  const connection = {
    execute: async (_sql, values) => {
      if (_sql.includes("admin_roles")) return [[{name:"Campus Teachers"}]];
      assert.deepEqual(values, [12, "Campus Teachers"]);
      return [[]];
    },
  };
  await assert.rejects(
    validateDocument(
      "announcements",
      {
        audience: "Campus Teachers",
        recipientType: "Individual",
        recipientId: 12,
        message: "Hello",
      },
      connection,
    ),
    /does not belong/,
  );
});

test("announcement fields reject invalid audiences and oversized messages", async () => {
  await assert.rejects(
    validateDocument("announcements", { audience: "Administrator" }, {execute:async()=>[[]]}),
    /existing role/,
  );
  await assert.rejects(
    validateDocument(
      "announcements",
      {
        audience: "Other Staff",
        recipientType: "Group",
        message: "a".repeat(2001),
      },
      {execute:async()=>[[{name:"Other Staff"}]]},
    ),
    /too long/,
  );
});

test("popup delay overrides scroll and custom content clears stale images", async () => {
  const result = await validateDocument(
    "popups",
    {
      ...popup,
      delay: 3,
      scroll: 40,
      image: { dataUrl: "invalid" },
      destination: "javascript:alert(1)",
    },
    {},
  );
  assert.equal(result.scroll, null);
  assert.equal(result.image, null);
  assert.equal(result.destination, "");
});

test("popup repeat bounds, page targeting and image requirements are enforced", async () => {
  for (const changes of [
    { maxDisplays: 0 },
    { window: 8761 },
    { scroll: 101 },
    { delay: -1 },
    { page: "Dashboard" },
    { design: "Image", image: null },
  ]) {
    await assert.rejects(
      validateDocument("popups", { ...popup, ...changes }, {}),
    );
  }
});

test("image validation checks signatures and size, not only the data URL MIME", () => {
  assert.throws(
    () => image("data:image/png;base64,aGVsbG8=", 2, "image"),
    /Invalid image/,
  );
  const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0]);
  assert.ok(
    image("data:image/png;base64," + png.toString("base64"), 2, "image"),
  );
  assert.throws(
    () => image("data:image/png;base64," + png.toString("base64"), 0, "image"),
    /exceeds/,
  );
});

test("rich content removes script execution and unsafe attributes", () => {
  const result = content(
    '<p onclick="alert(1)">Hello<script>alert(2)</script><a href="javascript:alert(1)">link</a></p>',
  );
  assert.ok(!result.includes("onclick"));
  assert.ok(!result.includes("<script"));
  assert.ok(!result.includes("javascript:"));
  assert.ok(result.includes("Hello"));
  assert.throws(() => content("<p> </p>"), /required/);
});

test("legacy plain text is escaped and remains readable", () => {
  assert.equal(
    content("Hello & welcome\nSecond paragraph"),
    "<p>Hello &amp; welcome<br />Second paragraph</p>",
  );
});

test("only due published news is visible", () => {
  assert.equal(due({ status: "Draft", publishedAt: "2020-01-01" }), false);
  assert.equal(due({ status: "Published", publishedAt: "2099-01-01" }), false);
  assert.equal(due({ status: "Published", publishedAt: "2020-01-01" }), true);
  assert.equal(due({ status: "Published", publishedAt: null }), false);
});

test("an image without a safe source is not meaningful content", () => {
  assert.throws(() => content('<img src="javascript:alert(1)">'), /required/);
});
