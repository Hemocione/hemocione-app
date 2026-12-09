import { defineNuxtPlugin } from "#app";
import { trackLastAppRoute } from "~/composables/useLastAppRoute";

// Registra o hook uma unica vez. Roda ao lado do hook do posthog, que continua
// com o seu proprio afterEach.
export default defineNuxtPlugin(() => {
  const router = useRouter();

  trackLastAppRoute(router.currentRoute.value);
  router.afterEach((to) => {
    trackLastAppRoute(to);
  });
});
