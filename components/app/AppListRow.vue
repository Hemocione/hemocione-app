<template>
  <component
    :is="rootTag"
    v-bind="rootAttrs"
    :class="['app-list-row', `app-list-row--${tom}`]"
  >
    <span v-if="$slots.icone" class="app-list-row__icone" aria-hidden="true">
      <slot name="icone" />
    </span>
    <span class="app-list-row__texto">
      <span class="app-list-row__titulo"><slot /></span>
      <span v-if="$slots.apoio" class="app-list-row__apoio">
        <slot name="apoio" />
      </span>
    </span>
    <span class="app-list-row__fim" aria-hidden="true">
      <slot name="fim">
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
    tom?: "padrao" | "plasma";
  }>(),
  { tom: "padrao" },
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
}

.app-list-row--padrao + .app-list-row--padrao {
  border-top: 1px solid var(--cor-divisor);
}

.app-list-row--plasma {
  border-radius: var(--raio-bloco);
  background: var(--cor-plasma-fundo);
  color: var(--cor-plasma);
  font-weight: 700;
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

.app-list-row--plasma .app-list-row__icone {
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

.app-list-row--plasma .app-list-row__fim {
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
