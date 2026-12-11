<template>
  <div class="main">
    <div class="header">
      <h1 class="title">Doações</h1>
      <AppButton to="/donations/new">
        <template #icon>
          <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </template>
        Registrar
      </AppButton>
    </div>
    <AppListRow
      v-if="pendingDonations.length"
      tone="accent"
      to="/donations/pending"
    >
      <template #icon>
        <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      </template>
      {{ pendingNoticeText(pendingDonations.length) }}
    </AppListRow>
    <div class="donations-wrapper" v-if="!historyEmpty">
      <DonationYearGrouping
        v-for="group in yearGroups"
        :key="group.year"
        :group="group"
      />
      <p v-if="closingText" class="closing-text">{{ closingText }}</p>
    </div>
    <div v-else class="no-donations-wrapper">
      <CommonNoDonationsRegistered />
      <CommonDonationCTAs />
    </div>
  </div>
</template>

<style scoped>
.main {
  position: relative;
  display: flex;
  box-sizing: border-box;
  flex-direction: column;
  align-items: center;
  gap: var(--e-5);
  width: 100%;
  min-height: 100%;
  padding: var(--e-4);
  background: var(--cor-fundo);
}

.header {
  display: flex;
  flex-wrap: wrap;
  box-sizing: border-box;
  align-items: center;
  justify-content: space-between;
  gap: var(--e-3);
  width: 100%;
}

.title {
  margin: 0;
  color: var(--cor-texto);
  font: 800 var(--t-4) / 1 var(--fonte-marca);
}

.donations-wrapper {
  display: flex;
  box-sizing: border-box;
  flex-direction: column;
  gap: var(--e-5);
  width: 100%;
}

.closing-text {
  margin: 0;
  color: var(--cor-texto-2);
  font: 400 var(--t-2) / 1.4 var(--fonte-texto);
}

.no-donations-wrapper {
  display: flex;
  box-sizing: border-box;
  flex-direction: column;
  align-items: center;
  gap: var(--e-4);
  width: 100%;
  height: 100%;
  flex-grow: 1;
  padding: var(--e-4);
}
</style>

<script setup lang="ts">
import { useUserStore } from "@/stores/user";
import { useAvatarStore } from "@/stores/avatar";
import { storeToRefs } from "pinia";
import {
  groupDonationsByYear,
  historyClosingText,
  pendingNoticeText,
} from "~/utils/donationHistory";

definePageMeta({
  bottomBar: true,
  pageTransition: {
    name: "slide-left-fast-and-furious",
    mode: "out-in",
  },
});

const userStore = useUserStore();
const avatarStore = useAvatarStore();
const { pendingDonations, confirmedDonations } = storeToRefs(userStore);
const { achievements } = storeToRefs(avatarStore);

onMounted(() => {
  void avatarStore.fetchAchievements();
});

const historyEmpty = computed(
  () =>
    confirmedDonations.value.length === 0 && pendingDonations.value.length === 0
);

const yearGroups = computed(() =>
  groupDonationsByYear({
    donations: [
      ...confirmedDonations.value,
      ...pendingDonations.value,
    ],
    achievements: achievements.value,
  })
);

const closingText = computed(() =>
  historyClosingText(confirmedDonations.value.length)
);
</script>
