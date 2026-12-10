<template>
  <svg
    class="home-drop"
    :class="`home-drop--${variant}`"
    viewBox="0 0 92 118"
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <clipPath id="home-drop-shape">
        <path :d="SHAPE" />
      </clipPath>
    </defs>
    <path class="home-drop__body" :d="SHAPE" />
    <g v-if="variant === 'full'" clip-path="url(#home-drop-shape)">
      <rect class="home-drop__liquid" x="0" y="22" width="92" height="96" />
      <path class="home-drop__wave" d="M0 24q11-7 23 0t23 0 23 0 23 0v-6H0z" />
    </g>
    <path class="home-drop__outline" :d="SHAPE" />
  </svg>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    variant?: "empty" | "full" | "paused";
  }>(),
  { variant: "empty" },
);

const SHAPE = "M46 4s40 44 40 70a40 40 0 0 1-80 0C6 48 46 4 46 4z";
</script>

<style scoped>
.home-drop {
  display: block;
  flex: none;
  box-sizing: border-box;
  width: clamp(3.5rem, 22vw, 5rem);
  height: auto;
  aspect-ratio: 92 / 118;
  overflow: visible;
}

.home-drop__body {
  fill: var(--cor-superficie);
}

.home-drop__liquid {
  fill: var(--cor-sangue);
}

.home-drop__wave {
  fill: var(--cor-superficie);
}

.home-drop__outline {
  fill: none;
  stroke: var(--cor-borda);
  stroke-width: 3;
}

.home-drop--full .home-drop__outline {
  stroke: var(--cor-apto);
}

.home-drop--paused .home-drop__body {
  fill: var(--cor-hemacia);
}
</style>
