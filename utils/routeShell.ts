// Regras puras da moldura do app: qual rota é um serviço embutido, como o topo
// chama cada serviço e qual foi a última rota nativa visitada.

export const INITIAL_LAST_APP_ROUTE = "/";

export interface RouteShellInfo {
  fullPath: string;
  meta?: { allowFullscreen?: unknown } | null;
}

export function isEmbedRoute(
  meta?: { allowFullscreen?: unknown } | null
): boolean {
  return meta?.allowFullscreen === true;
}

const EMBED_TITLES: ReadonlyArray<readonly [prefix: string, title: string]> = [
  ["/events", "Eventos"],
  ["/competitions", "Copas Hemocione"],
  ["/jogos", "Jogos"],
  ["/where", "Onde Doar"],
  ["/can-donate", "Posso Doar?"],
  ["/hemarcio", "Hemárcio"],
  ["/ask-for-help", "Pedir Ajuda"],
  ["/institutions", "Instituições"],
  ["/test", "Teste"],
];

export function embedTitle(path: string): string {
  for (const [prefix, title] of EMBED_TITLES) {
    if (path === prefix || path.startsWith(`${prefix}/`)) {
      return title;
    }
  }

  return "Hemocione";
}

// A rota do iframe não conta como rota do app: o Voltar do embed precisa
// levar a pessoa de volta ao último destino nativo, com query.
export function nextLastAppRoute(
  previous: string,
  to: RouteShellInfo
): string {
  return isEmbedRoute(to.meta) ? previous : to.fullPath;
}

// O afterEach do vue-router entrega a falha de navegação no terceiro
// argumento. Navegação abortada ou que falhou não pode virar "última rota do
// app": a rota nunca abriu, e o Voltar do embed levaria a uma tela inexistente.
export function shouldRecordAppRoute(failure?: unknown | null): boolean {
  return !failure;
}

export type BarItem = "inicio" | "doacoes" | "conquistas" | "conta";

// Só as páginas de topo declaram `bottomBar: true`; qualquer outra rota fica
// sem a barra, inclusive as novas.
export function isBottomBarRoute(
  meta?: { bottomBar?: unknown } | null
): boolean {
  return meta?.bottomBar === true;
}

const BAR_ITEM_PREFIXES: ReadonlyArray<readonly [prefix: string, item: BarItem]> = [
  ["/donations", "doacoes"],
  ["/achievements", "conquistas"],
  ["/account", "conta"],
];

export function activeBarItem(path: string): BarItem | null {
  if (path === "/") {
    return "inicio";
  }

  for (const [prefix, item] of BAR_ITEM_PREFIXES) {
    if (path === prefix || path.startsWith(`${prefix}/`)) {
      return item;
    }
  }

  return null;
}

export interface BarVisibilityInput {
  meta?: { bottomBar?: unknown } | null;
  loggedIn?: unknown;
  keyboardOpen?: unknown;
}

export function barVisible({
  meta,
  loggedIn,
  keyboardOpen,
}: BarVisibilityInput): boolean {
  return isBottomBarRoute(meta) && Boolean(loggedIn) && !keyboardOpen;
}
