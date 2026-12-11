<template>
  <div class="main">
    <UserProfileCompletionBanner />
    <HomeGreeting />
    <div class="home-overview">
      <HomeStatusCard />
      <HomeSummary />
    </div>
    <HomeNotices />
    <UserLastDonation />
    <HomeTodoList />
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  bottomBar: true,
});
</script>

<style scoped>
.main {
  position: relative;
  display: flex;
  box-sizing: border-box;
  flex-direction: column;
  gap: var(--e-5);
  width: 100%;
  min-height: 100%;
  padding: var(--e-4);
  background: var(--cor-fundo);
}

.home-overview {
  display: flex;
  box-sizing: border-box;
  flex-direction: column;
  gap: var(--e-3);
  width: 100%;
  min-width: 0;
}

@media (max-width: 359.98px) {
  .main {
    gap: var(--e-4);
  }
}
</style>
