<template>
  <section class="year-group" :aria-labelledby="titleId">
    <h2 :id="titleId" class="year-group__title">
      {{ group.year }}
      <span class="year-group__count">{{ countLabel }}</span>
    </h2>
    <div class="year-group__list">
      <div
        v-for="item in group.items"
        :key="itemKey(item)"
        class="year-group__item"
      >
        <DonationRow
          v-if="item.type === 'donation'"
          :donation="item.donation"
          :day="item.day"
        />
        <DonationAchievementRow
          v-else
          :achievement="item.achievement"
          :day="item.day"
        />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { DonationYearGroup, HistoryItem } from "~/utils/donationHistory";

const props = defineProps<{
  group: DonationYearGroup;
}>();

const titleId = computed(() => `year-${props.group.year}`);

const countLabel = computed(() =>
  props.group.confirmedCount === 1
    ? "1 doação"
    : `${props.group.confirmedCount} doações`,
);

const itemKey = (item: HistoryItem) =>
  item.type === "donation"
    ? `donation-${item.donation.id}`
    : `achievement-${item.achievement.id}`;
</script>

<style scoped>
.year-group {
  display: flex;
  box-sizing: border-box;
  flex-direction: column;
  gap: var(--e-2);
  width: 100%;
}

.year-group__title {
  display: flex;
  align-items: baseline;
  gap: var(--e-2);
  margin: 0;
  color: var(--cor-texto);
  font: 800 var(--t-4) / 1 var(--fonte-marca);
}

.year-group__count {
  color: var(--cor-texto-2);
  font: 600 var(--t-2) / 1.3 var(--fonte-texto);
}

.year-group__list {
  overflow: hidden;
  border-radius: var(--raio-bloco);
  background: var(--cor-superficie);
}

.year-group__item + .year-group__item {
  border-top: 1px solid var(--cor-divisor);
}
</style>
