// Barra inferior, sheet "Mais" e remoção do drawer: verificações de fonte.
// Mesmo estilo de tests/app-top-bar.test.cjs.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (...parts) => fs.readFileSync(path.join(root, ...parts), "utf8");
const exists = (...parts) => fs.existsSync(path.join(root, ...parts));

const walk = (dir, suffixes) => {
  const output = [];
  for (const entry of fs.readdirSync(path.join(root, dir), {
    withFileTypes: true,
  })) {
    const relative = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      output.push(...walk(relative, suffixes));
    } else if (suffixes.some((suffix) => entry.name.endsWith(suffix))) {
      output.push(relative);
    }
  }
  return output;
};

const appVue = read("app.vue");
const bottomBar = read("components/app/AppBottomBar.vue");
const sheet = read("components/app/AppSheet.vue");
const sheetIcon = read("components/app/AppSheetIcon.vue");
const topBar = read("components/app/AppTopBar.vue");
const layout = read("layouts/default.vue");
const globals = read("assets/css/globals.css");
const plugin = read("plugins/last-app-route.client.ts");
const keyboard = read("composables/useKeyboardOpen.ts");
const sheetItemsSource = read("utils/sheetItems.ts");

const TOP_PAGES = [
  "pages/index.vue",
  "pages/donations/index.vue",
  "pages/achievements/index.vue",
  "pages/account/index.vue",
];

const EMBED_PAGES = [
  "pages/ask-for-help/[...slug].vue",
  "pages/can-donate/[...slug].vue",
  "pages/competitions/[...slug].vue",
  "pages/events/[...slug].vue",
  "pages/hemarcio/[...slug].vue",
  "pages/institutions/[...slug].vue",
  "pages/jogos/[...slug].vue",
  "pages/where/[...slug].vue",
  "pages/test.vue",
];

const hex = /#[0-9a-fA-F]{3,8}\b/;

test("so as quatro paginas de topo declaram bottomBar", () => {
  const pages = walk("pages", [".vue"]);
  const withBottomBar = pages.filter((page) =>
    /bottomBar:\s*true/.test(read(page))
  );
  assert.deepEqual(withBottomBar.sort(), [...TOP_PAGES].sort());
});

test("nenhuma pagina embed declara bottomBar e todas tem allowFullscreen", () => {
  for (const page of EMBED_PAGES) {
    assert.ok(exists(page), `pagina embed ausente: ${page}`);
    const source = read(page);
    assert.match(source, /allowFullscreen:\s*true/, page);
    assert.doesNotMatch(source, /bottomBar/, page);
  }
});

test("app.vue renderiza a barra e o sheet fora do NuxtLayout/NuxtPage", () => {
  assert.match(appVue, /<AppBottomBar\b/);
  assert.match(appVue, /<AppSheet\b/);
  const nuxtLayout = appVue.match(/<NuxtLayout[\s\S]*?<\/NuxtLayout>/);
  assert.ok(nuxtLayout, "NuxtLayout ausente");
  assert.doesNotMatch(nuxtLayout[0], /AppBottomBar|AppSheet/);
});

test("app.vue liga --bottombar-size ao mesmo barVisible da barra", () => {
  assert.match(appVue, /barVisible\(/);
  assert.match(appVue, /"--bottombar-size"/);
  assert.match(appVue, /calc\(var\(--barra\) \+ env\(safe-area-inset-bottom\)\)/);
});

test("o topo nao importa mais o menu", () => {
  assert.doesNotMatch(topBar, /HamburguerMenu/);
});

test("o drawer nao existe mais", () => {
  assert.equal(exists("components/header/HamburguerMenu.vue"), false);
});

test("nenhum arquivo usa ElDrawer", () => {
  const sources = [
    ...walk("components", [".vue"]),
    ...walk("pages", [".vue"]),
    ...walk("layouts", [".vue"]),
    ...walk("composables", [".ts"]),
    ...walk("plugins", [".ts"]),
    ...walk("utils", [".ts"]),
  ];
  const offenders = sources.filter((file) => /ElDrawer/.test(read(file)));
  assert.deepEqual(offenders, []);
});

test("a barra e o sheet usam so tokens, sem hex", () => {
  for (const [file, source] of [
    ["AppBottomBar.vue", bottomBar],
    ["AppSheet.vue", sheet],
    ["AppSheetIcon.vue", sheetIcon],
  ]) {
    assert.doesNotMatch(source, hex, file);
  }
});

test("a barra tem os cinco itens, rotulos e aria", () => {
  for (const label of ["Início", "Doações", "Conquistas", "Conta", "Mais"]) {
    assert.ok(bottomBar.includes(label), `rotulo ausente: ${label}`);
  }
  assert.match(bottomBar, /<nav[^>]*aria-label="Principal"/);
  assert.match(bottomBar, /aria-current=/);
  assert.match(bottomBar, /'page'/);
  assert.match(bottomBar, /aria-haspopup="dialog"/);
  assert.match(bottomBar, /aria-controls="app-more-sheet"/);
  assert.match(bottomBar, /:aria-expanded="isOpen"/);
  assert.match(
    bottomBar,
    /label: "Início"[\s\S]*label: "Doações"[\s\S]*label: "Conquistas"[\s\S]*label: "Conta"/
  );
  assert.match(bottomBar, />Mais</);
});

test("a barra tem alvo de 48 px, altura com safe area e z-index acima do avatar", () => {
  assert.match(bottomBar, /min-height:\s*var\(--toque\)/);
  assert.match(bottomBar, /height:\s*calc\(var\(--barra\) \+ env\(safe-area-inset-bottom\)\)/);
  assert.match(bottomBar, /padding:\s*0 var\(--e-2\) env\(safe-area-inset-bottom\)/);
  assert.match(bottomBar, /z-index:\s*10/);
  assert.match(bottomBar, /background-color:\s*var\(--cor-superficie\)/);
  assert.match(bottomBar, /border-top:\s*1px solid var\(--cor-divisor\)/);
  assert.match(bottomBar, /font-size:\s*var\(--t-1\)/);
  assert.match(bottomBar, /font-weight:\s*600/);
  assert.doesNotMatch(bottomBar, /--cor-hemacia/);
  assert.doesNotMatch(bottomBar, /--cor-sangue-forte/);
  assert.match(bottomBar, /--cor-sangue/);
  assert.match(bottomBar, /app-bottom-bar__pill::before/);
  assert.match(bottomBar, /transform:\s*translateX\(-50%\)/);
  assert.match(bottomBar, /width:\s*24px/);
  assert.match(bottomBar, /height:\s*3px/);
  assert.match(bottomBar, /border-radius:\s*3px/);
  assert.match(bottomBar, /font-weight:\s*700/);
  assert.match(bottomBar, /item\.id === active && !isOpen/);
  assert.match(bottomBar, /:aria-current="item\.id === active \? 'page' : undefined"/);
});

test("a barra nao usa inert e nenhum nav tem inert", () => {
  assert.doesNotMatch(bottomBar, /inert/);
});

test("ate 360 px os rotulos cabem no item sem tracking exagerado", () => {
  const media = bottomBar.match(/@media \(max-width: 360px\) \{[\s\S]*?\n\}/);
  assert.ok(media, "media query de 360 px ausente");
  assert.match(media[0], /font-size:\s*0\.75rem/);
  assert.match(media[0], /letter-spacing:\s*-0\.01em/);
  assert.match(media[0], /max-width:\s*calc\(100% \+ 4px\)/);
  assert.match(media[0], /margin-inline:\s*-2px/);
  assert.doesNotMatch(media[0], /max-content/);

  const spacings = [
    ...bottomBar.matchAll(/letter-spacing:\s*(-?[\d.]+)em/g),
  ].map((match) => Number(match[1]));
  assert.ok(spacings.length > 0, "nenhum letter-spacing encontrado");
  for (const value of spacings) {
    assert.ok(value >= -0.02, `letter-spacing ${value}em menor que -0.02em`);
  }

  // Acima de 360 px o rotulo continua em 13 px (--t-1).
  assert.match(bottomBar, /font-size:\s*var\(--t-1\)/);
});

test("o sheet tem o modelo de dialogo completo", () => {
  assert.match(sheet, /role="dialog"/);
  assert.match(sheet, /aria-modal="true"/);
  assert.match(sheet, /aria-labelledby="app-more-sheet-title"/);
  assert.match(sheet, /id="app-more-sheet-title"/);
});

test("o inert do sheet fica dentro de um unico watch(isOpen)", () => {
  const template = sheet.match(/<template>[\s\S]*?\n<\/template>/)[0];
  assert.doesNotMatch(template, /inert/);

  const script = sheet.match(/<script setup[\s\S]*?<\/script>/)[0];
  const watchIndex = script.indexOf("watch(");
  assert.ok(watchIndex >= 0, "watch(isOpen) ausente");
  assert.doesNotMatch(script.slice(0, watchIndex), /toggleAttribute\("inert"/);
  assert.match(script.slice(watchIndex), /toggleAttribute\("inert", open\)/);
  assert.equal(
    (script.match(/toggleAttribute\("inert"/g) || []).length,
    2,
    "o inert deve ser ligado/desligado so no watch"
  );
});

test("o sheet fecha pelos caminhos esperados e devolve o foco ao Mais", () => {
  assert.match(sheet, /data-more-sheet-trigger/);
  assert.match(sheet, /handlePopState/);
  assert.match(sheet, /pushOverlayHistoryEntry\("sheet"\)/);
  assert.match(sheet, /event\.key === "Escape"/);
  assert.match(sheet, /restoreFocus:\s*false/);
  assert.match(sheet, /event\.key !== "Tab"/);
});

test("o sheet tem os grupos, a versao e o dialogo de sair", () => {
  assert.match(sheet, /sheetItems\(/);
  assert.match(sheet, /pkg\.version/);
  assert.match(sheet, /CLICKS_REQUIRED = 5/);
  assert.match(sheet, /TIME_WINDOW = 3000/);
  assert.match(sheet, /navigateTo\("\/test"\)/);
  assert.match(sheet, /userStore\.logout\(\)/);
  assert.match(sheet, /AppLauncher\.openUrl/);
  assert.match(sheetItemsSource, /apoie\.hemocione\.com\.br/);
  assert.match(sheetIcon, /name === .external-link./);
});

test("o sheet respeita reduced motion", () => {
  assert.match(sheet, /prefers-reduced-motion: reduce/);
});

test("nenhum destino do drawer se perdeu", () => {
  const barRoutes = [...bottomBar.matchAll(/to:\s*"([^"]+)"/g)].map(
    (match) => match[1]
  );
  const sheetRoutes = [...sheetItemsSource.matchAll(/to:\s*"([^"]+)"/g)].map(
    (match) => match[1]
  );
  const testRoute = /navigateTo\("\/test"\)/.test(sheet) ? ["/test"] : [];
  const routes = new Set([...barRoutes, ...sheetRoutes, ...testRoute]);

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
    "/test",
  ];
  for (const route of expected) {
    assert.ok(routes.has(route), `destino perdido: ${route}`);
  }
});

test("o layout desconta a barra e as paginas reservam o proprio espaco", () => {
  assert.match(layout, /min-height:[\s\S]*var\(--bottombar-size\)/);
  assert.match(layout, /padding-bottom:\s*var\(--bottombar-size\)/);
  // A Conta rola junto com a pagina e reserva o rodape fixo e a area segura.
  assert.match(
    read("pages/account/index.vue"),
    /padding:[^;]*var\(--toque\)[^;]*env\(safe-area-inset-bottom\)/
  );
  assert.match(
    read("pages/achievements/index.vue"),
    /height:\s*calc\([^;\n]*var\(--bottombar-size\)/
  );
});

test("a barra esconde com o teclado sem plugin nativo", () => {
  assert.doesNotMatch(read("package.json"), /@capacitor\/keyboard/);
  assert.doesNotMatch(keyboard, /@capacitor\/keyboard/);
  assert.match(keyboard, /focusin/);
  assert.match(keyboard, /focusout/);
  assert.match(keyboard, /FOCUS_OUT_DELAY_MS = 100/);
  assert.match(keyboard, /isTextEntry/);
});

test("as regras de drawer sairam do globals.css", () => {
  assert.doesNotMatch(globals, /\.el-drawer/);
  assert.doesNotMatch(globals, /--hemo-color-focus:\s*#a8c7fa/);
});

test("a ultima rota do app ignora navegacao que falhou", () => {
  assert.match(plugin, /afterEach\(\(to, _from, failure\)/);
  assert.match(plugin, /shouldRecordAppRoute\(failure\)/);
  assert.match(read("utils/routeShell.ts"), /export function shouldRecordAppRoute/);
});
