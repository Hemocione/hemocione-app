// Regras puras da moldura do app: qual rota e um servico embutido, como o topo
// chama cada servico e qual foi a ultima rota nativa visitada.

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

// A rota do iframe nao conta como rota do app: o Voltar do embed precisa
// levar a pessoa de volta ao ultimo destino nativo, com query.
export function nextLastAppRoute(
  previous: string,
  to: RouteShellInfo
): string {
  return isEmbedRoute(to.meta) ? previous : to.fullPath;
}
