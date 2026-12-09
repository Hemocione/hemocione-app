<template>
  <header class="app-top-bar">
    <div v-if="isEmbed" class="app-top-bar__embed">
      <button
        type="button"
        class="app-top-bar__back"
        aria-label="Voltar"
        @click="goBack"
      >
        <svg
          aria-hidden="true"
          focusable="false"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M19 12H5" />
          <path d="M12 19l-7-7 7-7" />
        </svg>
      </button>
      <span class="app-top-bar__title">{{ title }}</span>
    </div>
    <NuxtLink v-else to="/" class="app-top-bar__logo" aria-label="Hemocione">
      <img
        src="/logos/principal-horizontal-cionepreto.svg"
        alt="Hemocione"
      />
    </NuxtLink>
    <HeaderHamburguerMenu />
  </header>
</template>

<script setup lang="ts">
import { embedTitle, isEmbedRoute } from "~/utils/routeShell";
import { useLastAppRoute } from "~/composables/useLastAppRoute";

const route = useRoute();
const lastAppRoute = useLastAppRoute();

const isEmbed = computed(() => isEmbedRoute(route.meta));
const title = computed(() => embedTitle(route.path));

// O embed é uma SPA dentro de um iframe: o histórico dele entra no histórico
// da janela, então voltar pelo navegador cairia numa tela de dentro do embed.
const goBack = () => navigateTo(lastAppRoute.value);
</script>

<style scoped>
.app-top-bar {
  /* O seletor global de header clareia o anel de foco para o drawer escuro.
     Esta barra é clara, então volta ao token de foco do tema. */
  --hemo-color-focus: var(--cor-foco);
  box-sizing: border-box;
  height: 100%;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--e-2);
  padding: env(safe-area-inset-top) var(--e-4) 0;
  background-color: var(--cor-superficie);
  color: var(--cor-texto);
  border-bottom: 1px solid var(--cor-divisor);
}

.app-top-bar__logo {
  display: flex;
  align-items: center;
  min-width: 0;
  border-radius: var(--raio-campo);
}

.app-top-bar__logo img {
  display: block;
  width: auto;
  height: 24px;
  max-width: 100%;
}

.app-top-bar__embed {
  display: flex;
  align-items: center;
  gap: var(--e-2);
  min-width: 0;
  flex: 1;
}

.app-top-bar__back {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--toque);
  height: var(--toque);
  min-width: var(--toque);
  padding: 0;
  border: 0;
  border-radius: var(--raio-campo);
  background: transparent;
  color: inherit;
  cursor: pointer;
}

.app-top-bar__back svg {
  width: 24px;
  height: 24px;
}

.app-top-bar__title {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: var(--fonte-texto);
  font-size: var(--t-3);
  font-weight: 600;
  color: var(--cor-texto);
}
</style>
