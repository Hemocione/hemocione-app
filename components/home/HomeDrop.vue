<template>
  <svg
    class="home-drop"
    :class="`home-drop--${tone}`"
    viewBox="0 0 92 118"
    role="img"
    :aria-label="label"
    focusable="false"
  >
    <defs>
      <clipPath id="home-drop-shape">
        <path :d="SHAPE" />
      </clipPath>
    </defs>
    <path class="home-drop__body" :d="SHAPE" />
    <g v-if="full" clip-path="url(#home-drop-shape)">
      <rect class="home-drop__liquid" x="0" y="22" width="92" height="96" />
      <path class="home-drop__wave" d="M0 24q11-7 23 0t23 0 23 0 23 0v-6H0z" />
    </g>
    <path class="home-drop__outline" :d="SHAPE" />
  </svg>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    full?: boolean;
    tone?: "ready" | "neutral";
    label: string;
  }>(),
  { full: false, tone: "neutral" },
);

const SHAPE = "M46 4s40 44 40 70a40 40 0 0 1-80 0C6 48 46 4 46 4z";
</script>

<style scoped>
.home-drop {
  display: block;
  flex: none;
  box-sizing: border-box;
  width: 5rem;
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

.home-drop--ready .home-drop__outline {
  stroke: var(--cor-apto);
}
</style>
