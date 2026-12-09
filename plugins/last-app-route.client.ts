import { defineNuxtPlugin } from "#app";
import { trackLastAppRoute } from "~/composables/useLastAppRoute";

// Registra o hook uma única vez. Roda ao lado do hook do posthog, que continua
// com o seu próprio afterEach.
export default defineNuxtPlugin(() => {
  const router = useRouter();

  trackLastAppRoute(router.currentRoute.value);
  router.afterEach((to) => {
    trackLastAppRoute(to);
  });
});
