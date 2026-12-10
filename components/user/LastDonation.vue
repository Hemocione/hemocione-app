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
  font-size: 1.2rem;
  font-weight: 400;
}

.see-all {
  display: inline-flex;
  box-sizing: border-box;
  align-items: center;
  min-height: var(--toque);
  padding: 0 var(--e-2);
  color: var(--black-100);
  font-size: 1rem;
  font-weight: 500;
  text-decoration: none;
}

.see-all:hover {
  color: var(--black-80);
}

.last-donation-menu {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  gap: 1em;
}
</style>

<script setup lang="ts">
import { useUserStore } from "~/stores/user";
const userStore = useUserStore();
const donation = userStore.lastDonation;
</script>
