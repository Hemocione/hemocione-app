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
