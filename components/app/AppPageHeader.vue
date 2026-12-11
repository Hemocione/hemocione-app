<template>
  <header class="app-page-header">
    <NuxtLink :to="backTo" class="app-page-header__back" aria-label="Voltar">
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M15 6l-6 6 6 6" />
      </svg>
    </NuxtLink>
    <h1 class="app-page-header__title">{{ title }}</h1>
  </header>
</template>

<script setup lang="ts">
defineProps<{
  title: string;
  backTo: string;
}>();
</script>

<style scoped>
.app-page-header {
  display: flex;
  box-sizing: border-box;
  align-items: center;
  gap: var(--e-3);
  width: 100%;
  padding: var(--e-2) var(--e-4);
  background: var(--cor-fundo);
  color: var(--cor-texto);
}

.app-page-header__back {
  display: inline-grid;
  flex: none;
  width: var(--toque);
  height: var(--toque);
  margin-left: calc(var(--e-3) * -1);
  place-items: center;
  border-radius: var(--raio-pilula);
  color: inherit;
}

.app-page-header__back svg {
  width: 24px;
  height: 24px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.app-page-header__title {
  min-width: 0;
  margin: 0;
  color: var(--cor-texto);
  font: 700 var(--t-4) / 1.2 var(--fonte-marca);
}
</style>
