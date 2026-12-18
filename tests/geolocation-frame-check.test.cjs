const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const source = fs.readFileSync(
  path.join(__dirname, "../ios/App/App/GeolocationFrameCheck.js"),
  "utf8",
);

const ORIGIN = "https://ondedoar.hemocione.com.br";
const FRAME = "hemocione-frame-0123456789abcdef";

function load() {
  const context = vm.createContext({ URL });
  vm.runInContext(source, context);
  return context;
}

function iframe({ name = FRAME, src = `${ORIGIN}/?iframed=true`, allow = "geolocation", rects = 1, visibility = "visible" } = {}) {
  return {
    name,
    src,
    getAttribute: (attribute) => (attribute === "allow" ? allow : null),
    getClientRects: () => ({ length: rects }),
    __style: { visibility },
  };
}

function documentWith(frames) {
  return {
    querySelectorAll: (selector) => (selector === "iframe" ? frames : []),
  };
}

const windowFake = {
  location: { href: "capacitor://localhost/where" },
  getComputedStyle: (element) => element.__style,
};

test("allow policy: geolocation without origin list delegates to the iframe origin", () => {
  const { hemocioneGeolocationAllowDelegates: delegates } = load();
  assert.equal(delegates("geolocation", ORIGIN), true);
  assert.equal(delegates("accelerometer; autoplay; geolocation; gyroscope", ORIGIN), true);
});

test("allow policy: explicit origin list must include the origin, src or *", () => {
  const { hemocioneGeolocationAllowDelegates: delegates } = load();
  assert.equal(delegates(`geolocation ${ORIGIN}`, ORIGIN), true);
  assert.equal(delegates("geolocation 'src'", ORIGIN), true);
  assert.equal(delegates("geolocation *", ORIGIN), true);
  assert.equal(delegates("geolocation https://copa.hemocione.com.br", ORIGIN), false);
});

test("allow policy: 'none', missing directive and similar names do not delegate", () => {
  const { hemocioneGeolocationAllowDelegates: delegates } = load();
  assert.equal(delegates("geolocation 'none'", ORIGIN), false);
  assert.equal(delegates("camera; microphone", ORIGIN), false);
  assert.equal(delegates("", ORIGIN), false);
  assert.equal(delegates(null, ORIGIN), false);
  assert.equal(delegates("geolocationx", ORIGIN), false);
});

test("active frame: visible delegated iframe with exact name and origin", () => {
  const { hemocioneGeolocationFrameActive: active } = load();
  assert.equal(active(documentWith([iframe()]), windowFake, ORIGIN, FRAME), true);
});

test("active frame: hidden, wrong name, wrong origin or denied policy is not active", () => {
  const { hemocioneGeolocationFrameActive: active } = load();
  const cases = [
    iframe({ rects: 0 }),
    iframe({ visibility: "hidden" }),
    iframe({ name: "hemocione-frame-ffffffffffffffff" }),
    iframe({ src: "https://copa.hemocione.com.br/" }),
    iframe({ allow: "geolocation 'none'" }),
    iframe({ allow: "camera" }),
  ];
  for (const frame of cases) {
    assert.equal(active(documentWith([frame]), windowFake, ORIGIN, FRAME), false);
  }
});

test("active frame: two iframes with the same name are ambiguous and not active", () => {
  const { hemocioneGeolocationFrameActive: active } = load();
  assert.equal(active(documentWith([iframe(), iframe()]), windowFake, ORIGIN, FRAME), false);
});
