<template>
  <div id="ultima-doacao" class="last-donation-menu">
    <div class="header">
      <h2 class="title" tabindex="-1">Última doação</h2>
      <NuxtLink to="/donations" class="see-all">Ver todas</NuxtLink>
    </div>
    <DonationCard :donation="donation" v-if="donation" />
    <CommonNoDonationsRegistered v-else />
  </div>
</template>

<style scoped>
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}

.title {
  margin: 0;
  color: var(--cor-texto);
  font: 700 var(--t-3) / 1.3 var(--fonte-texto);
}

.see-all {
  display: inline-flex;
  box-sizing: border-box;
  align-items: center;
  min-height: var(--toque);
  padding: 0 var(--e-2);
  color: var(--cor-sangue-forte);
  font: 700 var(--t-2) / 1.2 var(--fonte-texto);
  text-decoration: none;
}

@media (hover: hover) {
  .see-all:hover {
    text-decoration: underline;
  }
}

.last-donation-menu {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  gap: 1em;
  margin-top: calc(var(--e-6) - var(--e-5));
}
</style>

<script setup lang="ts">
import { useUserStore } from "~/stores/user";
const userStore = useUserStore();
const donation = userStore.lastDonation;
</script>
