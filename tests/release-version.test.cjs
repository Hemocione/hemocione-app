// Confere o bump de versão do release: package.json, Android e iOS no mesmo
// número, e as 4 configurações de build do iOS (App e extensão OneSignal).
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const packageJson = JSON.parse(
  fs.readFileSync(path.join(root, "package.json"), "utf8"),
);
const gradle = fs.readFileSync(
  path.join(root, "android/app/build.gradle"),
  "utf8",
);
const pbxproj = fs.readFileSync(
  path.join(root, "ios/App/App.xcodeproj/project.pbxproj"),
  "utf8",
);

const count = (source, pattern) => (source.match(pattern) || []).length;

test("a versão do release é 0.5.0 nos dois projetos", () => {
  assert.equal(packageJson.version, "0.5.0");
  assert.match(gradle, /^\s*versionCode 10$/m);
  assert.match(gradle, /^\s*versionName "0\.5\.0"$/m);
});

test("o iOS tem 4 MARKETING_VERSION 0.5.0 e 4 CURRENT_PROJECT_VERSION 7", () => {
  assert.equal(count(pbxproj, /MARKETING_VERSION = 0\.5\.0;/g), 4);
  assert.equal(count(pbxproj, /CURRENT_PROJECT_VERSION = 7;/g), 4);
  assert.equal(count(pbxproj, /MARKETING_VERSION = 0\.4\.2;/g), 0);
  assert.equal(count(pbxproj, /CURRENT_PROJECT_VERSION = 6;/g), 0);
});
