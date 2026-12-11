<template>
  <div class="achievement-row">
    <span class="achievement-row__sr">{{ accessibleLabel }}</span>
    <span class="achievement-row__date" aria-hidden="true">
      <span class="achievement-row__day">{{ block.day }}</span>
      <span class="achievement-row__month">{{ block.month }}</span>
    </span>
    <span class="achievement-row__icon" aria-hidden="true">
      <img
        v-if="achievement.rewardItem?.slot === 'FUNDO'"
        :src="avatarAssetUrl(achievement.rewardItem.assetRef)"
        :alt="achievement.rewardItem.name"
      />
      <AvatarItemPreview
        v-else-if="achievement.rewardItem"
        :slot="achievement.rewardItem.slot"
        :asset-ref="achievement.rewardItem.assetRef"
      />
      <img v-else src="/icons/medal.svg" alt="" />
    </span>
    <span class="achievement-row__text" aria-hidden="true">
      <span class="achievement-row__label">{{ achievementText }}</span>
      <AppChip variant="accent">Conquista</AppChip>
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import AvatarItemPreview from "~/components/avatar/AvatarItemPreview.vue";
import type { Achievement } from "~/stores/avatar";
import { avatarAssetUrl } from "~/utils/avatarAssetUrl";
import type { CalendarDay } from "~/utils/homeStatus";
import { formatLongDate } from "~/utils/homeStatus";
import { dateBlock } from "~/utils/donationHistory";

const props = defineProps<{
  achievement: Achievement;
  day: CalendarDay;
}>();

const block = computed(() => dateBlock(props.day));

const achievementText = computed(() => {
  const baseText = `Você desbloqueou ${props.achievement.name}`;
  if (!props.achievement.rewardItem) return baseText;
  return `${baseText} e ganhou ${props.achievement.rewardItem.name}`;
});

const accessibleLabel = computed(
  () => `${formatLongDate(props.day)}, ${achievementText.value}`,
);
</script>

<style scoped>
.achievement-row {
  display: flex;
  box-sizing: border-box;
  align-items: center;
  gap: var(--e-3);
  width: 100%;
  min-height: 3.5rem;
  padding: var(--e-3) var(--e-4);
  color: var(--cor-texto);
}

.achievement-row__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.achievement-row__date {
  display: flex;
  flex: none;
  width: 44px;
  flex-direction: column;
  align-items: center;
  line-height: 1.05;
}

.achievement-row__day {
  color: var(--cor-texto);
  font: 800 var(--t-4) / 1 var(--fonte-marca);
}

.achievement-row__month {
  color: var(--cor-texto-2);
  font-size: var(--t-1);
}

.achievement-row__icon {
  display: flex;
  flex: none;
  width: 40px;
  height: 40px;
  align-items: center;
  justify-content: center;
  border-radius: var(--raio-pilula);
  background: var(--cor-plasma-fundo);
}

.achievement-row__icon :deep(.hemarcio) {
  width: 36px;
  height: 36px;
}

.achievement-row__icon img {
  width: 100%;
  aspect-ratio: 1;
}

.achievement-row__text {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--e-1);
  min-width: 0;
}

.achievement-row__label {
  max-width: 100%;
  overflow-wrap: anywhere;
  color: var(--cor-texto);
  font: 700 var(--t-2) / 1.3 var(--fonte-texto);
}
</style>
