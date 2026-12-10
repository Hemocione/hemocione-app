<template>
  <section class="home-todo" aria-labelledby="home-todo-title">
    <h2 id="home-todo-title" class="home-todo__title">Para fazer agora</h2>
    <div class="home-todo__list">
      <AppListRow to="/events">
        <template #icon>
          <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
            <rect x="4" y="5" width="16" height="15" rx="2" />
            <path d="M4 10h16M9 3v4M15 3v4" />
          </svg>
        </template>
        Eventos de doação
        <template #subtitle>Abre a agenda de eventos</template>
      </AppListRow>
      <AppListRow to="/can-donate">
        <template #icon>
          <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7v.5M12 17h.01" />
          </svg>
        </template>
        Posso doar?
        <template #subtitle>Abre o questionário de aptidão</template>
      </AppListRow>
      <AppListRow v-if="userStore.token" @click="openHemarcio">
        <template #icon>
          <img src="/hemarcio-face.svg" alt="" class="home-todo__hemarcio" />
        </template>
        {{ hemarcioCta.label }}
      </AppListRow>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useUserStore } from "~/stores/user";
import { homeHemarcioCta } from "~/utils/hemarcioBridge";

const userStore = useUserStore();

const hemarcioCta = computed(() =>
  homeHemarcioCta(userStore.userDonationStatus?.status),
);

const openHemarcio = () => {
  navigateTo(hemarcioCta.value.path);
};
</script>

<style scoped>
.home-todo {
  display: flex;
  box-sizing: border-box;
  flex-direction: column;
  gap: var(--e-3);
  width: 100%;
}

.home-todo__title {
  margin: 0;
  color: var(--cor-texto-2);
  font: 700 var(--t-2) / 1.3 var(--fonte-texto);
}

.home-todo__list {
  overflow: hidden;
  border: 1px solid var(--cor-borda);
  border-radius: var(--raio-bloco);
  background: var(--cor-superficie);
}

.home-todo__hemarcio {
  width: 28px;
  height: 28px;
  object-fit: contain;
}
</style>
