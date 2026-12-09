import { ref } from "vue";
import {
  INITIAL_LAST_APP_ROUTE,
  nextLastAppRoute,
  type RouteShellInfo,
} from "~/utils/routeShell";

// Estado único no cliente: a última rota nativa (fora dos serviços embutidos).
// O plugin `last-app-route` é o único que escreve nele.
const ultimaRotaDoApp = ref(INITIAL_LAST_APP_ROUTE);

export function useLastAppRoute() {
  return ultimaRotaDoApp;
}

export function trackLastAppRoute(to: RouteShellInfo) {
  ultimaRotaDoApp.value = nextLastAppRoute(ultimaRotaDoApp.value, to);
}
