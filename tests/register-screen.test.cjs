// Registrar doação: verificações de fonte da tela e dos componentes novos.
// Mesmo estilo de tests/donations-screen.test.cjs.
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
  "pages/donations/new.vue",
  "components/app/AppPageHeader.vue",
  "components/app/AppActionFooter.vue",
  "components/app/AppBloodBankPicker.vue",
  "utils/registerDonation.ts",
];

test("Registrar: um h1 no cabeçalho e nenhum na página", () => {
  assert.ok(exists("components/app/AppPageHeader.vue"));
  const header = read("components/app/AppPageHeader.vue");
  const page = read("pages/donations/new.vue");
  assert.equal((header.match(/<h1[\s>]/g) || []).length, 1, "um único h1");
  assert.doesNotMatch(page, /<h1[\s>]/);
  assert.match(header, /aria-label="Voltar"/);
  assert.match(page, /<AppPageHeader[^>]*back-to="\/donations"/);
});

test("Registrar: sem os componentes antigos, com os novos", () => {
  const page = read("pages/donations/new.vue");
  assert.doesNotMatch(page, /ElSelect/);
  assert.doesNotMatch(page, /ElDatePicker/);
  assert.doesNotMatch(page, /ElForm/);
  assert.doesNotMatch(page, /CommonBackHeader/);
  assert.doesNotMatch(page, /CommonCoolFooter/);
  assert.match(page, /<AppPageHeader/);
  assert.match(page, /<AppActionFooter>/);
  assert.match(page, /<AppBloodBankPicker/);
});

test("Registrar: mantém o fluxo e a transição da tela", () => {
  const page = read("pages/donations/new.vue");
  assert.match(page, /scheduleReviewPrompt/);
  assert.match(page, /createUserDonation/);
  assert.match(page, /getBloodBanks/);
  assert.match(page, /lastDonationBloodBankLocationId/);
  assert.match(page, /HemoMessage/);
  assert.match(page, /statusCode === 409/);
  assert.match(
    page,
    /Erro ao registrar doação\. Por favor, tente novamente mais tarde\./,
  );
  assert.match(page, /pageTransition:\s*\{/);
  assert.match(page, /slide-top-fast-and-furious/);
  assert.match(page, /mode:\s*"out-in"/);
});

test("Registrar: o envio usa try/finally e o loading sempre volta", () => {
  const page = read("pages/donations/new.vue");
  assert.match(page, /loading\.value = true;[\s\S]*?try \{/);
  assert.match(page, /finally \{\s*loading\.value = false;\s*\}/);
  assert.equal((page.match(/loading\.value = true/g) || []).length, 1);
});

test("Registrar: o picker continua ativo com 'não encontrei' marcado", () => {
  const page = read("pages/donations/new.vue");
  assert.doesNotMatch(page, /disabled[^>]{0,160}bloodbankNotFound/);
  assert.match(page, /<AppBloodBankPicker[\s\S]*?v-if="bloodBanks.length"/);
  assert.match(page, /v-model="form\.bloodBanksLocationId"/);
  assert.match(page, /v-model:text="bankText"/);
  assert.match(
    page,
    /watch\(bloodbankNotFound,[\s\S]*?form\.bloodBanksLocationId = "";[\s\S]*?bankText\.value = "";/,
  );
  assert.match(
    page,
    /watch\(\s*\(\) => form\.bloodBanksLocationId,[\s\S]*?bloodbankNotFound\.value = false;/,
  );
});

test("Registrar: checkbox nativo sem emoji e campo de nome do local", () => {
  const page = read("pages/donations/new.vue");
  assert.match(page, /<input type="checkbox" v-model="bloodbankNotFound"/);
  assert.match(page, /Não encontrei o local na lista/);
  assert.match(page, /<label class="field__label" for="blood-bank-name">Nome do local<\/label>/);
  assert.match(page, /v-model="form\.bloodBankName"/);
});

test("Registrar: data nativa com max, apoio e erro", () => {
  const page = read("pages/donations/new.vue");
  assert.match(page, /<input[\s\S]*?type="date"/);
  assert.match(page, /:max="today"/);
  assert.match(page, /:aria-invalid="isDateInvalid \? 'true' : undefined"/);
  assert.match(page, /Datas futuras ficam bloqueadas\./);
  assert.match(page, /A data da doação não pode ser no futuro\./);
  assert.match(page, /todayInputValue/);
  assert.match(page, /isFutureDay/);
  assert.match(page, /dateInputToDonationDate/);
});

test("Registrar: o dia de hoje é recalculado no uso", () => {
  const page = read("pages/donations/new.vue");
  assert.match(page, /const now = ref\(new Date\(\)\);/);
  assert.match(
    page,
    /const today = computed\(\(\) => todayInputValue\(now\.value\)\);/,
  );
  assert.match(page, /now\.value = new Date\(\);/);
  assert.match(page, /@focus="refreshToday"/);
  assert.match(page, /isFutureDay\(form\.date, now\.value\)/);
  assert.match(page, /now: now\.value/);
  assert.match(page, /refreshToday\(\);\s*\n\s*loading\.value = true;/);
  assert.match(page, /date: today\.value/);
});

test("Registrar: mantém o texto de hoje e não promete status", () => {
  const page = read("pages/donations/new.vue");
  assert.match(page, /Olá, \{\{ userName \?\? "doador" \}\}!/);
  assert.match(
    page,
    /Adicione mais informações para registrarmos sua doação/,
  );
  assert.doesNotMatch(page, /histórico na hora/);
  assert.doesNotMatch(page, emoji);
});

test("Registrar: sucesso anunciado e foco no botão do rodapé", () => {
  const page = read("pages/donations/new.vue");
  assert.match(page, /<p role="status">Doação registrada com sucesso!<\/p>/);
  assert.match(page, /ref="footerButton"/);
  assert.match(page, /footerButton\.value\?\.\$el\?\.focus\(\)/);
  assert.match(page, /Voltar para o início/);
  assert.match(page, /navigateTo\("\/"\)/);
  assert.match(page, /<AppActionFooter>/);
});

test("AppBloodBankPicker: combobox ARIA 1.2 completo", () => {
  const picker = read("components/app/AppBloodBankPicker.vue");
  assert.match(picker, /role="combobox"/);
  assert.match(picker, /:aria-expanded="open \? 'true' : 'false'"/);
  assert.match(picker, /:aria-controls="listboxId"/);
  assert.match(picker, /:aria-activedescendant="activeDescendant"/);
  assert.match(picker, /role="listbox"/);
  assert.match(picker, /role="option"/);
  assert.match(picker, /:aria-selected=/);
  assert.match(picker, /aria-label="Limpar local"/);
});

test("AppBloodBankPicker: teclado, mensagem e funções puras", () => {
  const picker = read("components/app/AppBloodBankPicker.vue");
  for (const key of ["ArrowDown", "ArrowUp", "Home", "End", "Enter", "Escape"]) {
    assert.ok(picker.includes(`case "${key}"`), `tecla ausente: ${key}`);
  }
  assert.match(
    picker,
    /role="status"[\s\S]*?Nenhum local encontrado|Nenhum local encontrado[\s\S]*?role="status"/,
  );
  assert.match(picker, /filterBloodBanks/);
  assert.match(picker, /reconcileBankSelection/);
  assert.match(picker, /aria-describedby/);
});

test("AppBloodBankPicker: a região de status fica sempre no DOM", () => {
  const picker = read("components/app/AppBloodBankPicker.vue");
  const region = picker.match(/<p\s[\s\S]*?role="status"[\s\S]*?<\/p>/);
  assert.ok(region, "região de status ausente");
  assert.doesNotMatch(region[0], /\bv-if\b/, "região não pode ser criada sob demanda");
  assert.match(region[0], /\{\{\s*emptyMessage\s*\}\}/);
  assert.match(region[0], /__empty--hidden/);
  assert.match(picker, /const emptyMessage = computed/);
  assert.match(picker, /Nenhum local encontrado/);
});

test("AppBloodBankPicker: dica pede escolha na lista e fica ligada ao campo", () => {
  const picker = read("components/app/AppBloodBankPicker.vue");
  const page = read("pages/donations/new.vue");
  assert.match(picker, /showsBankPickerHint/);
  assert.match(picker, />\s*Escolha um local da lista\s*</);
  assert.match(picker, /:id="hintId"/);
  assert.match(picker, /ids\.push\(hintId\)/);
  assert.match(picker, /var\(--cor-texto-2\)/);
  assert.match(page, /:not-found="bloodbankNotFound"/);
});

test("AppActionFooter: rodapé fixo com safe area e tokens", () => {
  const footer = read("components/app/AppActionFooter.vue");
  assert.match(footer, /position: fixed/);
  assert.match(footer, /env\(safe-area-inset-bottom\)/);
  assert.match(footer, /var\(--cor-superficie\)/);
  assert.match(footer, /var\(--cor-divisor\)/);
  assert.match(footer, /:deep\(\.app-button\)/);
  assert.match(footer, /width: 100%/);
});

test("Registrar: o botão fica ocupado durante o envio", () => {
  const page = read("pages/donations/new.vue");
  assert.match(
    page,
    /:disabled="loading \|\| \(!donationRegistered && !canRegister\)"/,
  );
  assert.match(page, /:class="\{ 'is-loading': loading \}"/);
  assert.match(page, /\.footer-button\.is-loading:disabled/);
  assert.match(page, /:aria-busy="loading \? 'true' : undefined"/);
});

test("AppButton: o estado desabilitado é visível", () => {
  const button = read("components/app/AppButton.vue");
  assert.match(button, /\.app-button:disabled\s*\{/);
  assert.match(button, /cursor:\s*not-allowed/);
  assert.match(button, /var\(--cor-superficie-2\)/);
});

test("Registrar: nenhum hex nem emoji nos arquivos novos", () => {
  for (const file of NEW_FILES) {
    const source = read(file);
    assert.doesNotMatch(source, hex, `hex em ${file}`);
    assert.doesNotMatch(source, emoji, `emoji em ${file}`);
  }
});
