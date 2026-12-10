<template>
  <div v-if="hasNotices" class="home-notices">
    <AppListRow
      v-if="unseenItems.length > 0"
      tone="accent"
      @click="avatarStore.openEditor(unseenItems[0]?.slot)"
    >
      <template #icon>
        <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
          <path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z" />
        </svg>
      </template>
      {{ unseenText }}
    </AppListRow>
    <AppListRow v-if="showProfileNudge" to="/account" tone="accent">
      <template #icon>
        <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
          <path d="M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3M10 16h4v3h-4zM8 20h8" />
        </svg>
      </template>
      Complete seu cadastro{{ rewardSuffix }}
    </AppListRow>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { storeToRefs } from "pinia";
import { useAvatarStore } from "~/stores/avatar";
import { unseenItemsText } from "~/utils/homeStatus";

const avatarStore = useAvatarStore();
const { unseenItems, achievements } = storeToRefs(avatarStore);

const profileAchievement = computed(() =>
  achievements.value.find((a) => a.key === "cadastro_completo"),
);

const showProfileNudge = computed(
  () =>
    profileAchievement.value?.unlocked === false &&
    unseenItems.value.length === 0,
);

const hasNotices = computed(
  () => unseenItems.value.length > 0 || showProfileNudge.value,
);

const unseenText = computed(() => unseenItemsText(unseenItems.value.length));

const rewardSuffix = computed(() => {
  const reward = profileAchievement.value?.rewardItem;
  return reward
    ? ` e ganhe a recompensa: ${reward.name}`
    : " para desbloquear recompensas";
});
</script>

<style scoped>
.home-notices {
  display: flex;
  box-sizing: border-box;
  flex-direction: column;
  gap: var(--e-2);
  width: 100%;
}
</style>
