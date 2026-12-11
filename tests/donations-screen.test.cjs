// Doações: verificações de fonte da tela e dos componentes da lista.
// Mesmo estilo de tests/home-screen.test.cjs.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (...parts) => fs.readFileSync(path.join(root, ...parts), "utf8");
const exists = (...parts) => fs.existsSync(path.join(root, ...parts));

const hex = /#[0-9a-fA-F]{3,8}\b/;
const emoji = /\p{Extended_Pictographic}/u;

const NEW_FILES = [
  "pages/donations/index.vue",
  "components/donation/YearGrouping.vue",
  "components/donation/DonationRow.vue",
  "components/donation/AchievementRow.vue",
];

test("Doações: um h1, sem cabeçalho de voltar e sem rodapé de registrar", () => {
  const source = read("pages/donations/index.vue");
  assert.equal((source.match(/<h1[\s>]/g) || []).length, 1, "um único h1");
  assert.doesNotMatch(source, /CommonBackHeader/);
  assert.doesNotMatch(source, /RegisterDonationFooter/);
  assert.doesNotMatch(source, /PendingReviewAlert/);
});

test("Doações: Registrar é AppButton para /donations/new", () => {
  const source = read("pages/donations/index.vue");
  assert.match(source, /<AppButton[^>]*to="\/donations\/new"/);
  assert.match(source, /Registrar/);
  assert.match(source, /\.header \{[\s\S]*?display:\s*flex;[\s\S]*?flex-wrap:\s*wrap;[\s\S]*?gap:\s*var\(--e-3\);/);
});

test("Doações: mantém fetchAchievements no onMounted e o pageTransition", () => {
  const source = read("pages/donations/index.vue");
  assert.match(
    source,
    /onMounted\(\(\) => \{\s*void avatarStore\.fetchAchievements\(\);\s*\}\)/,
  );
  assert.match(source, /pageTransition:\s*\{/);
  assert.match(source, /slide-left-fast-and-furious/);
  assert.match(source, /mode:\s*"out-in"/);
  assert.match(source, /bottomBar:\s*true/);
});

test("Doações: aviso de pendência aponta para /donations/pending", () => {
  const source = read("pages/donations/index.vue");
  assert.match(source, /<AppListRow[^>]*to="\/donations\/pending"/s);
  assert.match(source, /tone="accent"/);
  assert.match(source, /pendingNoticeText\(pendingDonations\.length\)/);
});

test("Doações: a lista não inclui doações recusadas", () => {
  const source = read("pages/donations/index.vue");
  assert.doesNotMatch(source, /rejected/i);
  assert.doesNotMatch(source, /rejectedDonations/);
});

test("DonationRow: linha inteira é NuxtLink para o detalhe", () => {
  const file = "components/donation/DonationRow.vue";
  assert.ok(exists(file), `componente ausente: ${file}`);
  const source = read(file);
  assert.match(source, /<NuxtLink/);
  assert.match(source, /\/donations\/mine\/\$\{donation\.id\}/);
  assert.match(source, /donationChip/);
  assert.match(source, /formatLongDate/);
});

test("DonationRow: o nome do local quebra em vez de ser cortado", () => {
  const source = read("components/donation/DonationRow.vue");
  assert.doesNotMatch(source, /text-overflow:\s*ellipsis/);
  assert.doesNotMatch(source, /white-space:\s*nowrap/);
  assert.match(source, /white-space:\s*normal/);
  assert.match(source, /overflow-wrap:\s*anywhere/);
  assert.match(source, /min-width:\s*0/);
});

test("AchievementRow: continua sem link e mostra o texto da conquista", () => {
  const file = "components/donation/AchievementRow.vue";
  assert.ok(exists(file), `componente ausente: ${file}`);
  const source = read(file);
  assert.doesNotMatch(source, /NuxtLink/);
  assert.doesNotMatch(source, /\sto="/);
  assert.doesNotMatch(source, /<a\s/);
  assert.match(source, /achievementText/);
  assert.match(source, /Conquista/);
});

test("lista por ano: h2 com a contagem de confirmadas e bloco de superfície", () => {
  const source = read("components/donation/YearGrouping.vue");
  assert.match(source, /<h2/);
  assert.match(source, /yearCountLabel\(props\.group\.confirmedCount\)/);
  assert.match(source, /v-if="countLabel"/);
  assert.match(source, /--cor-superficie/);
  assert.match(source, /--cor-divisor/);
  assert.match(source, /<DonationRow/);
  assert.match(source, /<DonationAchievementRow/);
});

test("componentes novos e a tela não usam hex nem emoji", () => {
  for (const file of NEW_FILES) {
    const source = read(file);
    assert.doesNotMatch(source, hex, `hex em ${file}`);
    assert.doesNotMatch(source, emoji, `emoji em ${file}`);
  }
});

test("DonationCard: estilo em tokens e revisão, prompt e clique mantidos", () => {
  const source = read("components/donation/Card.vue");
  assert.doesNotMatch(source, hex);
  assert.match(source, /reviewDonation\(/);
  assert.match(source, /scheduleReviewPrompt\(\)/);
  assert.match(source, /\/donations\/mine\/\$\{props\.donation\.id\}/);
});

test("CardPendingReviewFooter: ações em pílulas de 48 px, com tokens", () => {
  const source = read("components/donation/CardPendingReviewFooter.vue");
  assert.match(source, /min-height:\s*var\(--toque\)/);
  assert.match(source, /border-radius:\s*var\(--raio-pilula\)/);
  assert.match(source, /@click\.stop="confirm"/);
  assert.match(source, /@click\.stop="cancel"/);
  assert.match(source, /focus-visible/);
  assert.doesNotMatch(source, /<CommonSecondaryButton/);
  assert.doesNotMatch(source, hex);
});

test("CardPendingReviewFooter: botões indicam envio com aria-busy e texto", () => {
  const source = read("components/donation/CardPendingReviewFooter.vue");
  assert.equal((source.match(/:aria-busy="loading"/g) || []).length, 2);
  assert.match(
    source,
    /loading\s*\?\s*"Confirmando\.\.\."\s*:\s*"Confirmar doação"/,
  );
  assert.match(
    source,
    /loading\s*\?\s*"Enviando\.\.\."\s*:\s*"Não realizei a doação"/,
  );
  assert.match(source, /@click\.stop="confirm"/);
  assert.match(source, /@click\.stop="cancel"/);
});

test("AchievementRow: nome acessível inclui a data por extenso", () => {
  const source = read("components/donation/AchievementRow.vue");
  assert.match(source, /formatLongDate/);
  assert.match(source, /accessibleLabel/);
  assert.match(source, /achievement-row__sr/);
  assert.match(source, /aria-hidden="true"/);
});

test("componentes substituídos saem do repo", () => {
  for (const file of [
    "components/RegisterDonationFooter.vue",
    "components/donation/PendingReviewAlert.vue",
    "components/donation/AchievementTimelineCard.vue",
  ]) {
    assert.ok(!exists(file), `ainda existe: ${file}`);
  }
});
