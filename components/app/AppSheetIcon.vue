<template>
  <svg
    class="app-sheet-icon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <template v-if="name === 'calendar'">
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M8 3v4M16 3v4M3 10h18" />
    </template>
    <template v-else-if="name === 'trophy'">
      <path d="M8 3h8v6a4 4 0 0 1-8 0V3Z" />
      <path d="M8 5H4v2a3 3 0 0 0 3 3h1M16 5h4v2a3 3 0 0 1-3 3h-1" />
      <path d="M12 13v4M9 21h6M10 21c0-2 1-4 2-4s2 2 2 4" />
    </template>
    <template v-else-if="name === 'game'">
      <path d="M7 7h10a4 4 0 0 1 4 4v3a3 3 0 0 1-5.4 1.8L14.5 14h-5l-1.1 1.8A3 3 0 0 1 3 14v-3a4 4 0 0 1 4-4Z" />
      <path d="M7.5 10.5v3M6 12h3M15.5 11h.01M17.5 13h.01" />
    </template>
    <template v-else-if="name === 'location'">
      <path d="M12 21c4.2-4.4 7-7.9 7-11a7 7 0 1 0-14 0c0 3.1 2.8 6.6 7 11Z" />
      <circle cx="12" cy="10" r="2.5" />
    </template>
    <template v-else-if="name === 'question'">
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9a2.6 2.6 0 0 1 5.1.6c0 1.7-2.6 2-2.6 3.9" />
      <path d="M12 17h.01" />
    </template>
    <template v-else-if="name === 'hemarcio'">
      <path d="M12 3c2.8 3.4 6 6.6 6 10.5a6 6 0 0 1-12 0C6 9.6 9.2 6.4 12 3Z" />
      <circle cx="10" cy="13" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="14" cy="13" r="0.9" fill="currentColor" stroke="none" />
    </template>
    <template v-else-if="name === 'help'">
      <path d="M7 12V6.5a1.5 1.5 0 0 1 3 0V11" />
      <path d="M10 10.5V5.5a1.5 1.5 0 0 1 3 0V11" />
      <path d="M13 10.5V6a1.5 1.5 0 0 1 3 0v6" />
      <path d="M16 11V9a1.5 1.5 0 0 1 3 0v5a6 6 0 0 1-6 6h-1.5a5 5 0 0 1-3.6-1.5L5 15.5a1.6 1.6 0 0 1 2.3-2.3L8.5 14" />
    </template>
    <template v-else-if="name === 'institution'">
      <path d="M3 9 12 3l9 6" />
      <path d="M4 10h16M6 10v8M10 10v8M14 10v8M18 10v8M3 21h18" />
    </template>
    <template v-else-if="name === 'alert-pending'">
      <path d="M12 3 2.5 20h19L12 3Z" />
      <path d="M12 9v5M12 17h.01" />
    </template>
    <template v-else-if="name === 'donation-canceled'">
      <circle cx="12" cy="12" r="9" />
      <path d="m9 9 6 6M15 9l-6 6" />
    </template>
    <template v-else-if="name === 'external-link'">
      <path d="M14 4h6v6" />
      <path d="M20 4 11 13" />
      <path d="M19 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4" />
    </template>
    <template v-else-if="name === 'logout'">
      <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
      <path d="M10 8l-4 4 4 4M6 12h9" />
    </template>
  </svg>
</template>

<script setup lang="ts">
defineProps<{ name: string }>();
</script>

<style scoped>
.app-sheet-icon {
  width: 24px;
  height: 24px;
  flex: none;
  display: block;
}
</style>
