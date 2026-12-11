// Chip de conquistas no cabeçalho do Início: com fonte grande o cabeçalho
// quebra a linha antes de espremer o texto, e nenhuma palavra se parte.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (...parts) => fs.readFileSync(path.join(root, ...parts), "utf8");

const rule = (source, selector) => {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = source.match(new RegExp(`${escaped}\\s*\\{([^}]+)\\}`));
  assert.ok(match, `regra ausente: ${selector}`);
  return match[1];
};

const greeting = read("components/home/HomeGreeting.vue");
const chip = read("components/app/AppChip.vue");

test("cabeçalho: a linha quebra antes de espremer o texto ao lado do avatar", () => {
  const header = rule(greeting, ".home-greeting");
  assert.match(header, /flex-wrap:\s*wrap/);

  const text = rule(greeting, ".home-greeting__text");
  assert.match(text, /flex:\s*1\s+1\s+11rem/);
  assert.match(text, /min-width:\s*0/);
});

test("cabeçalho: a fileira do resumo e do chip não passa da coluna", () => {
  const about = rule(greeting, ".home-greeting__about");
  assert.match(about, /flex-wrap:\s*wrap/);
  assert.match(about, /max-width:\s*100%/);
});

test("chip: a pílula encolhe até a largura disponível e quebra entre palavras", () => {
  const root_ = rule(chip, ".app-chip");
  assert.match(root_, /min-width:\s*0/);
  assert.match(root_, /max-width:\s*100%/);

  const pilula = rule(chip, ".app-chip__pilula");
  assert.match(pilula, /min-width:\s*0/);
  assert.match(pilula, /max-width:\s*100%/);
  assert.match(pilula, /white-space:\s*normal/);
});

test("chip: nenhuma regra parte palavra no meio", () => {
  for (const [file, source] of [
    ["components/home/HomeGreeting.vue", greeting],
    ["components/app/AppChip.vue", chip],
  ]) {
    assert.doesNotMatch(source, /overflow-wrap:\s*anywhere/, file);
    assert.doesNotMatch(source, /word-break:\s*(break-all|break-word)/, file);
    assert.doesNotMatch(source, /hyphens:\s*auto/, file);
  }
  assert.doesNotMatch(rule(chip, ".app-chip__pilula"), /white-space:\s*nowrap/);
});
