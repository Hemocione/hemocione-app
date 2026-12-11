// Início: verificações de fonte dos componentes base e da tela.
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

test("AppButton: alvo de 48 px, pílula, variantes primary e secondary, NuxtLink com to", () => {
  const source = read("components/app/AppButton.vue");
  assert.match(source, /min-height:\s*var\(--toque\)/);
  assert.match(source, /border-radius:\s*var\(--raio-pilula\)/);
  assert.match(source, /resolveComponent\("NuxtLink"\)/);
  assert.match(source, /type:\s*"button"/);
  assert.match(source, /"primary"/);
  assert.match(source, /"secondary"/);
  assert.match(source, /name="icon"/);
});

test("AppListRow: linha de pelo menos 56 px, tone accent, trailing e slots em inglês", () => {
  const source = read("components/app/AppListRow.vue");
  assert.match(source, /min-height:\s*3\.75rem/);
  assert.match(source, /"accent"/);
  assert.match(source, /resolveComponent\("NuxtLink"\)/);
  assert.match(source, /name="icon"/);
  assert.match(source, /name="subtitle"/);
  assert.match(source, /name="trailing"/);
  assert.match(source, /M9 6l6 6-6 6/);
});

test("AppChip: variantes ready, accent e danger, alvo de 48 px quando é link", () => {
  const source = read("components/app/AppChip.vue");
  for (const variant of ["ready", "accent", "danger"]) {
    assert.match(source, new RegExp(`"${variant}"`), variant);
  }
  assert.match(source, /--cor-apto-fundo/);
  assert.match(source, /--cor-plasma-fundo/);
  assert.match(source, /--cor-hemacia/);
  assert.match(source, /\.app-chip--danger \.app-chip__pilula \{[\s\S]*?background:\s*var\(--cor-hemacia\);[\s\S]*?color:\s*var\(--cor-texto\);/);
  assert.doesNotMatch(source, /\.app-chip--danger \.app-chip__pilula \{[^}]*--cor-sangue-forte/);
  assert.match(source, /white-space:\s*normal/);
  assert.match(source, /max-width:\s*100%/);
  assert.match(source, /min-width:\s*0/);
  assert.match(source, /text-align:\s*start/);
  assert.match(source, /min-height:\s*var\(--toque\)/);
});

test("props e slots dos componentes base estão em inglês", () => {
  for (const file of BASE) {
    const source = read(file);
    assert.doesNotMatch(source, /\$slots\.(icone|apoio|fim)\b/, file);
    assert.doesNotMatch(source, /name="(icone|apoio|fim)"/, file);
    assert.doesNotMatch(source, /\b(variante|tom)\??:/, file);
  }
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

test("HomeGreeting: avatar, Olá, nome, idade e gênero, chip de conquistas com AppChip", () => {
  const file = "components/home/HomeGreeting.vue";
  assert.ok(exists(file), `componente ausente: ${file}`);
  const source = read(file);
  assert.doesNotMatch(source, hex, file);
  assert.match(source, /<AvatarWidget\s*\/>/);
  assert.equal((source.match(/<h1[\s>]/g) || []).length, 1, "um único h1");
  assert.match(source, /Olá,/);
  assert.match(source, /userAge/);
  assert.match(source, /userReadableGender/);
  assert.match(source, /<AppChip/);
  assert.match(source, /variant="accent"/);
  assert.match(source, /to="\/achievements"/);
  assert.match(source, /conquistas/);
  assert.match(source, /--fonte-marca/);
  assert.doesNotMatch(source, /overflow-wrap:\s*anywhere/);
  assert.match(source, /overflow-wrap:\s*break-word/);
  assert.doesNotMatch(source, /🏅|🎉|🏆|✨/u);
  assert.doesNotMatch(source, /avatar-cta-breathe/);
});

test("HomeStatusCard e HomeDrop: título com aria-labelledby, gota decorativa, sem animação", () => {
  const card = "components/home/HomeStatusCard.vue";
  const drop = "components/home/HomeDrop.vue";
  for (const file of [card, drop]) {
    assert.ok(exists(file), `componente ausente: ${file}`);
    const source = read(file);
    assert.doesNotMatch(source, hex, file);
    assert.doesNotMatch(source, /@keyframes|animation:/, file);
    assert.doesNotMatch(source, /🎉|💔|💖|😊|🏆|✨|🏅/u, file);
  }
  const cardSource = read(card);
  assert.match(cardSource, /homeStatusView/);
  assert.match(cardSource, /aria-labelledby/);
  assert.match(cardSource, /<h2/);
  assert.match(cardSource, /<HomeDrop/);
  assert.match(cardSource, /:variant="view\.drop"/);
  assert.match(cardSource, /<AppButton/);
  assert.match(cardSource, /useUserStore/);
  assert.match(cardSource, /confirmedLastDonation/);
  assert.doesNotMatch(cardSource, /overflow-wrap:\s*anywhere/);
  assert.match(cardSource, /overflow-wrap:\s*break-word/);
  assert.match(cardSource, /:deep\(\.home-drop\) \{[\s\S]*?width:\s*min\(22vw,\s*5rem\);/);
  assert.match(read(drop), /aria-hidden="true"/);
  assert.match(read(drop), /clamp\(3\.5rem, 22vw, 5rem\)/);
  assert.doesNotMatch(read(drop), /role="img"|:aria-label="label"/);
});

test("HomeSummary: três números em grupo com nome, sem img e sem caixa-alta", () => {
  const file = "components/home/HomeSummary.vue";
  assert.ok(exists(file), `componente ausente: ${file}`);
  const source = read(file);
  assert.doesNotMatch(source, hex, file);
  assert.match(source, /role="group"/);
  assert.match(source, /aria-label="Seu resumo"/);
  assert.doesNotMatch(source, /<img/);
  assert.match(source, /summaryValues/);
  assert.match(source, /tipo sanguíneo/);
  assert.match(source, /vidas ajudadas/);
  assert.match(source, /--fonte-marca/);
  assert.doesNotMatch(source, /text-transform:\s*uppercase/);
  assert.doesNotMatch(source, /🎉|💔|💖|😊|🏆|✨|🏅/u);
});

test("HomeNotices: itens novos e recompensa do perfil com a mesma regra, sem emoji nem animação", () => {
  const file = "components/home/HomeNotices.vue";
  assert.ok(exists(file), `componente ausente: ${file}`);
  const source = read(file);
  assert.doesNotMatch(source, hex, file);
  assert.match(source, /<AppListRow/);
  assert.match(source, /tone="accent"/);
  assert.match(source, /unseenItemsText/);
  assert.match(source, /openEditor\(/);
  assert.match(source, /unseenItems\.value\.length === 0/);
  assert.match(source, /cadastro_completo/);
  assert.match(source, /to="\/account"/);
  assert.match(source, /<svg/);
  assert.doesNotMatch(source, /🎉|🏆|✨|🏅|💔|😊|💖/u);
  assert.doesNotMatch(source, /avatar-cta-breathe|@keyframes|animation:/);
});

test("LastDonation: h2, Ver todas como NuxtLink e sem o botão do Hemárcio", () => {
  const source = read("components/user/LastDonation.vue");
  assert.match(source, /<h2/);
  assert.doesNotMatch(source, /<h4/);
  assert.match(source, /<NuxtLink[^>]*to="\/donations"[^>]*>\s*Ver todas/);
  assert.doesNotMatch(source, /@click="goToDonations"/);
  assert.doesNotMatch(source, /hemarcio/i);
  assert.doesNotMatch(source, /goRegisterDonation|goToEvents/);
  assert.match(source, /<DonationCard/);
  assert.match(source, /<CommonNoDonationsRegistered/);
});

test("HomeTodoList: Eventos e Posso doar sempre; Hemárcio só com token e homeHemarcioCta(status)", () => {
  const file = "components/home/HomeTodoList.vue";
  assert.ok(exists(file), `componente ausente: ${file}`);
  const source = read(file);
  assert.doesNotMatch(source, hex, file);
  assert.match(source, /<h2/);
  assert.match(source, /Atalhos/);
  assert.ok(!source.includes("Para fazer agora"), "título antigo ainda presente");
  assert.match(source, /<AppListRow/);
  assert.match(source, /to="\/events"/);
  assert.match(source, /to="\/can-donate"/);
  assert.match(source, /Veja os próximos eventos/);
  assert.match(source, /Descubra em poucas perguntas/);
  assert.match(source, /Tire dúvidas sobre doação/);
  assert.match(source, /font: 700 var\(--t-3\) \/ 1\.3 var\(--fonte-texto\)/);
  assert.match(source, /homeHemarcioCta\(userStore\.userDonationStatus\?\.status\)/);
  assert.match(source, /v-if="userStore\.token"/);
  assert.match(source, /navigateTo\(/);
  assert.doesNotMatch(source, /🎉|🏆|✨|🏅|💔|😊|💖/u);
});

test("pages/index.vue compõe os blocos na ordem da tela e tira os componentes substituídos", () => {
  const source = read("pages/index.vue");
  const order = [
    "UserProfileCompletionBanner",
    "HomeGreeting",
    "HomeStatusCard",
    "HomeSummary",
    "HomeNotices",
    "UserLastDonation",
    "HomeTodoList",
  ];
  let last = -1;
  for (const name of order) {
    const at = source.indexOf(`<${name}`);
    assert.ok(at > last, `ordem ou ausência: ${name}`);
    last = at;
  }
  for (const name of ["UserDescription", "UserDonationSummary", "CommonDonationCTAs"]) {
    assert.doesNotMatch(source, new RegExp(`<${name}\\b`), name);
  }
  assert.match(source, /background:\s*var\(--cor-fundo\)/);
});

test("Description e DonationSummary saem; DonationCTAs fica porque pages/donations o usa", () => {
  for (const file of [
    "components/user/Description.vue",
    "components/user/DonationSummary.vue",
    "components/user/DonationSummaryMetric.vue",
  ]) {
    assert.ok(!exists(file), `ainda existe: ${file}`);
  }
  assert.ok(exists("components/common/DonationCTAs.vue"));
});

test("um único h1 na composição da tela Início", () => {
  const pieces = [
    "pages/index.vue",
    "components/user/ProfileCompletionBanner.vue",
    "components/home/HomeGreeting.vue",
    "components/home/HomeStatusCard.vue",
    "components/home/HomeSummary.vue",
    "components/home/HomeNotices.vue",
    "components/user/LastDonation.vue",
    "components/home/HomeTodoList.vue",
  ];
  const total = pieces.reduce(
    (count, file) => count + (read(file).match(/<h1[\s>]/g) || []).length,
    0,
  );
  assert.equal(total, 1);
});
