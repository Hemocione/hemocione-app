import { ref } from "vue";
import {
  INITIAL_LAST_APP_ROUTE,
  nextLastAppRoute,
  type RouteShellInfo,
} from "~/utils/routeShell";

// Estado unico no cliente: a ultima rota nativa (fora dos servicos embutidos).
// O plugin `last-app-route` e o unico que escreve nele.
const ultimaRotaDoApp = ref(INITIAL_LAST_APP_ROUTE);

export function useLastAppRoute() {
  return ultimaRotaDoApp;
}

export function trackLastAppRoute(to: RouteShellInfo) {
  ultimaRotaDoApp.value = nextLastAppRoute(ultimaRotaDoApp.value, to);
}
