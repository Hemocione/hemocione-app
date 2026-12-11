<template>
  <div class="home-summary" role="group" aria-label="Seu resumo">
    <div v-for="item in items" :key="item.key" class="home-summary__item">
      <span
        class="home-summary__value"
        :class="{ 'home-summary__value--text': item.text }"
      >
        {{ item.value }}
      </span>
      <span class="home-summary__label">{{ item.label }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { storeToRefs } from "pinia";
import { useUserStore } from "~/stores/user";
import { summaryValues } from "~/utils/homeStatus";

const userStore = useUserStore();
const { userWithMetrics } = storeToRefs(userStore);

const values = computed(() => summaryValues(userWithMetrics.value));

const items = computed(() => [
  {
    key: "donations",
    value: values.value.donations,
    label: userWithMetrics.value?.totalDonations === 1 ? "doação" : "doações",
    text: false,
  },
  {
    key: "blood-type",
    value: values.value.bloodType,
    label: "tipo sanguíneo",
    text: values.value.bloodType === "Não informado",
  },
  {
    key: "lives",
    value: values.value.lives,
    label: "vidas ajudadas",
    text: false,
  },
]);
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

.home-summary__value--text {
  font: 700 var(--t-2) / 1.2 var(--fonte-texto);
}

.home-summary__label {
  color: var(--cor-texto-2);
  font: 400 var(--t-1) / 1.3 var(--fonte-texto);
  overflow-wrap: anywhere;
}
</style>
