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
  const originalQuery = async (descriptor) => ({ originalQuery: descriptor.name });
  const navigator = {
    geolocation: original,
    permissions: { query: originalQuery },
  };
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
  let now = 0;
  let timerId = 1;
  const timers = new Map();
  const fakeSetTimeout = (callback, delay) => {
    const id = timerId++;
    timers.set(id, { callback, at: now + delay });
    return id;
  };
  const fakeClearTimeout = (id) => timers.delete(id);
  function advance(ms) {
    now += ms;
    for (const [id, timer] of [...timers]) {
      if (timer.at <= now) {
        timers.delete(id);
        timer.callback();
      }
    }
  }
  const context = vm.createContext({ window, navigator, setTimeout: fakeSetTimeout, clearTimeout: fakeClearTimeout });
  return { context, window, navigator, original, originalQuery, messages, listeners, advance, timers };
}

const isDoc = (doc) => /^[0-9a-f]{32}$/.test(doc);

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
    assert.equal(isDoc(message.doc), true);
    assert.equal(typeof message.id, "number");
    assert.equal(message.options.enableHighAccuracy, false);
    assert.equal(message.options.timeout, options.timeout);
    assert.equal(message.options.maximumAge, null);
    const position = { coords: { latitude: 1 }, timestamp: 42 };
    p.window.__hemocioneGeolocation.resolve(message.doc, message.id, position);
    assert.deepEqual(result, position);
  }
});

test("reject provides geolocation error constants and values", () => {
  const p = page("https://ondedoar.hemocione.com.br");
  vm.runInContext(source, p.context);
  let error;
  p.navigator.geolocation.getCurrentPosition(null, (e) => (error = e));
  p.window.__hemocioneGeolocation.reject(p.messages[0].doc, p.messages[0].id, { code: 1, message: "denied" });
  assert.equal(error.code, 1);
  assert.equal(error.message, "denied");
  assert.equal(error.PERMISSION_DENIED, 1);
  assert.equal(error.POSITION_UNAVAILABLE, 2);
  assert.equal(error.TIMEOUT, 3);
});

test("timeout starts at acquisition and cancels native request", () => {
  const p = page("https://ondedoar.hemocione.com.br");
  vm.runInContext(source, p.context);
  let error;
  let success = false;
  p.navigator.geolocation.getCurrentPosition(() => (success = true), (e) => (error = e), { timeout: 10000 });
  const id = p.messages[0].id;
  p.advance(20000);
  assert.equal(error, undefined);
  p.window.__hemocioneGeolocation.acquiring(p.messages[0].doc, id);
  p.advance(10000);
  p.window.__hemocioneGeolocation.resolve(p.messages[0].doc, id, {});
  assert.equal(error.code, 3);
  assert.equal(error.message, "Timeout expired");
  assert.equal(success, false);
  assert.equal(p.messages[1].action, "cancel");
  assert.equal(p.messages[1].doc, p.messages[0].doc);
  assert.equal(p.messages[1].id, id);
});

test("ignores resolve, reject, and acquiring calls from another document", () => {
  const p = page("https://ondedoar.hemocione.com.br");
  vm.runInContext(source, p.context);
  let failure;
  let success;
  const id = p.navigator.geolocation.getCurrentPosition((value) => (success = value), (error) => (failure = error), { timeout: 10000 });
  const doc = p.messages[0].doc;
  const otherDoc = "f".repeat(32);
  p.window.__hemocioneGeolocation.acquiring(otherDoc, id);
  p.window.__hemocioneGeolocation.resolve(otherDoc, id, { bad: true });
  p.window.__hemocioneGeolocation.reject(otherDoc, id, { code: 1 });
  p.advance(20000);
  assert.equal(success, undefined);
  assert.equal(failure, undefined);
  assert.equal(p.messages.length, 1);
  p.window.__hemocioneGeolocation.acquiring(doc, id);
  p.window.__hemocioneGeolocation.resolve(doc, id, { good: true });
  assert.deepEqual(success, { good: true });
});

test("position before timeout resolves and clears its timer", () => {
  const p = page("https://ondedoar.hemocione.com.br");
  vm.runInContext(source, p.context);
  let result;
  let error;
  const id = p.navigator.geolocation.getCurrentPosition((value) => (result = value), (value) => (error = value), { timeout: 10000 });
  const message = p.messages[0];
  p.window.__hemocioneGeolocation.acquiring(message.doc, id);
  p.advance(9999);
  p.window.__hemocioneGeolocation.resolve(message.doc, id, { coords: { latitude: 1 } });
  p.advance(1);
  assert.equal(result.coords.latitude, 1);
  assert.equal(error, undefined);
  assert.equal(p.messages.length, 1);
});

test("authorization delay does not consume the acquisition timeout", () => {
  const p = page("https://ondedoar.hemocione.com.br");
  vm.runInContext(source, p.context);
  let result;
  let error;
  const id = p.navigator.geolocation.getCurrentPosition((value) => (result = value), (value) => (error = value), { timeout: 10000 });
  const message = p.messages[0];
  p.advance(15000);
  assert.equal(error, undefined);
  p.window.__hemocioneGeolocation.acquiring(message.doc, id);
  p.advance(9999);
  p.window.__hemocioneGeolocation.resolve(message.doc, id, { ok: true });
  assert.deepEqual(result, { ok: true });
  assert.equal(error, undefined);
});

test("permission state and clearWatch messages carry the document id", async () => {
  const p = page("https://ondedoar.hemocione.com.br");
  vm.runInContext(source, p.context);
  const pending = p.navigator.permissions.query({ name: "geolocation" });
  const permissionMessage = p.messages[0];
  assert.equal(permissionMessage.action, "permissionState");
  assert.equal(isDoc(permissionMessage.doc), true);
  p.window.__hemocioneGeolocation.resolve(permissionMessage.doc, permissionMessage.id, { state: "prompt" });
  await pending;
  const watchId = p.navigator.geolocation.watchPosition(() => {});
  p.navigator.geolocation.clearWatch(watchId);
  assert.equal(p.messages[2].action, "clearWatch");
  assert.equal(p.messages[2].doc, permissionMessage.doc);
});

test("watch receives positions until clearWatch", () => {
  const p = page("https://ondedoar.hemocione.com.br");
  vm.runInContext(source, p.context);
  const seen = [];
  const id = p.navigator.geolocation.watchPosition((position) => seen.push(position));
  assert.equal(typeof id, "number");
  p.window.__hemocioneGeolocation.resolve(p.messages[0].doc, id, { n: 1 });
  p.window.__hemocioneGeolocation.resolve(p.messages[0].doc, id, { n: 2 });
  p.navigator.geolocation.clearWatch(id);
  assert.equal(p.messages[1].action, "clearWatch");
  assert.equal(p.messages[1].doc, p.messages[0].doc);
  assert.equal(p.messages[1].id, id);
  p.window.__hemocioneGeolocation.resolve(p.messages[0].doc, id, { n: 3 });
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
  p.window.__hemocioneGeolocation.resolve(p.messages[0].doc, p.messages[0].id, { ok: true });
  assert.equal(result.ok, true);
  p.listeners.pagehide();
  assert.equal(p.messages[1].action, "clearAll");
  assert.equal(p.messages[1].doc, p.messages[0].doc);
});

test("geolocation permission query posts to native and resolves with its state", async () => {
  const p = page("https://ondedoar.hemocione.com.br");
  vm.runInContext(source, p.context);
  const resultPromise = p.navigator.permissions.query({ name: "geolocation" });
  const message = p.messages[0];
  assert.equal(message.action, "permissionState");
  assert.equal(isDoc(message.doc), true);
  assert.equal(typeof message.id, "number");
  p.window.__hemocioneGeolocation.resolve(message.doc, message.id, { state: "prompt" });
  const result = await resultPromise;
  assert.equal(result.name, "geolocation");
  assert.equal(result.state, "prompt");
  assert.equal(result.onchange, null);
  assert.equal(typeof result.addEventListener, "function");
  assert.equal(typeof result.removeEventListener, "function");
});

test("position resolution grants permission and dispatches change events", async () => {
  const p = page("https://ondedoar.hemocione.com.br");
  vm.runInContext(source, p.context);
  const statusPromise = p.navigator.permissions.query({ name: "geolocation" });
  p.window.__hemocioneGeolocation.resolve(p.messages[0].doc, p.messages[0].id, { state: "prompt" });
  const status = await statusPromise;
  const events = [];
  status.onchange = (event) => events.push(["onchange", event.type]);
  status.addEventListener("change", (event) => events.push(["listener", event.type]));
  p.navigator.geolocation.getCurrentPosition(() => {});
  p.window.__hemocioneGeolocation.resolve(p.messages[1].doc, p.messages[1].id, { coords: {} });
  assert.equal(status.state, "granted");
  assert.deepEqual(events, [["onchange", "change"], ["listener", "change"]]);
});

test("permission denial updates status and dispatches change events", async () => {
  const p = page("https://ondedoar.hemocione.com.br");
  vm.runInContext(source, p.context);
  const statusPromise = p.navigator.permissions.query({ name: "geolocation" });
  p.window.__hemocioneGeolocation.resolve(p.messages[0].doc, p.messages[0].id, { state: "prompt" });
  const status = await statusPromise;
  let changes = 0;
  status.onchange = () => changes++;
  status.addEventListener("change", () => changes++);
  p.navigator.geolocation.getCurrentPosition(null, () => {});
  p.window.__hemocioneGeolocation.reject(p.messages[1].doc, p.messages[1].id, { code: 1, message: "denied" });
  assert.equal(status.state, "denied");
  assert.equal(changes, 2);
});

test("permission query delegates other names to the original query", async () => {
  const p = page("https://ondedoar.hemocione.com.br");
  vm.runInContext(source, p.context);
  const result = await p.navigator.permissions.query({ name: "notifications" });
  assert.deepEqual(result, { originalQuery: "notifications" });
  assert.deepEqual(p.messages, []);
});

test("disallowed frame preserves the original permissions object", () => {
  const p = page("https://example.com");
  const originalPermissions = p.navigator.permissions;
  vm.runInContext(source, p.context);
  assert.equal(p.navigator.permissions, originalPermissions);
  assert.equal(p.navigator.permissions.query, p.originalQuery);
});
