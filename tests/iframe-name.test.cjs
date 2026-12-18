const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("iframe wrapper creates a stable random Hemocione name per instance", () => {
  const source = fs.readFileSync(path.join(__dirname, "../components/common/IframeWrapper.vue"), "utf8");
  assert.match(source, /:name="frameName"/);
  assert.match(source, /const frameName\s*=\s*createFrameName\(\)/);
  assert.match(source, /function createFrameName\(\)/);
  assert.match(source, /hemocione-frame-/);
  assert.match(source, /crypto\.getRandomValues/);
  assert.match(source, /Math\.random/);
});
