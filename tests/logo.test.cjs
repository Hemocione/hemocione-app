const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const logo = fs.readFileSync(
  path.join(__dirname, "../public/logos/principal-horizontal-cionepreto.svg"),
  "utf8"
);

test("o sorriso da logo cionepreto usa branco", () => {
  assert.match(logo, /<ellipse\s+cx="16"\s+cy="33"\s+rx="12"\s+ry="9"\s+fill="#FFFFFF"\s*\/>/);
  assert.doesNotMatch(logo, /<ellipse[^>]*fill="#221B1E"/);
});
