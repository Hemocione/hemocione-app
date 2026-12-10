<template>
  <NuxtLink
    :to="`/donations/mine/${donation.id}`"
    class="donation-row"
    :aria-label="accessibleName"
  >
    <span class="donation-row__date" aria-hidden="true">
      <span class="donation-row__day">{{ block.day }}</span>
      <span class="donation-row__month">{{ block.month }}</span>
    </span>
    <span class="donation-row__text">
      <span class="donation-row__label">{{ donation.label }}</span>
      <AppChip v-if="chip" :variant="chip.variant">{{ chip.label }}</AppChip>
    </span>
    <img
      v-if="donation.donationProvider?.logo"
      :src="donation.donationProvider.logo"
      alt=""
      class="donation-row__provider"
    />
    <span class="donation-row__end" aria-hidden="true">
      <svg viewBox="0 0 24 24" focusable="false">
        <path d="M9 6l6 6-6 6" />
      </svg>
    </span>
  </NuxtLink>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { Donation } from "~/stores/user";
import type { CalendarDay } from "~/utils/homeStatus";
import {
  dateBlock,
  donationChip,
  type DonationChipView,
} from "~/utils/donationHistory";
import { formatLongDate } from "~/utils/homeStatus";

const props = defineProps<{
  donation: Donation;
  day: CalendarDay;
}>();

const block = computed(() => dateBlock(props.day));
const chip = computed<DonationChipView | null>(() =>
  donationChip(props.donation.reviewStatus),
);

const accessibleName = computed(() => {
  const parts = [formatLongDate(props.day), props.donation.label];
  if (chip.value) parts.push(chip.value.label);
  return parts.join(", ");
});
</script>

<style scoped>
.donation-row {
  display: flex;
  box-sizing: border-box;
  align-items: center;
  gap: var(--e-3);
  width: 100%;
  min-height: 3.5rem;
  padding: var(--e-3) var(--e-4);
  color: var(--cor-texto);
  text-decoration: none;
}

.donation-row:focus-visible {
  outline-offset: -3px;
}

.donation-row__date {
  display: flex;
  flex: none;
  width: 44px;
  flex-direction: column;
  align-items: center;
  line-height: 1.05;
}

.donation-row__day {
  color: var(--cor-texto);
  font: 800 var(--t-4) / 1 var(--fonte-marca);
}

.donation-row__month {
  color: var(--cor-texto-2);
  font-size: var(--t-1);
}

.donation-row__text {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--e-1);
  min-width: 0;
}

.donation-row__label {
  max-width: 100%;
  overflow: hidden;
  color: var(--cor-texto);
  font: 700 var(--t-2) / 1.3 var(--fonte-texto);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.donation-row__provider {
  flex: none;
  width: 28px;
  height: 28px;
  border-radius: var(--raio-pilula);
  background: var(--cor-superficie-2);
  object-fit: contain;
}

.donation-row__end {
  display: grid;
  flex: none;
  margin-left: auto;
  place-items: center;
  color: var(--cor-texto-2);
}

.donation-row__end svg {
  width: 24px;
  height: 24px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
