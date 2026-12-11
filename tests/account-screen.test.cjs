// Conta: verificações de fonte da tela e do seletor de tipo sanguíneo.
// Mesmo estilo de tests/donations-screen.test.cjs.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (...parts) => fs.readFileSync(path.join(root, ...parts), "utf8");

const hex = /#[0-9a-fA-F]{3,8}\b/;
const emoji = /\p{Extended_Pictographic}/u;

const NEW_FILES = [
  "pages/account/index.vue",
  "components/account/AccountSummary.vue",
  "components/account/BloodTypeSelector.vue",
  "utils/accountSummary.ts",
];

test("Conta: continua rota de aba com a transição de hoje", () => {
  const source = read("pages/account/index.vue");
  assert.match(source, /bottomBar:\s*true/);
  assert.match(source, /slide-left-fast-and-furious/);
  assert.match(source, /mode:\s*"out-in"/);
});

test("Conta: alinha campos em colunas pela base", () => {
  const source = read("pages/account/index.vue");
  const columns = source.match(/\.two-columns\s*\{([^}]*)\}/)?.[1];
  assert.ok(columns, "regra .two-columns presente");
  assert.match(columns, /align-items:\s*end\s*;/);
});

test("Conta: um h1 e sem os antigos cabeçalho e rodapé", () => {
  const source = read("pages/account/index.vue");
  assert.equal((source.match(/<h1[\s>]/g) || []).length, 1, "um único h1");
  assert.match(source, /Minha conta/);
  assert.doesNotMatch(source, /CommonBackHeader/);
  assert.doesNotMatch(source, /CommonCoolFooter/);
  assert.match(source, /<AppActionFooter>/);
});

test("Conta: salvar usa AppButton e o carregamento da tela de registrar", () => {
  const source = read("pages/account/index.vue");
  assert.match(source, /<AppButton/);
  assert.match(source, /Salvando\.\.\./);
  assert.match(source, /:disabled="invalidChanges \|\| loading"/);
  assert.match(source, /:aria-busy="loading \? 'true' : undefined"/);
  assert.match(source, /is-loading/);
});

test("Conta: o hash da tentativa só vira salvo depois do envio", () => {
  const source = read("pages/account/index.vue");
  const guard = source.indexOf("const attemptHash = encodeBase64(form)");
  const send = source.indexOf("await userStore.updateUser");
  const persist = source.indexOf("persistedStateHash = attemptHash");

  assert.ok(guard > -1, "hash da tentativa guardado antes do envio");
  assert.ok(send > -1, "updateUser presente");
  assert.ok(persist > -1, "hash salvo atribuído");
  assert.ok(guard < send, "guardar antes do await");
  assert.ok(persist > send, "atribuir só depois do await");
});

test("Conta: mantém CEP, cidades, envio, cache do avatar e a volta", () => {
  const source = read("pages/account/index.vue");
  for (const call of [
    "getCepData(",
    "getCidadesFromEstado(",
    "userStore.updateUser(",
    "invalidateCache(",
    'navigateTo("/")',
    "onMounted(",
  ]) {
    assert.ok(source.includes(call), `falta ${call}`);
  }
  assert.match(source, /watch\(\(\) => form\.address_postalCode/);
  assert.match(source, /watch\(\(\) => form\.address_state/);
  assert.match(source, /loadingCepChange\.value = true/);
  assert.match(source, /requiredFields/);
  assert.match(source, /validAddress/);
});

test("Conta: o formulário não ganhou chave nem mudou a ordem", () => {
  const source = read("pages/account/index.vue");
  const start = source.indexOf("const form = reactive({");
  const end = source.indexOf("});", start);
  const block = source.slice(start, end);
  const keys = [...block.matchAll(/^\s{2}([A-Za-z_]+):/gm)].map(
    (match) => match[1],
  );

  assert.deepEqual(keys, [
    "id",
    "givenName",
    "surName",
    "email",
    "document",
    "gender",
    "birthDate",
    "bloodType",
    "phone",
    "address_postalCode",
    "address_state",
    "address_city",
    "address_neighborhood",
    "address_street",
    "address_number",
    "address_complement",
  ]);
});

test("Conta: motivo do botão desabilitado ligado por aria-describedby", () => {
  const source = read("pages/account/index.vue");
  assert.match(source, /id="account-reason"/);
  assert.match(
    source,
    /:aria-describedby="disabledReason \? 'account-reason' : undefined"/,
  );
  assert.doesNotMatch(source, /role="status"/);
  assert.doesNotMatch(source, /aria-live/);
  assert.match(source, /invalidReason\(form\)/);
});

test("Conta: não cria entradas para suporte nem exclusão", () => {
  const source = read("pages/account/index.vue");
  assert.doesNotMatch(source, /\/support/);
  assert.doesNotMatch(source, /\/account\/delete/);
});

test("Resumo do perfil: AvatarWidget e a linha da função pura", () => {
  const source = read("components/account/AccountSummary.vue");
  assert.match(source, /<AvatarWidget/);
  assert.match(source, /accountSummaryLine/);
  assert.match(source, /--cor-texto/);
  assert.match(source, /--cor-texto-2/);
});

test("Seletor de tipo sanguíneo: radiogroup, setas e tokens", () => {
  const source = read("components/account/BloodTypeSelector.vue");
  assert.match(source, /role="radiogroup"/);
  assert.match(source, /role="radio"/);
  assert.match(source, /:aria-checked=/);
  assert.match(source, /aria-posinset/);
  assert.match(source, /aria-setsize/);
  assert.match(source, /ArrowRight/);
  assert.match(source, /ArrowLeft/);
  assert.match(source, /ArrowUp/);
  assert.match(source, /ArrowDown/);
  assert.match(source, /"Home"/);
  assert.match(source, /"End"/);
  assert.match(source, /tabindex/);
  assert.doesNotMatch(source, /--hemo-color-text-secondary-opaque/);
  assert.match(source, /--cor-texto/);
  assert.match(source, /--cor-borda/);
  assert.match(source, /--cor-sangue/);
  assert.match(source, /--cor-sobre-sangue/);
});

test("componentes novos e a tela não usam hex nem emoji", () => {
  for (const file of NEW_FILES) {
    const source = read(file);
    assert.doesNotMatch(source, hex, `hex em ${file}`);
    assert.doesNotMatch(source, emoji, `emoji em ${file}`);
  }
});
