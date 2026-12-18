const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const source = fs.readFileSync(
  path.join(__dirname, "../ios/App/App/GeolocationBridge.js"),
  "utf8",
);

function page(origin, withHandler = true, iframe = true) {
  const messages = [];
  const original = { original: true };
  const navigator = { geolocation: original };
  const listeners = {};
  const window = {
    location: { origin },
    top: null,
    addEventListener: (name, callback) => (listeners[name] = callback),
  };
  window.top = iframe ? {} : window;
  if (withHandler) {
    window.webkit = {
      messageHandlers: {
        hemocioneGeolocation: { postMessage: (message) => messages.push(message) },
      },
    };
  }
  const context = vm.createContext({ window, navigator, setTimeout, clearTimeout });
  return { context, window, navigator, original, messages, listeners };
}

test("does not install outside allowed hosts or without native handler", () => {
  for (const p of [
    page("https://example.com"),
    page("https://ondedoar.hemocione.com.br", false),
    page("https://ondedoar.hemocione.com.br", true, false),
    page("http://ondedoar.hemocione.com.br"),
    page("https://ondedoar.hemocione.com.br:444"),
    page("https://evilhemocione.com.br"),
    page("https://hemocione.com.br"),
    page("https://localhost"),
  ]) {
    vm.runInContext(source, p.context);
    assert.equal(p.navigator.geolocation, p.original);
    assert.equal(p.window.__hemocioneGeolocation, undefined);
    assert.deepEqual(p.messages, []);
  }
});

test("allowed hosts request and resolve a current position", () => {
  for (const origin of ["https://ondedoar.hemocione.com.br", "https://copa.hemocione.com.br"]) {
    const p = page(origin);
    vm.runInContext(source, p.context);
    const options = { timeout: 500 };
    let result;
    p.navigator.geolocation.getCurrentPosition((position) => (result = position), null, options);
    const message = p.messages[0];
    assert.equal(message.action, "getCurrentPosition");
    assert.equal(typeof message.id, "number");
    assert.equal(message.options.enableHighAccuracy, false);
    assert.equal(message.options.timeout, options.timeout);
    assert.equal(message.options.maximumAge, null);
    const position = { coords: { latitude: 1 }, timestamp: 42 };
    p.window.__hemocioneGeolocation.resolve(message.id, position);
    assert.deepEqual(result, position);
  }
});

test("reject provides geolocation error constants and values", () => {
  const p = page("https://ondedoar.hemocione.com.br");
  vm.runInContext(source, p.context);
  let error;
  p.navigator.geolocation.getCurrentPosition(null, (e) => (error = e));
  p.window.__hemocioneGeolocation.reject(p.messages[0].id, { code: 1, message: "denied" });
  assert.equal(error.code, 1);
  assert.equal(error.message, "denied");
  assert.equal(error.PERMISSION_DENIED, 1);
  assert.equal(error.POSITION_UNAVAILABLE, 2);
  assert.equal(error.TIMEOUT, 3);
});

test("finite timeout rejects and ignores a late resolve", async () => {
  const p = page("https://ondedoar.hemocione.com.br");
  vm.runInContext(source, p.context);
  let error;
  let success = false;
  p.navigator.geolocation.getCurrentPosition(() => (success = true), (e) => (error = e), { timeout: 10 });
  const id = p.messages[0].id;
  await new Promise((resolve) => setTimeout(resolve, 25));
  p.window.__hemocioneGeolocation.resolve(id, {});
  assert.equal(error.code, 3);
  assert.equal(error.message, "Timeout expired");
  assert.equal(success, false);
});

test("watch receives positions until clearWatch", () => {
  const p = page("https://ondedoar.hemocione.com.br");
  vm.runInContext(source, p.context);
  const seen = [];
  const id = p.navigator.geolocation.watchPosition((position) => seen.push(position));
  assert.equal(typeof id, "number");
  p.window.__hemocioneGeolocation.resolve(id, { n: 1 });
  p.window.__hemocioneGeolocation.resolve(id, { n: 2 });
  p.navigator.geolocation.clearWatch(id);
  assert.equal(p.messages[1].action, "clearWatch");
  assert.equal(p.messages[1].id, id);
  p.window.__hemocioneGeolocation.resolve(id, { n: 3 });
  assert.deepEqual(seen.map((x) => x.n), [1, 2]);
});

test("pagehide clears native state and repeated script injection is idempotent", () => {
  const p = page("https://ondedoar.hemocione.com.br");
  vm.runInContext(source, p.context);
  const installed = p.navigator.geolocation;
  vm.runInContext(source, p.context);
  assert.equal(p.navigator.geolocation, installed);
  let result;
  installed.getCurrentPosition((position) => (result = position));
  assert.equal(p.messages.length, 1);
  p.window.__hemocioneGeolocation.resolve(p.messages[0].id, { ok: true });
  assert.equal(result.ok, true);
  p.listeners.pagehide();
  assert.equal(p.messages[1].action, "clearAll");
});
