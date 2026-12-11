<template>
  <section
    class="home-status"
    :class="[`home-status--${view.tone}`, `home-status--${view.state}`]"
    aria-labelledby="home-status-title"
  >
    <div class="home-status__body">
      <div class="home-status__text">
        <h2 id="home-status-title" class="home-status__title">
          {{ view.title }}
        </h2>
        <p class="home-status__subtitle">{{ view.subtitle }}</p>
      </div>
      <HomeDrop :variant="view.drop" />
    </div>
    <div class="home-status__actions">
      <AppButton
        v-for="action in view.actions"
        :key="action.label"
        :to="action.to"
        :variant="action.variant"
        @click="handleAction(action)"
      >
        {{ action.label }}
      </AppButton>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useUserStore } from "~/stores/user";
import {
  confirmedLastDonation,
  homeStatusView,
  newestDonation,
  type HomeAction,
} from "~/utils/homeStatus";
import { scrollToLastDonation } from "~/utils/lastDonationFocus";

const userStore = useUserStore();

const view = computed(() =>
  homeStatusView({
    status: userStore.userDonationStatus?.status,
    label: userStore.userDonationStatus?.label ?? "",
    confirmedDonationDate:
      confirmedLastDonation(userStore.confirmedDonations)?.donationDate ?? null,
    pendingDonationDate:
      newestDonation(userStore.pendingDonations)?.donationDate ?? null,
  }),
);

function handleAction(action: HomeAction) {
  if (action.scrollTo === "ultima-doacao") scrollToLastDonation();
}
</script>

<style scoped>
.home-status {
  display: flex;
  box-sizing: border-box;
  flex-direction: column;
  gap: var(--e-4);
  width: 100%;
  min-width: 0;
  padding: var(--e-5);
  border-radius: var(--raio-bloco);
}

.home-status--ready {
  background: var(--cor-apto-fundo);
}

.home-status--neutral {
  border: 1px solid var(--cor-borda);
  background: var(--cor-superficie);
}

.home-status__body {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--e-4);
}

.home-status__body :deep(.home-drop) {
  flex: 0 0 auto;
  width: min(22vw, 5rem);
}

.home-status__text {
  display: flex;
  flex: 1 1 11rem;
  min-width: 0;
  flex-direction: column;
  gap: var(--e-1);
}

.home-status__title {
  margin: 0;
  color: var(--cor-texto);
  font: 800 var(--t-4) / 1.1 var(--fonte-marca);
  overflow-wrap: normal;
}

.home-status__subtitle {
  margin: 0;
  color: var(--cor-texto-2);
  font: 400 var(--t-2) / 1.4 var(--fonte-texto);
  overflow-wrap: break-word;
}

.home-status__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--e-2);
}

@media (max-width: 359.98px) {
  .home-status {
    padding: var(--e-4);
  }
}

/* Abaixo de 360 px, a gota decorativa sai de cena no estado pendente para o
   texto e a ação caberem na primeira tela. */
@media (max-width: 359.98px) {
  .home-status--pending-review .home-drop {
    display: none;
  }
}
</style>
