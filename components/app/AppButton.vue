<template>
  <component
    :is="rootTag"
    v-bind="rootAttrs"
    :class="['app-button', `app-button--${variante}`]"
  >
    <span v-if="$slots.icone" class="app-button__icone" aria-hidden="true">
      <slot name="icone" />
    </span>
    <span class="app-button__texto"><slot /></span>
  </component>
</template>

<script setup lang="ts">
import { computed, resolveComponent } from "vue";

const props = withDefaults(
  defineProps<{
    to?: string;
    variante?: "primario" | "secundario";
  }>(),
  { variante: "primario" },
);

const NuxtLink = resolveComponent("NuxtLink");
const rootTag = computed(() => (props.to ? NuxtLink : "button"));
const rootAttrs = computed(() =>
  props.to ? { to: props.to } : { type: "button" },
);
</script>

<style scoped>
.app-button {
  display: inline-flex;
  box-sizing: border-box;
  align-items: center;
  justify-content: center;
  gap: var(--e-2);
  min-height: var(--toque);
  padding: 0 var(--e-5);
  border: 2px solid transparent;
  border-radius: var(--raio-pilula);
  font: 700 var(--t-3) / 1.2 var(--fonte-texto);
  text-align: center;
  text-decoration: none;
  cursor: pointer;
}

.app-button--primario {
  border-color: var(--cor-sangue);
  background: var(--cor-sangue);
  color: var(--cor-sobre-sangue);
}

.app-button--secundario {
  border-color: var(--cor-borda);
  background: transparent;
  color: var(--cor-texto);
}

.app-button__icone {
  display: inline-flex;
  flex: none;
}

.app-button :deep(svg) {
  width: 24px;
  height: 24px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
