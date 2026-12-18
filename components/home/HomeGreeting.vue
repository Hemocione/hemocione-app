<template>
  <section class="home-greeting">
    <AvatarWidget />
    <div class="home-greeting__text">
      <h1 class="home-greeting__title">
        <span class="home-greeting__hello">Olá,</span> <span class="home-greeting__name">{{ name }}</span>
      </h1>
      <div v-if="detail || totalCount > 0" class="home-greeting__about">
        <p v-if="detail" class="home-greeting__detail">{{ detail }}</p>
        <AppChip
          v-if="totalCount > 0"
          to="/achievements"
          variant="accent"
          :aria-label="`${unlockedCount} de ${totalCount} conquistas`"
        >
          <template #icon>
            <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
              <circle cx="12" cy="15" r="6" />
              <path d="M8.5 9.5 6 3h4l2 4 2-4h4l-2.5 6.5" />
            </svg>
          </template>
          {{ unlockedCount }} de {{ totalCount }} conquistas
        </AppChip>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { storeToRefs } from "pinia";
import { useAvatarStore } from "~/stores/avatar";
import { useUserStore } from "~/stores/user";

const userStore = useUserStore();
const avatarStore = useAvatarStore();
const { achievements } = storeToRefs(avatarStore);

const name = computed(() => userStore.userWithMetrics?.name ?? "");

const detail = computed(() =>
  [userStore.userAge, userStore.userReadableGender].filter(Boolean).join(", ")
);

const unlockedCount = computed(
  () => achievements.value.filter((a) => a.unlocked).length
);
const totalCount = computed(() => achievements.value.length);
</script>

<style scoped>
.home-greeting {
  display: flex;
  box-sizing: border-box;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: var(--e-3);
  width: 100%;
  min-width: 0;
}

.home-greeting__text {
  display: flex;
  box-sizing: border-box;
  flex: 1 1 11rem;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--e-2);
  min-width: 0;
}

.home-greeting__title {
  margin: 0;
  min-width: 0;
  max-width: 100%;
  color: var(--cor-texto);
  font: 700 var(--t-4) / 1.2 var(--fonte-marca);
  overflow-wrap: break-word;
}

.home-greeting__hello {
  color: var(--cor-texto-2);
}

.home-greeting__name {
  color: inherit;
  font: inherit;
}

.home-greeting__about {
  display: flex;
  box-sizing: border-box;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--e-1) var(--e-2);
  max-width: 100%;
}

.home-greeting__detail {
  margin: 0;
  color: var(--cor-texto-2);
  font: 400 var(--t-2) / 1.3 var(--fonte-texto);
  overflow-wrap: break-word;
}
</style>
