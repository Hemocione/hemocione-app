<template>
  <div class="home-summary" role="group" aria-label="Seu resumo">
    <div v-for="item in items" :key="item.key" class="home-summary__item">
      <span class="home-summary__value">{{ item.value }}</span>
      <span class="home-summary__label">{{ item.label }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { storeToRefs } from "pinia";
import { useUserStore } from "~/stores/user";

const userStore = useUserStore();
const { userWithMetrics } = storeToRefs(userStore);

const items = computed(() => {
  const metrics = userWithMetrics.value;
  const totalDonations = metrics?.totalDonations;
  return [
    {
      key: "donations",
      value: String(totalDonations || "-"),
      label: totalDonations === 1 ? "doação" : "doações",
    },
    {
      key: "blood-type",
      value: String(metrics?.bloodType ?? "N/A"),
      label: "tipo sanguíneo",
    },
    {
      key: "lives",
      value: String(metrics?.livesSaved || "-"),
      label: "vidas ajudadas",
    },
  ];
});
</script>

<style scoped>
.home-summary {
  display: grid;
  box-sizing: border-box;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  width: 100%;
  padding: var(--e-4) 0;
  border-top: 1px solid var(--cor-divisor);
  border-bottom: 1px solid var(--cor-divisor);
}

.home-summary__item {
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: center;
  gap: var(--e-1);
  padding: 0 var(--e-2);
  text-align: center;
}

.home-summary__item + .home-summary__item {
  border-left: 1px solid var(--cor-divisor);
}

.home-summary__value {
  color: var(--cor-texto);
  font: 800 var(--t-4) / 1 var(--fonte-marca);
  overflow-wrap: anywhere;
}

.home-summary__label {
  color: var(--cor-texto-2);
  font: 400 var(--t-1) / 1.3 var(--fonte-texto);
  overflow-wrap: anywhere;
}
</style>
