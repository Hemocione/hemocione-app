import { onBeforeUnmount, onMounted, readonly, ref } from "vue";
import { isTextEntry, type TextEntryLike } from "~/utils/keyboard";

// Barra inferior escondida enquanto o teclado virtual está aberto. Não usa o
// plugin nativo do teclado: em vez disso observa o foco em campos que abrem
// teclado. O atraso do focusout evita a barra piscar quando o foco passa de um
// campo para outro.
const FOCUS_OUT_DELAY_MS = 100;

const keyboardOpen = ref(false);
let instances = 0;
let timer: ReturnType<typeof setTimeout> | null = null;

function clearTimer() {
  if (timer !== null) {
    clearTimeout(timer);
    timer = null;
  }
}

function onFocusIn(event: FocusEvent) {
  clearTimer();
  keyboardOpen.value = isTextEntry(event.target as TextEntryLike | null);
}

function onFocusOut() {
  clearTimer();
  timer = setTimeout(() => {
    timer = null;
    keyboardOpen.value = isTextEntry(document.activeElement as TextEntryLike | null);
  }, FOCUS_OUT_DELAY_MS);
}

export function useKeyboardOpen() {
  onMounted(() => {
    instances += 1;
    if (instances === 1) {
      document.addEventListener("focusin", onFocusIn);
      document.addEventListener("focusout", onFocusOut);
    }
  });

  onBeforeUnmount(() => {
    instances = Math.max(0, instances - 1);
    if (instances === 0) {
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
      clearTimer();
      keyboardOpen.value = false;
    }
  });

  return readonly(keyboardOpen);
}
