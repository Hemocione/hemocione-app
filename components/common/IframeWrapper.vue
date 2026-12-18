<template>
  <div class="iframe-wrapper">
    <iframe
      v-show="iframedLoaded"
      :src="iframeSrc"
      :name="frameName"
      frameborder="0"
      allowfullscreen
      :allow="allow"
      @load="setLoaded"
      class="iframe"
    ></iframe>
    <transition name="quick-fade">
      <div class="loader-wrapper" v-if="!iframedLoaded">
        <CommonLogoLoader />
      </div>
    </transition>
  </div>
</template>
<script setup lang="ts">
import { useUserStore } from "~/stores/user";
import { iframeAllow } from "~/utils/iframeAllow";

const userStore = useUserStore();
const props = defineProps<{
  src: string;
  includeToken?: boolean;
  route?: any;
  audioSession?: boolean;
}>();

const allow = iframeAllow({ audioSession: props.audioSession });

function createFrameName() {
  const bytes = new Uint8Array(8);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index++) {
      bytes[index] = Math.floor(Math.random() * 256);
    }
  }
  const suffix = Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join("");
  return `hemocione-frame-${suffix}`;
}

const frameName = createFrameName();

const iframedLoaded = ref(false);
const setLoaded = () => {
  setTimeout(() => {
    iframedLoaded.value = true;
  }, 500);
};

const routeSlug = props.route.params.slug;
const routeQuery = props.route.query;
const routeSlugPath = Array.isArray(routeSlug)
  ? routeSlug.filter(Boolean).join("/")
  : routeSlug;

const iframeSrc = computed(() => {
  const src = new URL(props.src);
  src.pathname = routeSlugPath || "/";
  // add query params to iframe
  for (const [key, value] of Object.entries(routeQuery)) {
    src.searchParams.set(key, value as string);
  }
  src.searchParams.delete("token"); // remove token from query params if present
  if (props.includeToken) {
    // build url correctly with token
    src.searchParams.set("token", userStore.token); // add token to query params
  }
  src.searchParams.set("iframed", "true");
  return src.toString();
});
</script>
<style scoped>
.iframe-wrapper {
  width: 100%;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  position: relative;
}

.loader-wrapper {
  position: absolute;
  width: 100%;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: white;
}

.iframe {
  width: 100%;
  height: 100%;
  border: none;
}
</style>
