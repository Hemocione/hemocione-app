<template>
  <div class="pending-wrapper">
    <span class="confirmation-title">
      <img src="/icons/warning-emoji.svg" alt="Doação pendente" />
      Você confirma esta doação?</span
    >
    <div class="buttons-wrapper">
      <button
        type="button"
        class="donation-review-button donation-review-button--confirmar"
        :disabled="loading"
        :aria-busy="loading"
        @click.stop="confirm"
      >
        {{ loading ? "Confirmando..." : "Confirmar doação" }}
      </button>
      <button
        type="button"
        class="donation-review-button donation-review-button--recusar"
        :disabled="loading"
        :aria-busy="loading"
        @click.stop="cancel"
      >
        {{ loading ? "Enviando..." : "Não realizei a doação" }}
      </button>
    </div>
  </div>
  <ElDialog
    v-model="showConfirmActionModal"
    title="Confirmação de doação"
    align-center
    width="300px"
  >
    <span>Tem certeza que deseja confirmar esta doação?</span>
    <template #footer>
      <div class="buttons-wrapper">
        <ElButton type="success" @click.stop="modalConfirm"
          >Confirmar doação</ElButton
        >
        <ElButton
          type="secondary"
          @click.stop="() => (showConfirmActionModal = false)"
          >Cancelar</ElButton
        >
      </div>
    </template>
  </ElDialog>
  <ElDialog
    v-model="showCancelActionModal"
    title="Cancelamento de doação"
    align-center
    width="300px"
  >
    <span>Tem certeza que deseja rejeitar esta doação?</span>
    <template #footer>
      <div class="buttons-wrapper">
        <ElButton type="primary" @click.stop="modalCancel"
          >Rejeitar doação</ElButton
        >
        <ElButton
          type="secondary"
          @click.stop="() => (showCancelActionModal = false)"
          >Mudei de ideia</ElButton
        >
      </div>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
import type { Donation } from "@/stores/user";
defineProps<{
  donation: Donation;
  loading?: boolean;
}>();
const showConfirmActionModal = ref(false);
const showCancelActionModal = ref(false);

const emit = defineEmits(["confirm", "cancel"]);

const confirm = () => {
  showConfirmActionModal.value = true;
};

const cancel = () => {
  showCancelActionModal.value = true;
};

const modalConfirm = () => {
  emit("confirm");
  showConfirmActionModal.value = false;
};

const modalCancel = () => {
  emit("cancel");
  showCancelActionModal.value = false;
};
</script>

<style scoped>
.confirmation-title {
  display: flex;
  align-self: flex-start;
  gap: 0.5rem;
  color: var(--black-80);
}

.confirmation-title img {
  width: 1rem;
  aspect-ratio: 1;
}

.pending-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  width: 100%;
  height: 100%;
  padding-top: 1rem;
  border-top: 1px solid var(--black-20);
}

.buttons-wrapper {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  width: 100%;
  justify-content: center;
  align-items: center;
}

.buttons-wrapper > .el-button {
  width: 100%;
  height: 2.5rem;
}

.donation-review-button {
  display: inline-flex;
  box-sizing: border-box;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: var(--toque);
  padding: 0 var(--e-4);
  border: 2px solid transparent;
  border-radius: var(--raio-pilula);
  font: 700 var(--t-3) / 1.2 var(--fonte-texto);
  text-align: center;
  cursor: pointer;
  transition:
    background-color 80ms ease-out,
    border-color 80ms ease-out,
    transform 80ms ease-out;
}

.donation-review-button:focus-visible {
  outline: 3px solid var(--cor-foco);
  outline-offset: 2px;
}

.donation-review-button--confirmar {
  border-color: var(--cor-apto);
  background: var(--cor-apto);
  color: var(--cor-apto-fundo);
}

.donation-review-button--recusar {
  border-color: var(--cor-borda);
  background: var(--cor-superficie);
  color: var(--cor-texto);
}

.donation-review-button:not(:disabled):active {
  transform: scale(0.98);
}

.donation-review-button:disabled {
  cursor: default;
  opacity: 0.6;
}

@media (hover: hover) {
  .donation-review-button--confirmar:not(:disabled):hover {
    filter: brightness(0.95);
  }

  .donation-review-button--recusar:not(:disabled):hover {
    background: var(--cor-superficie-2);
  }
}

@media (prefers-reduced-motion: reduce) {
  .donation-review-button {
    transition: none;
  }

  .donation-review-button:not(:disabled):active {
    transform: none;
  }
}
</style>
