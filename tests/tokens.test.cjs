// Valores esperados dos tokens e limites de contraste WCAG 2.x: 4.5:1 texto,
// 3:1 componente e foco. Também confere aliases e fonte autohospedada.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const tokensCss = fs.readFileSync(
  path.join(root, "assets/css/tokens.css"),
  "utf8",
);
const globalsCss = fs.readFileSync(
  path.join(root, "assets/css/globals.css"),
  "utf8",
);
const nuxtConfig = fs.readFileSync(path.join(root, "nuxt.config.ts"), "utf8");

const parseBlock = (css, selector) => {
  const index = css.indexOf(selector);
  assert.notEqual(index, -1, `seletor ausente em tokens.css: ${selector}`);
  const start = css.indexOf("{", index);
  const end = css.indexOf("}", start);
  assert.ok(start !== -1 && end !== -1, `bloco sem fim: ${selector}`);

  const declarations = {};
  const body = css.slice(start + 1, end).replace(/\/\*[\s\S]*?\*\//g, "");
  for (const chunk of body.split(";")) {
    const separator = chunk.indexOf(":");
    if (separator === -1) continue;
    declarations[chunk.slice(0, separator).trim()] = chunk
      .slice(separator + 1)
      .trim()
      .toLowerCase();
  }
  return declarations;
};

const light = parseBlock(tokensCss, ":root");
const dark = parseBlock(tokensCss, ':root[data-theme="dark"]');

const TOKENS = {
  "--cor-sangue": ["#bb0a08", "#ff8a80"],
  "--cor-sangue-forte": ["#8a0000", "#ffb4ab"],
  "--cor-hemacia": ["#fce8e7", "#3b1a1b"],
  "--cor-sobre-sangue": ["#ffffff", "#2a0605"],
  "--cor-fundo": ["#f6f4f5", "#171214"],
  "--cor-superficie": ["#ffffff", "#231c1f"],
  "--cor-superficie-2": ["#efeaec", "#2e2629"],
  "--cor-texto": ["#221b1e", "#f3ecee"],
  "--cor-texto-2": ["#5e5459", "#bfb3b8"],
  "--cor-borda": ["#8a7f84", "#7d7176"],
  "--cor-divisor": ["#e4dee1", "#3a3135"],
  "--cor-apto": ["#14713f", "#6fd69b"],
  "--cor-apto-fundo": ["#e3f4ea", "#173323"],
  "--cor-plasma": ["#6b4a00", "#f2c14e"],
  "--cor-plasma-fundo": ["#fff1c9", "#3a2e10"],
  "--cor-foco": ["#0b57d0", "#a8c7fa"],
};

const channel = (value) => {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

const luminance = (hex) => {
  const digits = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(digits.slice(i, i + 2), 16));
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
};

const contrast = (a, b) => {
  const first = luminance(a);
  const second = luminance(b);
  return (
    (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05)
  );
};

const CONTRAST_PAIRS = [
  ["claro: texto / fundo", light, "--cor-texto", "--cor-fundo", 4.5],
  [
    "claro: texto 2 / superfície",
    light,
    "--cor-texto-2",
    "--cor-superficie",
    4.5,
  ],
  ["claro: texto 2 / fundo", light, "--cor-texto-2", "--cor-fundo", 4.5],
  ["claro: sangue / superfície", light, "--cor-sangue", "--cor-superficie", 4.5],
  [
    "claro: sobre sangue / sangue",
    light,
    "--cor-sobre-sangue",
    "--cor-sangue",
    4.5,
  ],
  [
    "claro: sangue forte / hemácia",
    light,
    "--cor-sangue-forte",
    "--cor-hemacia",
    4.5,
  ],
  ["claro: apto / superfície", light, "--cor-apto", "--cor-superficie", 4.5],
  ["claro: apto / apto fundo", light, "--cor-apto", "--cor-apto-fundo", 4.5],
  [
    "claro: plasma / plasma fundo",
    light,
    "--cor-plasma",
    "--cor-plasma-fundo",
    4.5,
  ],
  ["claro: borda / superfície", light, "--cor-borda", "--cor-superficie", 3],
  ["claro: foco / superfície", light, "--cor-foco", "--cor-superficie", 3],
  ["escuro: texto / fundo", dark, "--cor-texto", "--cor-fundo", 4.5],
  [
    "escuro: texto 2 / superfície",
    dark,
    "--cor-texto-2",
    "--cor-superficie",
    4.5,
  ],
  ["escuro: sangue / superfície", dark, "--cor-sangue", "--cor-superficie", 4.5],
  [
    "escuro: sobre sangue / sangue",
    dark,
    "--cor-sobre-sangue",
    "--cor-sangue",
    4.5,
  ],
  ["escuro: apto / superfície", dark, "--cor-apto", "--cor-superficie", 4.5],
  ["escuro: plasma / superfície", dark, "--cor-plasma", "--cor-superficie", 4.5],
  ["escuro: borda / superfície", dark, "--cor-borda", "--cor-superficie", 3],
  ["escuro: foco / superfície", dark, "--cor-foco", "--cor-superficie", 3],
];

test("define os tokens de cor do protótipo nos dois temas", () => {
  for (const [token, [expectedLight, expectedDark]] of Object.entries(TOKENS)) {
    assert.equal(light[token], expectedLight, `tema claro: ${token}`);
    assert.equal(dark[token], expectedDark, `tema escuro: ${token}`);
  }
});

test("mantém o tema escuro inerte: sem prefers-color-scheme", () => {
  assert.ok(!tokensCss.includes("prefers-color-scheme"));
  assert.ok(tokensCss.includes(':root[data-theme="dark"]'));
});

test("define escalas, raios e medidas do protótipo", () => {
  const expected = {
    "--t-1": "0.8125rem",
    "--t-2": "0.9375rem",
    "--t-3": "1.0625rem",
    "--t-4": "1.375rem",
    "--t-5": "2rem",
    "--t-6": "3.25rem",
    "--e-1": "4px",
    "--e-2": "8px",
    "--e-3": "12px",
    "--e-4": "16px",
    "--e-5": "24px",
    "--e-6": "32px",
    "--raio-campo": "12px",
    "--raio-bloco": "20px",
    "--raio-pilula": "999px",
    "--toque": "48px",
    "--topo": "56px",
    "--barra": "64px",
  };
  for (const [token, value] of Object.entries(expected)) {
    assert.equal(light[token], value, `token ausente ou diferente: ${token}`);
  }
  assert.match(light["--fonte-texto"], /^"atkinson hyperlegible next"/);
  assert.match(light["--fonte-marca"], /^"baloo 2"/);
});

test("os pares de contraste do doc passam no mínimo WCAG", () => {
  for (const [name, theme, fg, bg, minimum] of CONTRAST_PAIRS) {
    const foreground = theme[fg];
    const background = theme[bg];
    assert.ok(foreground && background, `par sem token: ${name}`);
    const ratio = contrast(foreground, background);
    assert.ok(
      ratio >= minimum,
      `${name}: ${ratio.toFixed(2)}:1 < ${minimum}:1 (${foreground} / ${background})`,
    );
  }
});

test("os aliases antigos apontam para os tokens sem mudar pixel", () => {
  const globalsRoot = parseBlock(globalsCss, ":root");
  assert.equal(globalsRoot["--hemo-color-primary"], "var(--cor-sangue)");
  assert.equal(
    globalsRoot["--hemo-color-primary-dark"],
    "var(--cor-sangue-forte)",
  );
  assert.equal(globalsRoot["--hemo-color-success"], "var(--cor-apto)");
  assert.equal(globalsRoot["--hemo-color-focus"], "var(--cor-foco)");
  assert.equal(globalsRoot["--hemo-color-primary-light"], "#ff6262");
  assert.equal(globalsRoot["--hemo-color-secondary"], "#f2f2f2");
  assert.ok(!/--hemo-color-primary:\s*#/.test(globalsCss));
  assert.ok(!/--hemo-color-success:\s*#/.test(globalsCss));
});

test("os cinzas do Element Plus de success/danger/error existem", () => {
  const globalsRoot = parseBlock(globalsCss, ":root");
  const expected = {
    "--el-color-success-light-5": "#5ea67f",
    "--el-color-success-light-7": "#a0cdb5",
    "--el-color-success-light-8": "#c2e0cf",
    "--el-color-danger-light-5": "#df6360",
    "--el-color-danger-light-7": "#eda5a4",
    "--el-color-danger-light-8": "#f5c7c5",
    "--el-color-error-light-5": "#df6360",
    "--el-color-error-light-7": "#eda5a4",
    "--el-color-error-light-8": "#f5c7c5",
  };
  for (const [token, value] of Object.entries(expected)) {
    assert.equal(globalsRoot[token], `${value} !important`, token);
  }
});

test("carrega tokens antes de globals e a fonte nova sem Lato", () => {
  const tokensIndex = nuxtConfig.indexOf('"assets/css/tokens.css"');
  const globalsIndex = nuxtConfig.indexOf('"assets/css/globals.css"');
  assert.ok(tokensIndex !== -1, "tokens.css ausente do nuxt.config.ts");
  assert.ok(tokensIndex < globalsIndex, "tokens.css deve vir antes de globals.css");

  assert.ok(!nuxtConfig.includes("Lato"), "nuxt.config.ts ainda cita Lato");
  assert.ok(nuxtConfig.includes('"Atkinson Hyperlegible Next": [400, 600, 700]'));
  assert.match(nuxtConfig, /download:\s*true/);
  assert.ok(globalsCss.includes("font-family: var(--fonte-texto)"));
});
