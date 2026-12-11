<template>
  <div class="app-blood-bank-picker">
    <label class="app-blood-bank-picker__label" :for="inputId">{{
      label
    }}</label>
    <div class="app-blood-bank-picker__anchor">
      <div class="app-blood-bank-picker__field">
        <svg
          class="app-blood-bank-picker__icon"
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
        >
          <circle cx="11" cy="11" r="6" />
          <path d="M20 20l-4.5-4.5" />
        </svg>
        <input
          :id="inputId"
          ref="inputEl"
          class="app-blood-bank-picker__input"
          type="text"
          role="combobox"
          autocomplete="off"
          aria-autocomplete="list"
          :aria-expanded="open ? 'true' : 'false'"
          :aria-controls="listboxId"
          :aria-activedescendant="activeDescendant"
          :aria-describedby="describedBy"
          :value="text"
          @input="onInput"
          @keydown="onKeydown"
          @focus="onFocus"
          @blur="onBlur"
        />
        <button
          v-if="text || modelValue"
          type="button"
          class="app-blood-bank-picker__clear"
          aria-label="Limpar local"
          @click="clear"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
      <ul
        v-if="open"
        :id="listboxId"
        ref="listboxEl"
        class="app-blood-bank-picker__list"
        role="listbox"
        aria-label="Sugestões de locais"
      >
        <li
          v-for="(bank, index) in visibleBanks"
          :id="optionId(index)"
          :key="bank.id"
          role="option"
          :aria-selected="bank.id === modelValue ? 'true' : 'false'"
          :class="[
            'app-blood-bank-picker__option',
            { 'app-blood-bank-picker__option--active': index === activeIndex },
          ]"
          @mousedown.prevent
          @click="choose(bank)"
        >
          <span class="app-blood-bank-picker__name">{{ bank.name }}</span>
          <span v-if="bank.address" class="app-blood-bank-picker__support">{{
            bank.address
          }}</span>
        </li>
      </ul>
      <p
        class="app-blood-bank-picker__empty"
        :class="{ 'app-blood-bank-picker__empty--hidden': !emptyMessage }"
        role="status"
      >
        {{ emptyMessage }}
      </p>
    </div>
    <p v-if="showHint" :id="hintId" class="app-blood-bank-picker__hint">
      Escolha um local da lista
    </p>
    <p
      v-if="selectedBank?.address"
      :id="addressId"
      class="app-blood-bank-picker__address"
    >
      {{ selectedBank.address }}
    </p>
  </div>
</template>

<script lang="ts">
let pickerInstances = 0;
</script>

<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import {
  filterBloodBanks,
  reconcileBankSelection,
  showsBankPickerHint,
  type BloodBankOption,
} from "~/utils/registerDonation";

const props = withDefaults(
  defineProps<{
    banks: BloodBankOption[];
    modelValue?: string;
    text?: string;
    inputId?: string;
    label?: string;
    notFound?: boolean;
  }>(),
  {
    modelValue: "",
    text: "",
    inputId: "blood-bank-picker-input",
    label: "Onde você doou",
    notFound: false,
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: string];
  "update:text": [value: string];
}>();

const instanceId = `blood-bank-picker-${++pickerInstances}`;
const listboxId = `${instanceId}-listbox`;
const addressId = `${instanceId}-address`;
const hintId = `${instanceId}-hint`;
const optionId = (index: number) => `${instanceId}-option-${index}`;

const open = ref(false);
const activeIndex = ref(-1);
const inputEl = ref<HTMLInputElement | null>(null);
const listboxEl = ref<HTMLElement | null>(null);
let skipFocusOpen = false;

const selectedBank = computed(
  () => props.banks.find((bank) => bank.id === props.modelValue) ?? null,
);

// Com uma seleção válida, o campo mostra exatamente o nome do banco escolhido:
// reabrir lista a lista inteira e marca a opção escolhida.
const pristineSelection = computed(
  () =>
    selectedBank.value !== null && props.text === selectedBank.value.name,
);

const showHint = computed(() =>
  showsBankPickerHint({
    bankId: props.modelValue,
    text: props.text,
    notFound: props.notFound,
  }),
);

const visibleBanks = computed(() =>
  filterBloodBanks(
    props.banks,
    pristineSelection.value ? "" : (props.text ?? ""),
  ),
);

const emptyMessage = computed(() =>
  open.value && visibleBanks.value.length === 0
    ? "Nenhum local encontrado"
    : "",
);

const selectedIndex = computed(() =>
  pristineSelection.value
    ? visibleBanks.value.findIndex((bank) => bank.id === props.modelValue)
    : -1,
);

const activeDescendant = computed(() => {
  if (!open.value) return undefined;
  if (activeIndex.value < 0) return undefined;
  if (activeIndex.value >= visibleBanks.value.length) return undefined;
  return optionId(activeIndex.value);
});

const describedBy = computed(() => {
  const ids: string[] = [];
  if (selectedBank.value?.address) ids.push(addressId);
  if (showHint.value) ids.push(hintId);
  return ids.length ? ids.join(" ") : undefined;
});

const scrollActiveIntoView = async () => {
  await nextTick();
  const list = listboxEl.value;
  if (!list || activeIndex.value < 0) return;

  const option = list.querySelector<HTMLElement>(
    `#${optionId(activeIndex.value)}`,
  );
  if (!option) return;

  const top = option.offsetTop;
  const bottom = top + option.offsetHeight;
  if (top < list.scrollTop) {
    list.scrollTop = top;
  } else if (bottom > list.scrollTop + list.clientHeight) {
    list.scrollTop = bottom - list.clientHeight;
  }
};

const openList = () => {
  if (open.value) return;
  open.value = true;
  activeIndex.value = selectedIndex.value;
  void scrollActiveIntoView();
};

const closeList = () => {
  open.value = false;
  activeIndex.value = -1;
};

const onFocus = () => {
  if (skipFocusOpen) {
    skipFocusOpen = false;
    return;
  }
  openList();
};

const onBlur = () => {
  closeList();
};

const onInput = (event: Event) => {
  const value = (event.target as HTMLInputElement).value;
  emit("update:text", value);
  const nextId = reconcileBankSelection(props.banks, props.modelValue, value);
  if (nextId !== props.modelValue) emit("update:modelValue", nextId);
  open.value = true;
  activeIndex.value = -1;
};

const move = (delta: number) => {
  const count = visibleBanks.value.length;
  if (!count) {
    activeIndex.value = -1;
    return;
  }

  let next: number;
  if (activeIndex.value < 0) {
    next = delta > 0 ? 0 : count - 1;
  } else {
    next = Math.min(count - 1, Math.max(0, activeIndex.value + delta));
  }
  activeIndex.value = next;
  void scrollActiveIntoView();
};

const choose = (bank: BloodBankOption | undefined) => {
  if (!bank) return;
  emit("update:modelValue", bank.id);
  emit("update:text", bank.name);
  closeList();
};

const clear = () => {
  emit("update:modelValue", "");
  emit("update:text", "");
  closeList();
  skipFocusOpen = true;
  inputEl.value?.focus();
};

const onKeydown = (event: KeyboardEvent) => {
  switch (event.key) {
    case "ArrowDown":
      event.preventDefault();
      if (!open.value) openList();
      else move(1);
      return;
    case "ArrowUp":
      event.preventDefault();
      if (!open.value) openList();
      else move(-1);
      return;
    case "Home":
      if (!open.value) return;
      event.preventDefault();
      activeIndex.value = 0;
      void scrollActiveIntoView();
      return;
    case "End":
      if (!open.value) return;
      event.preventDefault();
      activeIndex.value = visibleBanks.value.length - 1;
      void scrollActiveIntoView();
      return;
    case "Enter":
      if (!open.value || activeIndex.value < 0) return;
      event.preventDefault();
      choose(visibleBanks.value[activeIndex.value]);
      return;
    case "Escape":
      event.preventDefault();
      if (open.value) {
        closeList();
        return;
      }
      emit("update:text", "");
      emit("update:modelValue", "");
      return;
    default:
      return;
  }
};
</script>

<style scoped>
.app-blood-bank-picker {
  position: relative;
  display: flex;
  box-sizing: border-box;
  flex-direction: column;
  gap: var(--e-2);
  width: 100%;
}

.app-blood-bank-picker__label {
  color: var(--cor-texto);
  font: 700 var(--t-2) / 1.2 var(--fonte-texto);
}

.app-blood-bank-picker__anchor {
  position: relative;
  width: 100%;
}

.app-blood-bank-picker__field {
  display: flex;
  box-sizing: border-box;
  align-items: center;
  gap: var(--e-2);
  width: 100%;
  min-height: var(--toque);
  padding: 0 var(--e-1) 0 var(--e-4);
  border: 1.5px solid var(--cor-borda);
  border-radius: var(--raio-campo);
  background: var(--cor-superficie);
  color: var(--cor-texto);
}

.app-blood-bank-picker__field:focus-within {
  border-color: var(--cor-foco);
  box-shadow: inset 0 0 0 1px var(--cor-foco);
}

.app-blood-bank-picker__field:has(.app-blood-bank-picker__input:focus-visible) {
  outline: 3px solid var(--cor-foco);
  outline-offset: 2px;
}

.app-blood-bank-picker__icon {
  flex: none;
  width: 24px;
  height: 24px;
  fill: none;
  stroke: var(--cor-texto-2);
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.app-blood-bank-picker__input {
  flex: 1 1 auto;
  min-width: 0;
  min-height: calc(var(--toque) - 3px);
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--cor-texto);
  font: 400 16px / 1.3 var(--fonte-texto);
  outline: none;
}

.app-blood-bank-picker__input::placeholder {
  color: var(--cor-texto-2);
  opacity: 1;
}

.app-blood-bank-picker__clear {
  display: grid;
  flex: none;
  width: var(--toque);
  height: var(--toque);
  padding: 0;
  border: 0;
  border-radius: var(--raio-pilula);
  background: transparent;
  color: var(--cor-texto-2);
  cursor: pointer;
  place-items: center;
}

.app-blood-bank-picker__clear svg {
  width: 20px;
  height: 20px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
}

.app-blood-bank-picker__list {
  position: absolute;
  top: calc(100% + var(--e-1));
  right: 0;
  left: 0;
  z-index: 20;
  box-sizing: border-box;
  max-height: 280px;
  margin: 0;
  padding: var(--e-1) 0;
  overflow-y: auto;
  border: 1px solid var(--cor-borda);
  border-radius: var(--raio-campo);
  background: var(--cor-superficie);
  list-style: none;
}

.app-blood-bank-picker__option {
  display: flex;
  box-sizing: border-box;
  flex-direction: column;
  gap: 2px;
  min-height: var(--toque);
  padding: var(--e-3) var(--e-4);
  color: var(--cor-texto);
  cursor: pointer;
}

.app-blood-bank-picker__option + .app-blood-bank-picker__option {
  border-top: 1px solid var(--cor-divisor);
}

.app-blood-bank-picker__option--active {
  background: var(--cor-superficie-2);
}

.app-blood-bank-picker__option[aria-selected="true"] {
  background: var(--cor-hemacia);
}

.app-blood-bank-picker__name {
  overflow-wrap: anywhere;
  font-weight: 700;
}

.app-blood-bank-picker__support,
.app-blood-bank-picker__address {
  overflow-wrap: anywhere;
  color: var(--cor-texto-2);
  font-size: var(--t-2);
}

.app-blood-bank-picker__empty {
  position: absolute;
  top: calc(100% + var(--e-1));
  right: 0;
  left: 0;
  z-index: 20;
  box-sizing: border-box;
  margin: 0;
  padding: var(--e-3) var(--e-4);
  border: 1px solid var(--cor-borda);
  border-radius: var(--raio-campo);
  background: var(--cor-superficie);
  color: var(--cor-texto-2);
  font-size: var(--t-2);
}

.app-blood-bank-picker__empty--hidden {
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  border: 0;
  background: none;
  white-space: nowrap;
}

.app-blood-bank-picker__hint {
  margin: 0;
  color: var(--cor-texto-2);
  font: 400 var(--t-2) / 1.4 var(--fonte-texto);
}

.app-blood-bank-picker__address {
  margin: 0;
}
</style>
