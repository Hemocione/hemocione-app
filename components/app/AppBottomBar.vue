<template>
  <nav class="app-bottom-bar" aria-label="Principal">
    <NuxtLink
      v-for="item in items"
      :key="item.id"
      :to="item.to"
      class="app-bottom-bar__item"
      :class="{ 'app-bottom-bar__item--active': item.id === active && !isOpen }"
      data-bottom-bar-destination
      :aria-current="item.id === active ? 'page' : undefined"
    >
      <span class="app-bottom-bar__pill">
        <span class="app-bottom-bar__icon" aria-hidden="true">
          <svg
            v-if="item.icon === 'house'"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            focusable="false"
          >
            <path d="M3 10.5 12 3l9 7.5" />
            <path d="M5.5 9v10.5a.5.5 0 0 0 .5.5h12a.5.5 0 0 0 .5-.5V9" />
            <path d="M9.5 20v-5.5h5V20" />
          </svg>
          <svg
            v-else-if="item.icon === 'syringe'"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            focusable="false"
          >
            <path d="m18 2 4 4" />
            <path d="m17 7 3-3" />
            <path d="M19 9 8.7 19.3a2.4 2.4 0 0 1-3.4 0l-.6-.6a2.4 2.4 0 0 1 0-3.4L15 5" />
            <path d="m9 11 4 4" />
            <path d="m5 19-3 3" />
            <path d="m14 4 6 6" />
          </svg>
          <svg
            v-else-if="item.icon === 'medal'"
            viewBox="0 0 24 24"
            fill="none"
            focusable="false"
          >
            <path d="M7 2h4l2.4 7H9.4L7 2Z" fill="currentColor" />
            <path d="M17 2h-4l-2.4 7h4L17 2Z" fill="currentColor" />
            <circle
              cx="12"
              cy="15.5"
              r="5.5"
              stroke="currentColor"
              stroke-width="2"
            />
          </svg>
          <svg
            v-else-if="item.icon === 'account'"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            focusable="false"
          >
            <circle cx="8.5" cy="7" r="3" />
            <path d="M2.5 20v-1a5 5 0 0 1 5-5h3a5 5 0 0 1 3.4 1.4" />
            <circle cx="17.5" cy="17" r="3" />
            <path d="M17.5 12.5v1M17.5 20.5v1M13 17h1M21 17h1" />
          </svg>
        </span>
        <span class="app-bottom-bar__label">{{ item.label }}</span>
      </span>
    </NuxtLink>

    <button
      type="button"
      class="app-bottom-bar__item"
      :class="{ 'app-bottom-bar__item--active': isOpen }"
      aria-haspopup="dialog"
      aria-controls="app-more-sheet"
      :aria-expanded="isOpen"
      data-more-sheet-trigger
      @click="toggle"
    >
      <span class="app-bottom-bar__pill">
        <span class="app-bottom-bar__icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="currentColor" focusable="false">
            <circle cx="5" cy="12" r="1.7" />
            <circle cx="12" cy="12" r="1.7" />
            <circle cx="19" cy="12" r="1.7" />
          </svg>
        </span>
        <span class="app-bottom-bar__label">Mais</span>
      </span>
    </button>
  </nav>
</template>

<script setup lang="ts">
import { activeBarItem } from "~/utils/routeShell";

const route = useRoute();
const { isOpen, toggle } = useMoreSheet();

const items = [
  { id: "inicio", label: "Início", icon: "house", to: "/" },
  { id: "doacoes", label: "Doações", icon: "syringe", to: "/donations" },
  { id: "conquistas", label: "Conquistas", icon: "medal", to: "/achievements" },
  { id: "conta", label: "Conta", icon: "account", to: "/account" },
] as const;

const active = computed(() => activeBarItem(route.path));
</script>

<style scoped>
.app-bottom-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  /* Acima das camadas do avatar (máximo 6); abaixo do sheet e dos diálogos. */
  z-index: 10;
  display: flex;
  align-items: stretch;
  box-sizing: border-box;
  height: calc(var(--barra) + env(safe-area-inset-bottom));
  padding: 0 var(--e-2) env(safe-area-inset-bottom);
  background-color: var(--cor-superficie);
  border-top: 1px solid var(--cor-divisor);
  font-family: var(--fonte-texto);
}

.app-bottom-bar__item {
  display: flex;
  flex: 1 1 0;
  align-items: center;
  justify-content: center;
  min-width: 0;
  min-height: var(--toque);
  padding: 0;
  border: 0;
  border-radius: var(--raio-pilula);
  background: transparent;
  color: var(--cor-texto-2);
  font-family: inherit;
  cursor: pointer;
}

.app-bottom-bar__item--active {
  color: var(--cor-sangue);
}

.app-bottom-bar__pill {
  position: relative;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  max-width: 100%;
  padding: var(--e-1) 4px;
  border-radius: var(--raio-pilula);
  line-height: 1;
}

.app-bottom-bar__item--active .app-bottom-bar__pill::before {
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 24px;
  height: 3px;
  border-radius: 3px;
  background: var(--cor-sangue);
  content: "";
}

.app-bottom-bar__icon {
  display: inline-flex;
}

.app-bottom-bar__icon svg {
  width: 24px;
  height: 24px;
  display: block;
}

.app-bottom-bar__label {
  max-width: 100%;
  overflow: hidden;
  font-size: var(--t-1);
  font-weight: 600;
  letter-spacing: -0.02em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.app-bottom-bar__item--active .app-bottom-bar__label {
  font-weight: 700;
}

@media (max-width: 360px) {
  .app-bottom-bar {
    padding-left: 0;
    padding-right: 0;
  }

  .app-bottom-bar__pill {
    padding-left: 2px;
    padding-right: 2px;
  }

  .app-bottom-bar__label {
    font-size: 0.75rem;
    letter-spacing: -0.01em;
    /* A 12 px o rótulo mede ~60,8 px e a pílula deixa 60 px de conteúdo
       (2 px de padding em cada lado). A largura intrínseca usa o padding da
       pílula, sem mudar a largura do item nem a altura da barra. */
    min-width: max-content;
  }
}
</style>
