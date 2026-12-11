// Gaveta "Mais": ela nunca pode rolar de lado.
//
// O global `a { all: unset }` (assets/css/globals.css) devolve o <a> ao
// content-box; o NuxtLink da gaveta tem width:100% + padding, então ficava
// 100% + 32px dentro da .app-sheet e abria rolagem horizontal.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (...parts) => fs.readFileSync(path.join(root, ...parts), "utf8");

const sheet = read("components/app/AppSheet.vue");
const globals = read("assets/css/globals.css");

const style = sheet.match(/<style scoped>([\s\S]*?)<\/style>/)[1];

const rule = (selector) => {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = style.match(
    new RegExp(`(?:^|\\n)${escaped} \\{([\\s\\S]*?)\\n\\}`)
  );
  assert.ok(match, `regra ausente: ${selector}`);
  return match[1];
};

test("o reset global de <a> continua sendo a razão desta regra", () => {
  const anchorRule = globals.match(/(?:^|\n)a \{([\s\S]*?)\n\}/);
  assert.ok(anchorRule, "regra global de <a> ausente");
  assert.match(anchorRule[1], /all:\s*unset/);
  assert.match(globals, /\* \{\s*box-sizing:\s*border-box;/);
});

test("o item da gaveta usa border-box, senão 100% + padding estoura", () => {
  const item = rule(".app-sheet__item");
  assert.match(item, /box-sizing:\s*border-box/);
  assert.match(item, /width:\s*100%/);
  assert.match(item, /padding:\s*0 var\(--e-4\)/);
});

test("a gaveta esconde o eixo X como rede de segurança", () => {
  const box = rule(".app-sheet");
  assert.match(box, /overflow-x:\s*hidden/);
  assert.match(box, /overflow-y:\s*auto/);
});

test("o rótulo pode encolher e quebrar nome comprido", () => {
  const label = rule(".app-sheet__label");
  assert.match(label, /min-width:\s*0/);
  assert.match(label, /overflow-wrap:\s*anywhere/);
});
