const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "../ios/App/App/GeolocationBridge.js"), "utf8");
const isolatedSource = fs.readFileSync(path.join(__dirname, "../ios/App/App/GeolocationBridgeIsolated.js"), "utf8");

class FakeEvent {
  constructor(type, options = {}) { this.type = type; this.detail = options.detail; }
}
class FakeDocument {
  constructor() { this.listeners = new Map(); }
  addEventListener(type, listener) { const listeners = this.listeners.get(type) || []; listeners.push(listener); this.listeners.set(type, listeners); }
  dispatchEvent(event) { for (const listener of this.listeners.get(event.type) || []) listener(event); return true; }
}
function environment({ origin = "https://ondedoar.hemocione.com.br", iframe = true, name = "hemocione-frame-0123456789abcdef" } = {}) {
  const document = new FakeDocument();
  const listeners = {};
  const window = { location: { origin }, name, addEventListener: (type, callback) => listeners[type] = callback };
  window.top = iframe ? {} : window;
  const navigator = { geolocation: {}, permissions: { query: async () => ({ original: true }) } };
  const messages = [];
  let now = 0;
  let timerId = 1;
  const timers = new Map();
  const fakeSetTimeout = (callback, delay) => { const id = timerId++; timers.set(id, { callback, at: now + delay }); return id; };
  const fakeClearTimeout = (id) => timers.delete(id);
  const advance = (ms) => { now += ms; for (const [id, timer] of [...timers]) if (timer.at <= now) { timers.delete(id); timer.callback(); } };
  const isolatedWindow = { ...window, webkit: { messageHandlers: { hemocioneGeolocation: { postMessage: (message) => messages.push(message) } } } };
  const isolated = vm.createContext({ window: isolatedWindow, document, CustomEvent: FakeEvent, JSON, Math, Uint8Array });
  const page = vm.createContext({ window, document, navigator, CustomEvent: FakeEvent, setTimeout: fakeSetTimeout, clearTimeout: fakeClearTimeout, Promise, Number, Boolean, Object, Array, Error, TypeError });
  return { document, window, isolatedWindow, navigator, messages, listeners, isolated, page, advance, timers };
}
function runPage(env) { vm.runInContext(source, env.page); }
function runIsolated(env) { vm.runInContext(isolatedSource, env.isolated); }
function detail(event) { return JSON.parse(event.detail); }

test("page uses CustomEvent with JSON string and does not access window.webkit", () => {
  const env = environment();
  runPage(env);
  let request;
  env.document.addEventListener("hemocione-geo-request", (event) => request = event);
  env.navigator.geolocation.getCurrentPosition(() => {}, () => {}, { timeout: 500 });
  const message = detail(request);
  assert.equal(message.action, "getCurrentPosition");
  assert.equal(typeof message.id, "number");
  assert.equal(message.options.timeout, 500);
  assert.equal("doc" in message, false);
  assert.equal(source.includes("window.webkit"), false);
});

test("timeout starts when acquiring arrives", () => {
  const env = environment();
  runPage(env);
  const events = [];
  env.document.addEventListener("hemocione-geo-request", (event) => events.push(detail(event)));
  let failure;
  env.navigator.geolocation.getCurrentPosition(() => {}, (error) => failure = error, { timeout: 10000 });
  const id = events[0].id;
  const response = (type, payload = {}) => env.document.dispatchEvent(new FakeEvent("hemocione-geo-response", { detail: JSON.stringify({ type, id, payload }) }));
  env.advance(20000);
  assert.equal(failure, undefined);
  response("acquiring");
  env.advance(9999);
  assert.equal(failure, undefined);
  env.advance(1);
  assert.equal(failure.code, 3);
  assert.equal(events[1].action, "cancel");
});

test("end-to-end request and resolution crosses isolated and page worlds", () => {
  const env = environment();
  runPage(env);
  runIsolated(env);
  let result;
  env.navigator.geolocation.getCurrentPosition((position) => result = position, null, { maximumAge: 10 });
  assert.equal(env.messages.length, 1);
  const nativeRequest = env.messages[0];
  assert.deepEqual(Object.keys(nativeRequest).sort(), ["action", "doc", "frame", "id", "options"].sort());
  assert.equal(nativeRequest.frame, "hemocione-frame-0123456789abcdef");
  const message = JSON.stringify({ type: "resolve", id: nativeRequest.id, payload: { coords: { latitude: 1 }, timestamp: 42 } });
  env.isolatedWindow.__hemocioneGeolocationDeliver(nativeRequest.doc, message);
  assert.equal(result.coords.latitude, 1);
});

test("pagehide dispatches clearAll through the event transport", () => {
  const env = environment();
  runPage(env);
  let request;
  env.document.addEventListener("hemocione-geo-request", (event) => request = detail(event));
  env.listeners.pagehide();
  assert.deepEqual(request, { action: "clearAll" });
});


test("does not install on disallowed, lookalike, non-HTTPS, or top-level pages", () => {
  for (const options of [
    { origin: "https://example.com" },
    { origin: "https://evilondedoar.hemocione.com.br" },
    { origin: "https://ondedoar.hemocione.com.br.evil.test" },
    { origin: "http://ondedoar.hemocione.com.br" },
    { origin: "https://ondedoar.hemocione.com.br:444" },
    { iframe: false },
  ]) {
    const env = environment(options);
    const geolocation = env.navigator.geolocation;
    runPage(env);
    assert.equal(env.navigator.geolocation, geolocation);
    assert.equal(env.window.__hemocioneGeolocationBridgeInstalled, undefined);
  }
});

test("repeated page script injection does not replace the installed geolocation API", () => {
  const env = environment();
  runPage(env);
  const installed = env.navigator.geolocation;
  runPage(env);
  assert.equal(env.navigator.geolocation, installed);
});

test("getCurrentPosition resolves once and ignores a late response after timeout", () => {
  const env = environment();
  runPage(env);
  const messages = [];
  env.document.addEventListener("hemocione-geo-request", (event) => messages.push(detail(event)));
  let success;
  let failure;
  env.navigator.geolocation.getCurrentPosition((value) => success = value, (error) => failure = error, { timeout: 20 });
  const request = messages[0];
  env.document.dispatchEvent(new FakeEvent("hemocione-geo-response", { detail: JSON.stringify({ type: "acquiring", id: request.id }) }));
  env.advance(20);
  const late = { coords: { latitude: 9 } };
  env.document.dispatchEvent(new FakeEvent("hemocione-geo-response", { detail: JSON.stringify({ type: "resolve", id: request.id, payload: late }) }));
  assert.equal(success, undefined);
  assert.equal(failure.code, 3);
  assert.equal(messages[1].action, "cancel");
});

test("reject exposes error code and standard geolocation constants", () => {
  const env = environment();
  runPage(env);
  const requests = [];
  env.document.addEventListener("hemocione-geo-request", (event) => requests.push(detail(event)));
  for (const code of [1, 2, 3]) {
    let failure;
    env.navigator.geolocation.getCurrentPosition(null, (error) => failure = error);
    env.document.dispatchEvent(new FakeEvent("hemocione-geo-response", { detail: JSON.stringify({ type: "reject", id: requests.at(-1).id, payload: { code, message: `error ${code}` } }) }));
    assert.equal(failure.code, code);
    assert.equal(failure.message, `error ${code}`);
    assert.equal(failure.PERMISSION_DENIED, 1);
    assert.equal(failure.POSITION_UNAVAILABLE, 2);
    assert.equal(failure.TIMEOUT, 3);
  }
});

test("watchPosition receives repeated resolves and clearWatch stops later callbacks", () => {
  const env = environment();
  runPage(env);
  const requests = [];
  env.document.addEventListener("hemocione-geo-request", (event) => requests.push(detail(event)));
  const positions = [];
  const id = env.navigator.geolocation.watchPosition((position) => positions.push(position));
  for (const value of [1, 2]) env.document.dispatchEvent(new FakeEvent("hemocione-geo-response", { detail: JSON.stringify({ type: "resolve", id, payload: { value } }) }));
  env.navigator.geolocation.clearWatch(id);
  env.document.dispatchEvent(new FakeEvent("hemocione-geo-response", { detail: JSON.stringify({ type: "resolve", id, payload: { value: 3 } }) }));
  assert.deepEqual(positions.map((position) => position.value), [1, 2]);
  assert.deepEqual(requests.at(-1), { action: "clearWatch", id });
});

test("geolocation permission query resolves a PermissionStatus", async () => {
  const env = environment();
  runPage(env);
  const requests = [];
  env.document.addEventListener("hemocione-geo-request", (event) => requests.push(detail(event)));
  const pending = env.navigator.permissions.query({ name: "geolocation" });
  assert.equal(requests[0].action, "permissionState");
  env.document.dispatchEvent(new FakeEvent("hemocione-geo-response", { detail: JSON.stringify({ type: "resolve", id: requests[0].id, payload: { state: "prompt" } }) }));
  const status = await pending;
  assert.equal(status.name, "geolocation");
  assert.equal(status.state, "prompt");
  assert.equal(status.onchange, null);
  assert.equal(typeof status.addEventListener, "function");
  assert.equal(typeof status.removeEventListener, "function");
});

test("successful position changes PermissionStatus to granted", async () => {
  const env = environment();
  runPage(env);
  const requests = [];
  env.document.addEventListener("hemocione-geo-request", (event) => requests.push(detail(event)));
  const pending = env.navigator.permissions.query({ name: "geolocation" });
  env.document.dispatchEvent(new FakeEvent("hemocione-geo-response", { detail: JSON.stringify({ type: "resolve", id: requests[0].id, payload: { state: "prompt" } }) }));
  const status = await pending;
  const changes = [];
  status.onchange = (event) => changes.push(`handler:${event.type}`);
  status.addEventListener("change", (event) => changes.push(`listener:${event.type}`));
  env.navigator.geolocation.getCurrentPosition(() => {});
  env.document.dispatchEvent(new FakeEvent("hemocione-geo-response", { detail: JSON.stringify({ type: "resolve", id: requests[1].id, payload: {} }) }));
  assert.equal(status.state, "granted");
  assert.deepEqual(changes, ["handler:change", "listener:change"]);
});

test("permission denial changes PermissionStatus to denied", async () => {
  const env = environment();
  runPage(env);
  const requests = [];
  env.document.addEventListener("hemocione-geo-request", (event) => requests.push(detail(event)));
  const pending = env.navigator.permissions.query({ name: "geolocation" });
  env.document.dispatchEvent(new FakeEvent("hemocione-geo-response", { detail: JSON.stringify({ type: "resolve", id: requests[0].id, payload: { state: "prompt" } }) }));
  const status = await pending;
  const changes = [];
  status.onchange = () => changes.push("handler");
  status.addEventListener("change", () => changes.push("listener"));
  env.navigator.geolocation.getCurrentPosition(null, () => {});
  env.document.dispatchEvent(new FakeEvent("hemocione-geo-response", { detail: JSON.stringify({ type: "reject", id: requests[1].id, payload: { code: 1 } }) }));
  assert.equal(status.state, "denied");
  assert.deepEqual(changes, ["handler", "listener"]);
});

test("a frame-not-active drop (code 2) keeps PermissionStatus granted", async () => {
  const env = environment();
  runPage(env);
  const requests = [];
  env.document.addEventListener("hemocione-geo-request", (event) => requests.push(detail(event)));
  const pending = env.navigator.permissions.query({ name: "geolocation" });
  env.document.dispatchEvent(new FakeEvent("hemocione-geo-response", { detail: JSON.stringify({ type: "resolve", id: requests[0].id, payload: { state: "granted" } }) }));
  const status = await pending;
  const changes = [];
  status.onchange = () => changes.push("handler");
  let error;
  env.navigator.geolocation.watchPosition(() => {}, (value) => { error = value; });
  env.document.dispatchEvent(new FakeEvent("hemocione-geo-response", { detail: JSON.stringify({ type: "reject", id: requests[1].id, payload: { code: 2, message: "Frame not active" } }) }));
  assert.equal(error.code, 2);
  assert.equal(status.state, "granted");
  assert.deepEqual(changes, []);
});

test("permission query delegates unsupported names to the original implementation", async () => {
  const env = environment();
  runPage(env);
  const result = await env.navigator.permissions.query({ name: "notifications" });
  assert.deepEqual(result, { original: true });
});

test("a delayed permission prompt does not consume the timeout before acquiring", () => {
  const env = environment();
  runPage(env);
  const requests = [];
  env.document.addEventListener("hemocione-geo-request", (event) => requests.push(detail(event)));
  let success;
  let failure;
  env.navigator.geolocation.getCurrentPosition((value) => success = value, (error) => failure = error, { timeout: 10000 });
  env.advance(15000);
  assert.equal(failure, undefined);
  env.document.dispatchEvent(new FakeEvent("hemocione-geo-response", { detail: JSON.stringify({ type: "acquiring", id: requests[0].id }) }));
  env.advance(9999);
  assert.equal(failure, undefined);
  const position = { coords: { latitude: 3 } };
  env.document.dispatchEvent(new FakeEvent("hemocione-geo-response", { detail: JSON.stringify({ type: "resolve", id: requests[0].id, payload: position }) }));
  assert.deepEqual(JSON.parse(JSON.stringify(success)), position);
});


test("removeEventListener stops PermissionStatus change notifications", async () => {
  const env = environment();
  runPage(env);
  const requests = [];
  env.document.addEventListener("hemocione-geo-request", (event) => requests.push(detail(event)));
  const pending = env.navigator.permissions.query({ name: "geolocation" });
  env.document.dispatchEvent(new FakeEvent("hemocione-geo-response", { detail: JSON.stringify({ type: "resolve", id: requests[0].id, payload: { state: "prompt" } }) }));
  const status = await pending;
  let calls = 0;
  const listener = () => calls++;
  status.addEventListener("change", listener);
  status.removeEventListener("change", listener);
  env.navigator.geolocation.getCurrentPosition(() => {});
  env.document.dispatchEvent(new FakeEvent("hemocione-geo-response", { detail: JSON.stringify({ type: "resolve", id: requests[1].id, payload: {} }) }));
  assert.equal(status.state, "granted");
  assert.equal(calls, 0);
});
