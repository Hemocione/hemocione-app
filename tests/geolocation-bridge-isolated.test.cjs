const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const pageTests = fs.readFileSync(path.join(__dirname, "geolocation-bridge.test.cjs"), "utf8");
const { FakeDocument, FakeEvent, environment } = (() => {
  const start = pageTests.indexOf("class FakeEvent");
  const end = pageTests.indexOf("function runPage");
  const setup = pageTests.slice(start, end).replace("function environment(", "function environment(");
  return new Function("vm", "isolatedSource", "", `${setup}; return { FakeDocument, FakeEvent, environment };`)(vm, fs.readFileSync(path.join(__dirname, "../ios/App/App/GeolocationBridgeIsolated.js"), "utf8"));
})();
const source = fs.readFileSync(path.join(__dirname, "../ios/App/App/GeolocationBridgeIsolated.js"), "utf8");
function create() { const env = environment(); return env; }

test("ignores invalid frame name and disallowed origin", () => {
  for (const env of [environment({ name: "wrong" }), environment({ origin: "https://evil.example" })]) {
    vm.runInContext(source, env.isolated);
    env.document.dispatchEvent(new FakeEvent("hemocione-geo-request", { detail: JSON.stringify({ action: "getCurrentPosition", id: 1, options: {} }) }));
    assert.equal(env.messages.length, 0);
  }
});

test("valid request posts action, id, options, doc, and frame", () => {
  const env = create();
  vm.runInContext(source, env.isolated);
  const request = { action: "getCurrentPosition", id: 4, options: { timeout: 5 } };
  env.document.dispatchEvent(new FakeEvent("hemocione-geo-request", { detail: JSON.stringify(request) }));
  assert.deepEqual(JSON.parse(JSON.stringify(env.messages[0])), { ...request, doc: env.messages[0].doc, frame: "hemocione-frame-0123456789abcdef" });
  assert.match(env.messages[0].doc, /^[0-9a-f]{32}$/);
});

test("stale deliver posts staleDelivery and does not dispatch response", () => {
  const env = create();
  vm.runInContext(source, env.isolated);
  let delivered = false;
  env.document.addEventListener("hemocione-geo-response", () => delivered = true);
  env.isolatedWindow.__hemocioneGeolocationDeliver("f".repeat(32), "{}");
  assert.equal(delivered, false);
  assert.deepEqual(JSON.parse(JSON.stringify(env.messages[0])), {
    action: "staleDelivery",
    doc: env.messages[0].doc,
    staleDoc: "f".repeat(32),
    frame: "hemocione-frame-0123456789abcdef",
  });
});

test("matching deliver dispatches the JSON response event", () => {
  const env = create();
  vm.runInContext(source, env.isolated);
  let received;
  env.document.addEventListener("hemocione-geo-response", (event) => received = event.detail);
  const request = { action: "permissionState", id: 2 };
  env.document.dispatchEvent(new FakeEvent("hemocione-geo-request", { detail: JSON.stringify(request) }));
  const doc = env.messages[0].doc;
  const response = JSON.stringify({ type: "resolve", id: 2, payload: { state: "prompt" } });
  env.isolatedWindow.__hemocioneGeolocationDeliver(doc, response);
  assert.equal(received, response);
});

test("ignores invalid request JSON and invalid request fields", () => {
  const env = create();
  vm.runInContext(source, env.isolated);
  for (const detail of ["{", JSON.stringify({ action: "bad", id: 1 }), JSON.stringify({ action: "getCurrentPosition", id: 0, options: {} })]) {
    env.document.dispatchEvent(new FakeEvent("hemocione-geo-request", { detail }));
  }
  assert.equal(env.messages.length, 0);
});

test("omits staleDoc when the received document id is invalid", () => {
  const env = create();
  vm.runInContext(source, env.isolated);
  env.isolatedWindow.__hemocioneGeolocationDeliver("invalid-doc", "{}");
  assert.equal(env.messages[0].action, "staleDelivery");
  assert.equal(Object.hasOwn(env.messages[0], "staleDoc"), false);
});
