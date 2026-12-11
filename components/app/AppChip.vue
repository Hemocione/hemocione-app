<template>
  <component
    :is="rootTag"
    v-bind="rootAttrs"
    :class="[
      'app-chip',
      `app-chip--${variant}`,
      { 'app-chip--link': Boolean(to) },
    ]"
  >
    <span class="app-chip__pilula">
      <span v-if="$slots.icon" class="app-chip__icone" aria-hidden="true">
        <slot name="icon" />
      </span>
      <slot />
    </span>
  </component>
</template>

<script setup lang="ts">
import { computed, resolveComponent } from "vue";

const props = withDefaults(
  defineProps<{
    to?: string;
    variant?: "ready" | "accent" | "danger";
  }>(),
  { variant: "accent" },
);

const NuxtLink = resolveComponent("NuxtLink");
const rootTag = computed(() => (props.to ? NuxtLink : "span"));
const rootAttrs = computed(() => (props.to ? { to: props.to } : {}));
</script>

<style scoped>
.app-chip {
  display: inline-flex;
  box-sizing: border-box;
  align-items: center;
  max-width: 100%;
  min-width: 0;
  text-decoration: none;
}

.app-chip--link {
  min-height: var(--toque);
  cursor: pointer;
  transition: filter 80ms ease-out;
}

.app-chip--link:active {
  filter: brightness(0.96);
}

@media (hover: hover) {
  .app-chip--link:hover {
    filter: brightness(0.98);
  }
}

@media (prefers-reduced-motion: reduce) {
  .app-chip--link {
    transition: none;
  }
}

.app-chip__pilula {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  min-width: 0;
  padding: 4px 10px;
  border-radius: var(--raio-pilula);
  font-size: var(--t-1);
  font-weight: 700;
  line-height: 1.2;
  text-align: start;
  white-space: normal;
}

.app-chip--ready .app-chip__pilula {
  background: var(--cor-apto-fundo);
  color: var(--cor-apto);
}

.app-chip--accent .app-chip__pilula {
  background: var(--cor-plasma-fundo);
  color: var(--cor-plasma);
}

.app-chip--danger .app-chip__pilula {
  background: var(--cor-hemacia);
  color: var(--cor-texto);
}

.app-chip__icone {
  display: inline-flex;
  flex: none;
}

.app-chip :deep(svg) {
  width: 16px;
  height: 16px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
