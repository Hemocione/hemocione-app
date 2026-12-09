import { defineNuxtPlugin } from "#app";
import { trackLastAppRoute } from "~/composables/useLastAppRoute";
import { shouldRecordAppRoute } from "~/utils/routeShell";

// Registra o hook uma única vez. Roda ao lado do hook do posthog, que continua
// com o seu próprio afterEach.
export default defineNuxtPlugin(() => {
  const router = useRouter();

  trackLastAppRoute(router.currentRoute.value);
  router.afterEach((to, _from, failure) => {
    // Navegação abortada ou que falhou não abriu a rota: não guarda.
    if (!shouldRecordAppRoute(failure)) return;
    trackLastAppRoute(to);
  });
});
