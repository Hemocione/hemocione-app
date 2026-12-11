<template>
  <section class="account-summary" aria-label="Resumo do perfil">
    <AvatarWidget />
    <p class="account-summary__name">{{ name }}</p>
    <p class="account-summary__line">{{ line }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { Donation } from "~/stores/user";
import { accountSummaryLine } from "~/utils/accountSummary";

const props = defineProps<{
  givenName?: string | null;
  surName?: string | null;
  bloodType?: string | null;
  donations?: Donation[] | null;
  totalDonations?: number | null;
}>();

const name = computed(() =>
  [props.givenName, props.surName].filter(Boolean).join(" "),
);

const line = computed(() =>
  accountSummaryLine({
    bloodType: props.bloodType,
    totalDonations: props.totalDonations,
    donations: props.donations,
  }),
);
</script>

<style scoped>
.account-summary {
  display: flex;
  box-sizing: border-box;
  flex-direction: column;
  align-items: center;
  gap: var(--e-2);
  width: 100%;
  padding-top: var(--e-2);
  text-align: center;
}

.account-summary :deep(.avatar-widget) {
  flex: 0 0 96px;
  width: 96px;
  height: 96px;
}

.account-summary__name {
  margin: 0;
  color: var(--cor-texto);
  font: 800 var(--t-4) / 1.1 var(--fonte-marca);
  overflow-wrap: anywhere;
}

.account-summary__line {
  margin: 0;
  color: var(--cor-texto-2);
  font: 400 var(--t-2) / 1.3 var(--fonte-texto);
}
</style>
