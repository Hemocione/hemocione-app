// Início (etapa 4): verificações de fonte dos componentes base e da tela.
// Mesmo estilo de tests/app-bottom-bar.test.cjs.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (...parts) => fs.readFileSync(path.join(root, ...parts), "utf8");
const exists = (...parts) => fs.existsSync(path.join(root, ...parts));

const hex = /#[0-9a-fA-F]{3,8}\b/;

const BASE = [
  "components/app/AppButton.vue",
  "components/app/AppListRow.vue",
  "components/app/AppChip.vue",
];

test("componentes base existem e não têm hex", () => {
  for (const file of BASE) {
    assert.ok(exists(file), `componente ausente: ${file}`);
    assert.doesNotMatch(read(file), hex, file);
  }
});

test("AppButton: alvo de 48 px, pílula, primário e secundário, NuxtLink com to", () => {
  const source = read("components/app/AppButton.vue");
  assert.match(source, /min-height:\s*var\(--toque\)/);
  assert.match(source, /border-radius:\s*var\(--raio-pilula\)/);
  assert.match(source, /resolveComponent\("NuxtLink"\)/);
  assert.match(source, /type:\s*"button"/);
  assert.match(source, /"primario"/);
  assert.match(source, /"secundario"/);
  assert.match(source, /name="icone"/);
});

test("AppListRow: linha de pelo menos 56 px, tom plasma, fim com seta e slots", () => {
  const source = read("components/app/AppListRow.vue");
  assert.match(source, /min-height:\s*3\.75rem/);
  assert.match(source, /"plasma"/);
  assert.match(source, /resolveComponent\("NuxtLink"\)/);
  assert.match(source, /name="icone"/);
  assert.match(source, /name="apoio"/);
  assert.match(source, /name="fim"/);
  assert.match(source, /M9 6l6 6-6 6/);
});

test("AppChip: variantes do protótipo e alvo de 48 px quando é link", () => {
  const source = read("components/app/AppChip.vue");
  for (const variant of ["apto", "plasma", "recusada"]) {
    assert.match(source, new RegExp(`"${variant}"`), variant);
  }
  assert.match(source, /--cor-apto-fundo/);
  assert.match(source, /--cor-plasma-fundo/);
  assert.match(source, /--cor-hemacia/);
  assert.match(source, /min-height:\s*var\(--toque\)/);
});

test("o foco visível vem do globals.css e os componentes não o removem", () => {
  assert.match(
    read("assets/css/globals.css"),
    /:focus-visible\s*\{\s*outline:\s*3px solid var\(--hemo-color-focus\)/,
  );
  for (const file of BASE) {
    assert.doesNotMatch(read(file), /outline:\s*(none|0)\b/, file);
  }
});
