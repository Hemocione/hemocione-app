const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const source = fs.readFileSync(
  path.join(__dirname, "../ios/App/App/GeolocationFramesObserver.js"),
  "utf8",
);

function environment({ top = true, handler = true } = {}) {
  const messages = [];
  const timers = [];
  const observers = [];
  class FakeMutationObserver {
    constructor(callback) {
      this.callback = callback;
      observers.push(this);
    }
    observe(target, options) {
      this.target = target;
      this.options = options;
    }
  }
  const document = { nodeType: 9 };
  const window = {
    document,
    MutationObserver: FakeMutationObserver,
    setTimeout: (callback, delay) => {
      timers.push({ callback, delay });
      return timers.length;
    },
    clearTimeout: (id) => {
      if (timers[id - 1]) timers[id - 1].cleared = true;
    },
    webkit: handler
      ? { messageHandlers: { hemocioneGeolocation: { postMessage: (message) => messages.push(message) } } }
      : undefined,
  };
  window.top = top ? window : {};
  window.window = window;
  const context = vm.createContext(window);
  return { context, messages, timers, observers, document };
}

function flush(timers) {
  for (const timer of timers) {
    if (!timer.cleared && !timer.ran) {
      timer.ran = true;
      timer.callback();
    }
  }
}

test("main frame: observes iframe changes and posts only framesChanged", () => {
  const env = environment();
  vm.runInContext(source, env.context);
  assert.equal(env.observers.length, 1);
  const options = env.observers[0].options;
  assert.equal(env.observers[0].target, env.document);
  assert.equal(options.subtree, true);
  assert.equal(options.childList, true);
  assert.equal(options.attributes, true);
  for (const attribute of ["style", "class", "hidden", "src", "name", "allow"]) {
    assert.ok(options.attributeFilter.includes(attribute), attribute);
  }
  env.observers[0].callback([{ type: "attributes" }]);
  flush(env.timers);
  assert.deepEqual(JSON.parse(JSON.stringify(env.messages)), [{ action: "framesChanged" }]);
});

test("main frame: bursts of mutations are debounced to one message", () => {
  const env = environment();
  vm.runInContext(source, env.context);
  env.observers[0].callback([{}]);
  env.observers[0].callback([{}]);
  env.observers[0].callback([{}]);
  assert.equal(env.timers[env.timers.length - 1].delay, 100);
  flush(env.timers);
  assert.equal(env.messages.length, 1);
});

test("does not install inside an iframe or without the native handler", () => {
  for (const env of [environment({ top: false }), environment({ handler: false })]) {
    vm.runInContext(source, env.context);
    assert.equal(env.observers.length, 0);
    assert.equal(env.messages.length, 0);
  }
});

test("loading the script twice installs one observer", () => {
  const env = environment();
  vm.runInContext(source, env.context);
  vm.runInContext(source, env.context);
  assert.equal(env.observers.length, 1);
});
