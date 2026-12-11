<template>
  <component
    :is="rootTag"
    v-bind="rootAttrs"
    :class="['app-list-row', `app-list-row--${tone}`]"
  >
    <span v-if="$slots.icon" class="app-list-row__icone" aria-hidden="true">
      <slot name="icon" />
    </span>
    <span class="app-list-row__texto">
      <span class="app-list-row__titulo"><slot /></span>
      <span v-if="$slots.subtitle" class="app-list-row__apoio">
        <slot name="subtitle" />
      </span>
    </span>
    <span class="app-list-row__fim" aria-hidden="true">
      <slot name="trailing">
        <svg viewBox="0 0 24 24" focusable="false"><path d="M9 6l6 6-6 6" /></svg>
      </slot>
    </span>
  </component>
</template>

<script setup lang="ts">
import { computed, resolveComponent } from "vue";

const props = withDefaults(
  defineProps<{
    to?: string;
    tone?: "default" | "accent";
  }>(),
  { tone: "default" },
);

const NuxtLink = resolveComponent("NuxtLink");
const rootTag = computed(() => (props.to ? NuxtLink : "button"));
const rootAttrs = computed(() =>
  props.to ? { to: props.to } : { type: "button" },
);
</script>

<style scoped>
.app-list-row {
  display: flex;
  box-sizing: border-box;
  align-items: center;
  gap: var(--e-3);
  width: 100%;
  min-height: 3.75rem;
  padding: var(--e-3) var(--e-4);
  border: 0;
  background: transparent;
  color: var(--cor-texto);
  font: inherit;
  text-align: left;
  text-decoration: none;
  cursor: pointer;
  transition: background-color 80ms ease-out;
}

.app-list-row:active {
  background: var(--cor-superficie-2);
}

@media (hover: hover) {
  .app-list-row:hover {
    background: var(--cor-superficie-2);
  }
}

@media (prefers-reduced-motion: reduce) {
  .app-list-row {
    transition: none;
  }
}

.app-list-row--default + .app-list-row--default {
  border-top: 1px solid var(--cor-divisor);
}

.app-list-row--accent {
  border-radius: var(--raio-bloco);
  background: var(--cor-plasma-fundo);
  color: var(--cor-plasma);
  font-weight: 700;
}

/* No toque, a linha de destaque inverte as cores: o fundo escurece em vez de
   clarear, e o texto mantém 7,17:1 no tema claro. */
.app-list-row--accent:active {
  background: var(--cor-plasma);
  color: var(--cor-plasma-fundo);
}

.app-list-row--accent:active .app-list-row__apoio {
  color: inherit;
}

.app-list-row__icone {
  display: grid;
  flex: none;
  width: 40px;
  height: 40px;
  place-items: center;
  border-radius: var(--raio-campo);
  background: var(--cor-superficie-2);
  color: var(--cor-texto);
}

.app-list-row--accent .app-list-row__icone {
  background: transparent;
  color: inherit;
}

.app-list-row__texto {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;
}

.app-list-row__titulo {
  overflow-wrap: anywhere;
  font-weight: 700;
}

.app-list-row__apoio {
  color: var(--cor-texto-2);
  font-size: var(--t-2);
}

.app-list-row__fim {
  display: grid;
  flex: none;
  margin-left: auto;
  place-items: center;
  color: var(--cor-texto-2);
}

.app-list-row--accent .app-list-row__fim {
  color: inherit;
}

.app-list-row :deep(svg) {
  width: 24px;
  height: 24px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.app-list-row:focus-visible {
  outline-offset: -3px;
}
</style>
