// Polimento da tela Início: verificações de fonte do retorno de toque, do
// estado de pendência, da gota, do banner e do ritmo.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (...parts) => fs.readFileSync(path.join(root, ...parts), "utf8");

const hex = /#[0-9a-fA-F]{3,8}\b/;
const emoji = /\p{Extended_Pictographic}/u;

const TOUCH = [
  "components/app/AppButton.vue",
  "components/app/AppListRow.vue",
  "components/app/AppChip.vue",
];

const POLISHED = [
  ...TOUCH,
  "components/home/HomeStatusCard.vue",
  "components/home/HomeDrop.vue",
  "components/home/HomeSummary.vue",
  "components/home/HomeGreeting.vue",
  "components/home/HomeNotices.vue",
  "components/home/HomeTodoList.vue",
  "components/user/LastDonation.vue",
  "components/user/ProfileCompletionBanner.vue",
  "pages/index.vue",
];

test("toque: estado pressionado, 80 ms e movimento reduzido nos três controles", () => {
  for (const file of TOUCH) {
    const source = read(file);
    assert.match(source, /:active/, `${file}: sem :active`);
    assert.match(source, /transition[^;]*80ms/, `${file}: sem transição de 80 ms`);
    assert.match(source, /@media \(prefers-reduced-motion: reduce\)/, file);
  }

  const button = read("components/app/AppButton.vue");
  assert.match(button, /\.app-button:not\(:disabled\):active/);
  assert.match(button, /transform: scale\(0\.98\)/);
  assert.match(button, /--cor-sangue-forte/);
  assert.match(button, /--cor-superficie-2/);
  assert.doesNotMatch(button, /\.app-button:active/);
});

test("toque: hover só em aparelho com ponteiro", () => {
  for (const file of TOUCH) {
    const source = read(file);
    assert.match(source, /@media \(hover: hover\)/, file);
    const outside = source.replace(/@media \(hover: hover\) \{[\s\S]*?\n\}/g, "");
    assert.doesNotMatch(outside, /:hover/, `${file}: hover fora do media query`);
  }
});

test("toque: a linha de destaque escurece no :active, sem hex novo", () => {
  const row = read("components/app/AppListRow.vue");
  assert.match(row, /\.app-list-row--accent:active \{/);
  const pressed = row.match(/\.app-list-row--accent:active \{[\s\S]*?\n\}/);
  assert.ok(pressed, "AppListRow: sem bloco :active do accent");
  assert.match(pressed[0], /background: var\(--cor-plasma\);/);
  assert.match(pressed[0], /color: var\(--cor-plasma-fundo\);/);
  assert.match(row, /\.app-list-row--accent:active \.app-list-row__apoio/);
  assert.doesNotMatch(row, hex);
});

test("pendência: a linha entra em hasNotices e não usa hash", () => {
  const notices = read("components/home/HomeNotices.vue");
  assert.match(notices, /pendingNotice/);
  assert.match(notices, /pendingNewerThanConfirmed/);
  assert.match(notices, /newestDonation/);
  assert.match(notices, /formatFullDate/);
  assert.match(notices, /Confirme sua doação de/);
  assert.match(notices, /tone="accent"/);
  assert.match(notices, /@click="scrollToLastDonation"/);
  assert.match(notices, /showProfileNudge\.value \|\|/);
  assert.match(notices, /pendingNotice\.value !== null/);
  assert.doesNotMatch(notices, /location\.hash|window\.hash|href="#/);
  assert.doesNotMatch(notices, /#ultima-doacao/);
});

test("pendência: o card rola até o contêiner e foca o título", () => {
  const focus = read("utils/lastDonationFocus.ts");
  assert.match(focus, /getElementById\("ultima-doacao"\)/);
  assert.match(focus, /scrollIntoView\(\{ block: "start" \}\)/);
  assert.match(focus, /focus\(\{ preventScroll: true \}\)/);
  assert.doesNotMatch(focus, /#ultima-doacao/);

  const last = read("components/user/LastDonation.vue");
  assert.match(last, /id="ultima-doacao"/);
  assert.match(last, /<h2 class="title" tabindex="-1">/);
});

test("pendência: a ação Ver doação usa o mesmo destino sem link de hash", () => {
  const status = read("utils/homeStatus.ts");
  assert.match(status, /state: "pending-review"/);
  assert.match(status, /label: "Ver doação"/);
  assert.match(status, /scrollTo: "ultima-doacao"/);
  assert.doesNotMatch(status, /to: "#/);

  const card = read("components/home/HomeStatusCard.vue");
  assert.match(card, /scrollToLastDonation\(\)/);
  assert.match(card, /pendingDonationDate/);
  assert.match(card, /newestDonation/);
});

test("gota: decorativa, com largura em clamp e variante preenchida", () => {
  const drop = read("components/home/HomeDrop.vue");
  assert.match(drop, /aria-hidden="true"/);
  assert.match(drop, /width: clamp\(3\.5rem, 22vw, 5rem\)/);
  assert.doesNotMatch(drop, /role="img"|aria-label/);
  assert.match(drop, /home-drop--paused/);
  assert.match(drop, /--cor-hemacia/);
});

test("gota: abaixo de 360 px some só no estado pending-review", () => {
  const card = read("components/home/HomeStatusCard.vue");
  assert.match(card, /home-status--\$\{view\.state\}/);
  assert.match(card, /@media \(max-width: 359\.98px\)/);
  assert.match(card, /\.home-status--pending-review \.home-drop/);
  assert.match(card, /display: none/);
});

test("status: título mantém palavras inteiras e gota quebra abaixo do texto", () => {
  const card = read("components/home/HomeStatusCard.vue");
  const titleRule = card.match(/\.home-status__title\s*\{([^}]+)\}/);
  assert.ok(titleRule, "título do status sem regra CSS");
  assert.match(titleRule[1], /overflow-wrap:\s*normal/);

  const bodyRule = card.match(/\.home-status__body\s*\{([^}]+)\}/);
  assert.ok(bodyRule, "corpo do status sem regra CSS");
  assert.match(bodyRule[1], /display:\s*flex/);
  assert.match(bodyRule[1], /flex-wrap:\s*wrap/);

  const textRule = card.match(/\.home-status__text\s*\{([^}]+)\}/);
  assert.ok(textRule, "coluna de texto do status sem regra CSS");
  assert.match(textRule[1], /flex:\s*1\s+1\s+11rem/);
});

test("banner: sem o laranja padrão, com os tokens do tema", () => {
  const banner = read("components/user/ProfileCompletionBanner.vue");
  assert.doesNotMatch(banner, /#f6a609/);
  assert.doesNotMatch(banner, hex);
  assert.match(banner, /--cor-plasma-fundo/);
  assert.match(banner, /--cor-plasma/);
  assert.match(banner, /\.cta \{[\s\S]*?font-weight:\s*600;[\s\S]*?color:\s*var\(--cor-texto\);[\s\S]*?text-decoration:\s*underline;[\s\S]*?text-underline-offset:\s*2px;/);
  assert.doesNotMatch(banner, /\.cta \{[^}]*--cor-sangue-forte/);
  assert.match(banner, /--raio-bloco/);
  assert.match(banner, /:deep\(/);
});

test("títulos de seção com um estilo só e Ver todas como link", () => {
  const title = "font: 700 var(--t-3) / 1.3 var(--fonte-texto);";
  const last = read("components/user/LastDonation.vue");
  const todo = read("components/home/HomeTodoList.vue");
  assert.ok(last.includes(title));
  assert.ok(todo.includes(title));
  assert.doesNotMatch(last, /font-size: 1\.2rem/);

  assert.match(last, /color: var\(--cor-sangue-forte\)/);
  assert.match(last, /font: 700 var\(--t-2\) \/ 1\.2 var\(--fonte-texto\)/);
});

test("ritmo: resumo colado no estado, seções com título e avisos separados", () => {
  const page = read("pages/index.vue");
  assert.match(page, /gap: var\(--e-5\)/);
  assert.match(page, /\.home-overview/);
  assert.match(page, /gap: var\(--e-3\)/);
  assert.match(page, /@media \(max-width: 359\.98px\)/);
  assert.match(page, /gap: var\(--e-4\)/);

  const card = read("components/home/HomeStatusCard.vue");
  assert.match(card, /@media \(max-width: 359\.98px\)/);
  assert.match(card, /padding: var\(--e-4\)/);
  assert.match(card, /flex-wrap: wrap/);

  const notices = read("components/home/HomeNotices.vue");
  assert.match(notices, /gap: var\(--e-4\)/);

  for (const file of [
    "components/user/LastDonation.vue",
    "components/home/HomeTodoList.vue",
  ]) {
    assert.match(
      read(file),
      /margin-top: calc\(var\(--e-6\) - var\(--e-5\)\)/,
      file,
    );
  }
});

test("textos: sem emoji, sem hex novo e sem promessa de localização", () => {
  for (const file of POLISHED) {
    const source = read(file);
    assert.doesNotMatch(source, hex, `${file}: hex novo`);
    assert.doesNotMatch(source, emoji, `${file}: emoji`);
  }

  const status = read("utils/homeStatus.ts");
  assert.match(status, /Uma doação pode ajudar até 4 pessoas\. Veja onde doar\./);
  assert.match(status, /Você doou há \$\{days\} \$\{unit\}\. O intervalo entre doações ainda não terminou\./);
  assert.match(status, /Registrar doação/);
  assert.match(status, /Não informado/);
  assert.doesNotMatch(status, /perto de você/);
  assert.doesNotMatch(status, emoji);
});
