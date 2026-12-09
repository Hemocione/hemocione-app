<template>
  <button
    ref="menuTrigger"
    type="button"
    class="menu-trigger"
    aria-label="Abrir menu"
    aria-haspopup="dialog"
    :aria-expanded="drawer"
    @click="toggleDrawer"
  >
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
    >
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
    </svg>
  </button>
  <ElDrawer v-model="drawer" direction="rtl" size="300px">
    <div class="content">
      <NuxtLink
        class="menu-item"
        v-for="(internalPage, index) in internalPages"
        :key="internalPage.name"
        :to="internalPage.path"
        @click="() => toggleDrawer()"
      >
        <img
          :src="`/icons/${internalPage.icon}${
            isCurrentRoute(index) ? '.active' : ''
          }.svg`"
          class="icon"
        />
        <span :active="isCurrentRoute(index)">{{ internalPage.name }}</span>
      </NuxtLink>
      <ElDivider />
      <NuxtLink
        class="menu-item"
        v-for="(donationPage, index) in donationPages"
        :key="donationPage.name"
        :to="donationPage.path"
        @click="() => toggleDrawer()"
      >
        <img
          :src="`/icons/${donationPage.icon}${
            isCurrentRoute(index, 'donations') ? '.active' : ''
          }.svg`"
          class="icon"
        />
        <span :active="isCurrentRoute(index, 'donations')">{{
          donationPage.name
        }}</span>
      </NuxtLink>
      <ElDivider />
      <div
        class="menu-item"
        v-for="externalPage in externalPages"
        :key="externalPage.name"
        @click="() => openExternalPage(externalPage)"
      >
        <img :src="`/icons/${externalPage.icon}`" class="icon" />
        <span>{{ externalPage.name }}</span>
        <img src="/icons/external-link.svg" class="external-link-icon" />
      </div>
      <div class="menu-item out">
        <img src="/icons/logout.svg" class="icon" />
        <span @click="toggleOutDialog">{{ logoutText }}</span>
        <span class="version" @click="handleVersionClick">v{{ version }}</span>
      </div>
    </div>
  </ElDrawer>
  <ElDialog
    :title="logoutText"
    v-model="confirmOutDialog"
    align-center
    width="300px"
  >
    <span>Tem certeza que deseja sair?</span>
    <div class="dialog-actions">
      <ElButton @click="toggleOutDialog">Cancelar</ElButton>
      <ElButton type="primary" @click="handleOut">Sair</ElButton>
    </div>
  </ElDialog>
</template>

<style scoped>
img {
  width: 2em;
  height: 2em;
}

.menu-trigger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--toque);
  height: var(--toque);
  min-width: var(--toque);
  padding: 0;
  border: 0;
  border-radius: var(--raio-campo);
  background: transparent;
  color: inherit;
  cursor: pointer;
}

.menu-trigger svg {
  width: 24px;
  height: 24px;
}

.content {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  background-color: var(--black-100);
  color: var(--hemo-color-text-primary);
  font-size: 1.2em;
}

.menu-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.7rem;
  cursor: pointer;
}

.out {
  margin-top: auto;
}

.icon {
  object-fit: contain;
  width: 1.2rem;
}

.external-link-icon {
  position: absolute;
  top: 0;
  right: 0;
  width: 0.6rem;
}

span[active="true"] {
  color: var(--hemo-color-primary-light);
}

.custom-item {
  cursor: pointer;
}

.dialog-actions {
  margin-top: 1rem;
  display: flex;
  width: 100%;
  gap: 0.5rem;
}

.dialog-actions > * {
  width: 100%;
}

.version {
  margin-top: 0.5rem;
  color: var(--black-40);
  font-size: 0.6rem;
  justify-content: center;
  margin-left: auto;
}
</style>

<script setup lang="ts">
import { AppLauncher } from "@capacitor/app-launcher";
import { useUserStore } from "~/stores/user";
import { storeToRefs } from "pinia";
import pkg from "~/package.json";

const drawer = ref(false);
const confirmOutDialog = ref(false);
const menuTrigger = ref<HTMLButtonElement | null>(null);
const userStore = useUserStore();
const { pendingDonations, rejectedDonations } = storeToRefs(userStore);

const pendingDonationsCount = computed(() => pendingDonations.value.length);
const rejectedDonationsCount = computed(() => rejectedDonations.value.length);

const toggleDrawer = () => {
  drawer.value = !drawer.value;
};
const toggleOutDialog = () => {
  confirmOutDialog.value = !confirmOutDialog.value;
};
const currentRoute = useRoute();

interface Page {
  name: string;
  icon: string;
  disabled?: boolean;
}

interface InternalPage extends Page {
  priority: number;
  path: string;
}

const baseInternalPages: InternalPage[] = [
  {
    path: "/",
    name: "Início",
    priority: 0,
    icon: "house",
  },
  {
    path: "/events",
    name: "Eventos",
    priority: 1,
    icon: "calendar",
  },
  {
    path: "/competitions",
    name: "Copas Hemocione",
    priority: 1,
    icon: "trophy",
  },
  {
    path: "/jogos",
    name: "Jogos",
    priority: 1,
    icon: "game",
  },
  {
    path: "/where",
    name: "Onde Doar",
    priority: 1,
    icon: "location",
  },
  {
    path: "/can-donate",
    name: "Posso Doar?",
    priority: 1,
    icon: "question",
  },
  {
    path: "/hemarcio",
    name: "Hemárcio",
    priority: 1,
    icon: "hemarcio",
  },
  {
    path: "/ask-for-help",
    name: "Pedir Ajuda",
    priority: 1,
    icon: "help",
  },
  {
    path: "/account",
    name: "Minha Conta",
    priority: 1,
    icon: "account",
  },
  {
    path: "/achievements",
    name: "Conquistas",
    priority: 1,
    icon: "medal",
  },
];

// "Instituições" only shows up for users with at least one institutionRole
// decoded from the JWT (see userStore.hasInstitutionRole).
const internalPages = computed((): InternalPage[] => {
  if (!userStore.hasInstitutionRole) return baseInternalPages;

  return [
    ...baseInternalPages,
    {
      path: "/institutions",
      name: "Instituições",
      priority: 1,
      icon: "institution",
    },
  ];
});

const donationPages = computed((): InternalPage => {
  return [
    {
      path: "/donations",
      name: "Histórico de doações",
      priority: 1,
      icon: "syringe-light",
    },
    {
      path: "/donations/pending",
      name: "Confirmações pendentes",
      priority: 2,
      icon: "alert-pending",
      disabled: pendingDonationsCount.value === 0,
    },
    {
      path: "/donations/rejected",
      name: "Doações rejeitadas",
      priority: 2,
      icon: "donation-canceled",
      disabled: rejectedDonationsCount.value === 0,
    },
  ].filter((page) => !page.disabled); // remove disabled pages for now
});

interface ExternalPage extends Page {
  url: string;
}

const externalPages: ExternalPage[] = [
  // {
  //   url: "https://vista.hemocione.com.br",
  //   name: "Vestir a Camisa",
  //   icon: "shirt.svg",
  // },
  {
    url: "https://apoie.hemocione.com.br",
    name: "Apoiar o Hemocione",
    icon: "help.svg",
  },
];

const currentRouteIndex = computed(() => {
  const pagesCopy = [...internalPages.value, ...donationPages.value];
  const posiblePages = pagesCopy.filter((page) =>
    currentRoute.path.startsWith(page.path)
  );
  if (!posiblePages) return -1;

  const pagesSortedByPriority = posiblePages.sort(
    (a, b) => b.priority - a.priority
  );
  const highestPriorityPage = pagesSortedByPriority[0];
  return pagesCopy.indexOf(highestPriorityPage);
});

const isCurrentRoute = (
  pageIndex: number,
  pageType: "internal" | "donations" = "internal"
) => {
  if (pageType === "internal") {
    return pageIndex === currentRouteIndex.value;
  }

  const internalPagesLength = internalPages.value.length;
  return pageIndex === currentRouteIndex.value - internalPagesLength;
};

const handleOut = () => {
  userStore.logout();
};

const logoutText = userStore.user?.givenName
  ? `Sair (${userStore.user.givenName})`
  : "Sair";

async function openExternalPage(externalPage: ExternalPage) {
  await AppLauncher.openUrl({ url: externalPage.url });
}

function handleInternalPageClick(internalPage: InternalPage) {
  if (!isCurrentRoute(internalPages.value.indexOf(internalPage))) {
    navigateTo(internalPage.path);
  }

  toggleDrawer();
}

const handlePopState = (_event: Event) => {
  if (drawer.value) {
    toggleDrawer();
  }
};

watch(drawer, async (newValue) => {
  if (newValue) {
    window.addEventListener("popstate", handlePopState);
    pushOverlayHistoryEntry("drawer");
  } else {
    window.removeEventListener("popstate", handlePopState);
    // O drawer fecha por Esc, clique fora, destino ou popstate; o foco volta
    // ao gatilho em todos os caminhos.
    await nextTick();
    menuTrigger.value?.focus();
  }
});

const version = ref(pkg.version);
const CLICKS_REQUIRED = 5;
const TIME_WINDOW = 3000; // 3 seconds
const clicks = ref<number[]>([]);

const handleVersionClick = () => {
  const now = Date.now();
  clicks.value = clicks.value.filter((time) => now - time < TIME_WINDOW);
  clicks.value.push(now);

  if (clicks.value.length >= CLICKS_REQUIRED) {
    // Reset clicks
    clicks.value = [];
    // Navigate to test page
    navigateTo("/test");
  }
};
</script>
