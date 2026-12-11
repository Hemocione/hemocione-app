<template>
  <component
    :is="rootTag"
    v-bind="rootAttrs"
    :class="['app-button', `app-button--${variant}`]"
  >
    <span v-if="$slots.icon" class="app-button__icone" aria-hidden="true">
      <slot name="icon" />
    </span>
    <span class="app-button__texto"><slot /></span>
  </component>
</template>

<script setup lang="ts">
import { computed, resolveComponent } from "vue";

const props = withDefaults(
  defineProps<{
    to?: string;
    variant?: "primary" | "secondary";
  }>(),
  { variant: "primary" },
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
  transition:
    background-color 80ms ease-out,
    border-color 80ms ease-out,
    transform 80ms ease-out;
}

.app-button--primary {
  border-color: var(--cor-sangue);
  background: var(--cor-sangue);
  color: var(--cor-sobre-sangue);
}

.app-button--secondary {
  border-color: var(--cor-borda);
  background: transparent;
  color: var(--cor-texto);
}

.app-button:disabled {
  border-color: var(--cor-superficie-2);
  background: var(--cor-superficie-2);
  color: var(--cor-texto-2);
  cursor: not-allowed;
}

.app-button:not(:disabled):active {
  transform: scale(0.98);
}

.app-button--primary:not(:disabled):active {
  border-color: var(--cor-sangue-forte);
  background: var(--cor-sangue-forte);
}

.app-button--secondary:not(:disabled):active {
  background: var(--cor-superficie-2);
}

@media (hover: hover) {
  .app-button--primary:not(:disabled):hover {
    border-color: var(--cor-sangue-forte);
    background: var(--cor-sangue-forte);
  }

  .app-button--secondary:not(:disabled):hover {
    background: var(--cor-superficie-2);
  }
}

@media (prefers-reduced-motion: reduce) {
  .app-button {
    transition: none;
  }

  .app-button:not(:disabled):active {
    transform: none;
  }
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
