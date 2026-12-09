// A barra de topo nova e o gatilho do menu: verificações de fonte, no mesmo
// estilo dos outros testes de regressão (tests/*.test.cjs).
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (...parts) => fs.readFileSync(path.join(root, ...parts), "utf8");

const appVue = read("app.vue");
const topBar = read("components/app/AppTopBar.vue");
const menu = read("components/header/HamburguerMenu.vue");

test("app.vue usa AppTopBar no lugar do cabecalho antigo", () => {
  assert.match(appVue, /<AppTopBar\b/);
  assert.doesNotMatch(appVue, /HemocioneHeader/);
  assert.doesNotMatch(appVue, /<HeaderTitle\b/);
});

test("a barra de topo nao define cor em hex", () => {
  assert.doesNotMatch(topBar, /#[0-9a-fA-F]{3,8}\b/);
});

test("a barra de topo usa os tokens de cor", () => {
  assert.match(topBar, /background-color:\s*var\(--cor-superficie\)/);
  assert.match(topBar, /color:\s*var\(--cor-texto\)/);
  assert.match(topBar, /border-bottom:\s*1px solid var\(--cor-divisor\)/);
});

test("a barra clara usa o anel de foco do tema", () => {
  assert.match(topBar, /--hemo-color-focus:\s*var\(--cor-foco\)/);
});

test("o botao Voltar do embed nao usa o historico do navegador", () => {
  assert.match(topBar, /aria-label="Voltar"/);
  assert.match(topBar, /navigateTo\(/);
  assert.doesNotMatch(topBar, /router\.back|history\.back/);
});

test("o gatilho do menu e um botao com nome acessivel", () => {
  assert.doesNotMatch(menu, /<img[^>]*@click/);
  assert.match(menu, /<button[\s\S]*?aria-label="Abrir menu"/);
  assert.match(menu, /aria-haspopup="dialog"/);
  assert.match(menu, /:aria-expanded="drawer"/);
  assert.match(menu, /toggleDrawer/);
});

test("a barra usa o logotipo atual sobre fundo claro", () => {
  assert.match(topBar, /principal-horizontal-cionepreto\.svg/);
  assert.doesNotMatch(topBar, /principal-horizontal\.svg/);

  const logo = read("public/logos/principal-horizontal-cionepreto.svg");
  assert.match(logo, /viewBox="0 0 232 48"/);
  assert.match(logo, /#221B1E/);
  assert.match(logo, /#BB0A08/);
  assert.doesNotMatch(logo, /#F2F2F2/);
});

test("o viewport mantem a ampliacao por gesto", () => {
  assert.doesNotMatch(appVue, /user-scalable/);
});

test("o drawer mantem todos os destinos", () => {
  const actual = [...menu.matchAll(/\bpath:\s*"([^"]+)"/g)]
    .map((match) => match[1])
    .sort();
  const expected = [
    "/",
    "/account",
    "/achievements",
    "/ask-for-help",
    "/can-donate",
    "/competitions",
    "/donations",
    "/donations/pending",
    "/donations/rejected",
    "/events",
    "/hemarcio",
    "/institutions",
    "/jogos",
    "/where",
  ].sort();

  assert.deepEqual(actual, expected);
});
