<template>
  <div
    class="blood-type-grid"
    role="radiogroup"
    aria-label="Tipo sanguíneo"
    @keydown="handleKeydown"
  >
    <button
      v-for="(bloodType, index) in bloodTypes"
      :key="bloodType"
      :ref="(element) => setButtonRef(element, index)"
      type="button"
      role="radio"
      :aria-checked="localModelValue === bloodType"
      :aria-posinset="index + 1"
      :aria-setsize="bloodTypes.length"
      :tabindex="tabIndexFor(bloodType)"
      :class="[
        'blood-type-button',
        { selected: localModelValue === bloodType },
      ]"
      @click="selectBloodType(bloodType)"
    >
      {{ bloodType }}
    </button>
  </div>
</template>

<script setup>
const props = defineProps({
  modelValue: {
    type: String,
    required: true,
  },
});

const { modelValue } = toRefs(props);

const emit = defineEmits(["update:modelValue"]);

const bloodTypes = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const localModelValue = ref(props.modelValue);
const buttons = ref([]);

const selectedIndex = computed(() => bloodTypes.indexOf(localModelValue.value));

const setButtonRef = (element, index) => {
  buttons.value[index] = element;
};

const tabIndexFor = (bloodType) => {
  const selected = selectedIndex.value;
  if (selected === -1) return bloodType === bloodTypes[0] ? 0 : -1;
  return bloodType === bloodTypes[selected] ? 0 : -1;
};

const selectBloodType = (bloodType) => {
  localModelValue.value = bloodType;
};

const selectAt = (index) => {
  const next = (index + bloodTypes.length) % bloodTypes.length;
  selectBloodType(bloodTypes[next]);
  nextTick(() => buttons.value[next]?.focus());
};

const handleKeydown = (event) => {
  const selected = selectedIndex.value;
  const current = selected === -1 ? 0 : selected;

  switch (event.key) {
    case "ArrowRight":
    case "ArrowDown":
      event.preventDefault();
      selectAt(current + 1);
      break;
    case "ArrowLeft":
    case "ArrowUp":
      event.preventDefault();
      selectAt(current - 1);
      break;
    case "Home":
      event.preventDefault();
      selectAt(0);
      break;
    case "End":
      event.preventDefault();
      selectAt(bloodTypes.length - 1);
      break;
  }
};

watch(modelValue, (newValue) => {
  if (newValue !== localModelValue.value) {
    localModelValue.value = newValue;
  }
});

watch(localModelValue, (newValue) => {
  emit("update:modelValue", newValue);
});
</script>

<style scoped>
.blood-type-grid {
  display: grid;
  box-sizing: border-box;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  gap: var(--e-2);
  width: 100%;
}

.blood-type-button {
  display: flex;
  box-sizing: border-box;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: var(--toque);
  padding: 0;
  border: 2px solid var(--cor-borda);
  border-radius: var(--raio-campo);
  background: var(--cor-superficie);
  color: var(--cor-texto);
  font: 700 var(--t-3) / 1 var(--fonte-texto);
  cursor: pointer;
  transition:
    background-color 120ms ease-out,
    border-color 120ms ease-out;
}

.blood-type-button.selected {
  border-color: var(--cor-sangue);
  background: var(--cor-sangue);
  color: var(--cor-sobre-sangue);
}

.blood-type-button:focus-visible {
  outline: 3px solid var(--cor-foco);
  outline-offset: 2px;
}

@media (max-width: 768px) {
  .blood-type-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

@media (prefers-reduced-motion: reduce) {
  .blood-type-button {
    transition: none;
  }
}
</style>
