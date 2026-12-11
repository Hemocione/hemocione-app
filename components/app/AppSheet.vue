<template>
  <div class="app-sheet-host">
    <Transition name="app-sheet-fade">
      <div v-if="isOpen" class="app-sheet-layer">
        <div class="app-sheet__scrim" @click="close()" />
        <section
          id="app-more-sheet"
          ref="sheet"
          class="app-sheet"
          role="dialog"
          aria-modal="true"
          aria-labelledby="app-more-sheet-title"
        >
          <h2 id="app-more-sheet-title" class="app-sheet__title">Mais</h2>

          <div
            v-for="group in groups"
            :key="group.id"
            class="app-sheet__group"
          >
            <h3 class="app-sheet__group-title">{{ group.title }}</h3>
            <template v-for="item in group.items" :key="item.id">
              <NuxtLink
                v-if="item.kind === 'route'"
                :to="item.to"
                class="app-sheet__item"
                @click="closeForNavigation"
              >
                <AppSheetIcon :name="item.icon" />
                <span class="app-sheet__label">{{ item.label }}</span>
              </NuxtLink>
              <button
                v-else
                type="button"
                class="app-sheet__item"
                :aria-label="
                  item.kind === 'external'
                    ? `${item.label} (abre fora do app)`
                    : undefined
                "
                @click="handleItem(item)"
              >
                <AppSheetIcon :name="item.icon" />
                <span class="app-sheet__label">{{
                  item.id === "logout" ? logoutText : item.label
                }}</span>
              </button>
            </template>
          </div>

          <div class="app-sheet__footer">
            <button
              type="button"
              class="app-sheet__version"
              @click="handleVersionClick"
            >
              v{{ version }}
            </button>
          </div>
        </section>
      </div>
    </Transition>

    <ElDialog
      :title="logoutText"
      v-model="confirmOutDialog"
      align-center
      width="300px"
    >
      <span>Tem certeza que deseja sair?</span>
      <div class="dialog-actions">
        <ElButton @click="confirmOutDialog = false">Cancelar</ElButton>
        <ElButton type="primary" @click="handleOut">Sair</ElButton>
      </div>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
import { AppLauncher } from "@capacitor/app-launcher";
import pkg from "~/package.json";
import { useUserStore } from "~/stores/user";
import { sheetItems, type SheetItem } from "~/utils/sheetItems";
import { pushOverlayHistoryEntry } from "~/utils/historyState";

const FOCUSABLE =
  'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

const userStore = useUserStore();
const route = useRoute();
const { isOpen, close, consumeReturnFocus } = useMoreSheet();

const sheet = ref<HTMLElement | null>(null);
const confirmOutDialog = ref(false);

const groups = computed(() =>
  sheetItems({
    hasInstitutionRole: userStore.hasInstitutionRole,
    pendingCount: userStore.pendingDonations.length,
    rejectedCount: userStore.rejectedDonations.length,
  })
);

const logoutText = computed(() =>
  userStore.user?.givenName
    ? `Sair (${userStore.user.givenName})`
    : "Sair"
);

const focusableItems = () =>
  Array.from(sheet.value?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);

const closeForNavigation = () => close({ restoreFocus: false });

const handlePopState = () => close();

const handleKeydown = (event: KeyboardEvent) => {
  // O diálogo de sair tem armadilha de foco própria (Element).
  if (confirmOutDialog.value) {
    return;
  }

  if (event.key === "Escape") {
    event.preventDefault();
    close();
    return;
  }

  if (event.key !== "Tab") {
    return;
  }

  const items = focusableItems();
  if (!items.length) {
    return;
  }

  const first = items[0];
  const last = items[items.length - 1];
  const activeElement = document.activeElement as HTMLElement | null;
  const inside = Boolean(activeElement && sheet.value?.contains(activeElement));

  if (event.shiftKey) {
    if (!inside || activeElement === first) {
      event.preventDefault();
      last.focus();
    }
  } else if (!inside || activeElement === last) {
    event.preventDefault();
    first.focus();
  }
};

// Único lugar que liga e desliga o `inert`. Se sobrar um `inert` no conteúdo da
// página ou nos itens da barra, o app inteiro fica sem clique.
watch(
  isOpen,
  (open) => {
    document
      .querySelector(".application")
      ?.toggleAttribute("inert", open);
    document
      .querySelectorAll("[data-bottom-bar-destination]")
      .forEach((element) => element.toggleAttribute("inert", open));

    if (open) {
      window.addEventListener("popstate", handlePopState);
      document.addEventListener("keydown", handleKeydown);
      pushOverlayHistoryEntry("sheet");
      focusableItems()[0]?.focus();
      return;
    }

    window.removeEventListener("popstate", handlePopState);
    document.removeEventListener("keydown", handleKeydown);
    if (consumeReturnFocus()) {
      document
        .querySelector<HTMLElement>("[data-more-sheet-trigger]")
        ?.focus();
    }
  },
  { flush: "post" }
);

watch(
  () => route.fullPath,
  () => {
    if (isOpen.value) {
      closeForNavigation();
    }
  }
);

const handleItem = async (item: SheetItem) => {
  if (item.kind === "external" && item.url) {
    await AppLauncher.openUrl({ url: item.url });
    return;
  }

  if (item.id === "logout") {
    confirmOutDialog.value = true;
  }
};

const handleOut = () => {
  userStore.logout();
};

const version = ref(pkg.version);
const CLICKS_REQUIRED = 5;
const TIME_WINDOW = 3000; // 3 seconds
const clicks = ref<number[]>([]);

const handleVersionClick = () => {
  const now = Date.now();
  clicks.value = clicks.value.filter((time) => now - time < TIME_WINDOW);
  clicks.value.push(now);

  if (clicks.value.length >= CLICKS_REQUIRED) {
    clicks.value = [];
    navigateTo("/test");
  }
};
</script>

<style scoped>
.app-sheet-layer {
  /* position: absolute (e não fixed) para não criar contexto de empilhamento:
     scrim (9), barra (10) e painel (12) precisam disputar o mesmo contexto. */
  position: absolute;
  inset: 0;
}

.app-sheet__scrim {
  position: absolute;
  inset: 0;
  /* Acima das camadas do avatar (máximo 6) e abaixo da barra (10). */
  z-index: 9;
  background-color: rgba(0, 0, 0, 0.32);
}

.app-sheet {
  position: fixed;
  left: 0;
  right: 0;
  bottom: var(--bottombar-size);
  /* Acima da barra (10) e abaixo dos diálogos do Element (2000+). */
  z-index: 12;
  display: flex;
  flex-direction: column;
  max-height: calc(
    100dvh - var(--navbar-size) - var(--bottombar-size) - var(--e-6)
  );
  overflow-y: auto;
  /* overflow-y:auto já faz o eixo X virar auto; sem isto, 1 px de sobra
     dentro da gaveta vira rolagem horizontal. */
  overflow-x: hidden;
  padding: var(--e-2) 0 env(safe-area-inset-bottom);
  border-radius: var(--raio-bloco) var(--raio-bloco) 0 0;
  background-color: var(--cor-superficie);
  color: var(--cor-texto);
  box-shadow: 0 -8px 24px rgba(0, 0, 0, 0.18);
  font-family: var(--fonte-texto);
  overscroll-behavior: contain;
}

.app-sheet__title {
  margin: 0;
  padding: var(--e-2) var(--e-4) var(--e-3);
  font-size: var(--t-3);
  font-weight: 700;
  color: var(--cor-texto);
}

.app-sheet__group {
  padding: var(--e-1) 0 var(--e-2);
  border-top: 1px solid var(--cor-divisor);
}

.app-sheet__group-title {
  margin: 0;
  padding: var(--e-1) var(--e-4);
  font-size: var(--t-1);
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--cor-texto-2);
}

.app-sheet__item {
  display: flex;
  align-items: center;
  gap: var(--e-3);
  /* O global `a { all: unset }` devolve o <a> a content-box; sem isto o
     NuxtLink fica 100% + padding e estoura a gaveta. */
  box-sizing: border-box;
  width: 100%;
  min-height: 56px;
  padding: 0 var(--e-4);
  border: 0;
  border-radius: 0;
  background: transparent;
  color: var(--cor-texto);
  font-family: inherit;
  font-size: var(--t-2);
  text-align: left;
  cursor: pointer;
}

.app-sheet__item:hover {
  background-color: var(--cor-superficie-2);
}

/* O item ocupa a largura toda: o anel dentro da linha fica legível como
   retângulo de foco, em vez de só duas linhas horizontais. */
.app-sheet__item:focus-visible,
.app-sheet__version:focus-visible {
  outline-offset: -3px;
}

.app-sheet__label {
  flex: 1 1 auto;
  min-width: 0;
  overflow-wrap: anywhere;
  font-weight: 600;
}

.app-sheet__footer {
  display: flex;
  justify-content: center;
  padding: var(--e-3) var(--e-4);
  border-top: 1px solid var(--cor-divisor);
}

.app-sheet__version {
  padding: var(--e-1) var(--e-2);
  border: 0;
  border-radius: var(--raio-campo);
  background: transparent;
  color: var(--cor-texto-2);
  font-family: inherit;
  font-size: var(--t-1);
  cursor: pointer;
}

.dialog-actions {
  margin-top: var(--e-4);
  display: flex;
  width: 100%;
  gap: var(--e-2);
}

.dialog-actions > * {
  width: 100%;
}

.app-sheet-fade-enter-active,
.app-sheet-fade-leave-active {
  transition: opacity 160ms ease;
}

.app-sheet-fade-enter-active .app-sheet,
.app-sheet-fade-leave-active .app-sheet {
  transition: transform 160ms ease;
}

.app-sheet-fade-enter-from,
.app-sheet-fade-leave-to {
  opacity: 0;
}

.app-sheet-fade-enter-from .app-sheet,
.app-sheet-fade-leave-to .app-sheet {
  transform: translateY(100%);
}

@media (prefers-reduced-motion: reduce) {
  .app-sheet-fade-enter-active,
  .app-sheet-fade-leave-active,
  .app-sheet-fade-enter-active .app-sheet,
  .app-sheet-fade-leave-active .app-sheet {
    transition: none;
  }
}
</style>
