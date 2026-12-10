<template>
  <div class="main">
    <UserProfileCompletionBanner />
    <HomeGreeting />
    <HomeStatusCard />
    <HomeSummary />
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
</style>
