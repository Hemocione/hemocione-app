<template>
  <div class="main">
    <AppPageHeader title="Registrar doação" back-to="/donations" />
    <transition name="slow-blur" mode="out-in">
      <div class="content" v-if="!donationRegistered">
        <div class="intro">
          <p>Olá, {{ userName ?? "doador" }}!</p>
          <p>Adicione mais informações para registrarmos sua doação</p>
        </div>

        <AppBloodBankPicker
          v-if="bloodBanks.length"
          v-model="form.bloodBanksLocationId"
          v-model:text="bankText"
          :banks="bloodBanks"
          :not-found="bloodbankNotFound"
          input-id="blood-bank"
        />

        <label class="check" v-if="bloodBanks.length">
          <input type="checkbox" v-model="bloodbankNotFound" />
          <span>Não encontrei o local na lista</span>
        </label>

        <div class="field" v-if="bloodbankNotFound">
          <label class="field__label" for="blood-bank-name">Nome do local</label>
          <input
            id="blood-bank-name"
            class="text-input"
            type="text"
            v-model="form.bloodBankName"
          />
        </div>

        <div class="field">
          <label class="field__label" for="donation-date"
            >Data da doação</label
          >
          <input
            id="donation-date"
            class="text-input"
            type="date"
            v-model="form.date"
            :max="today"
            @focus="refreshToday"
            :aria-invalid="isDateInvalid ? 'true' : undefined"
            :aria-describedby="
              isDateInvalid
                ? 'donation-date-hint donation-date-error'
                : 'donation-date-hint'
            "
          />
          <p id="donation-date-hint" class="hint">
            Datas futuras ficam bloqueadas.
          </p>
          <p
            v-if="isDateInvalid"
            id="donation-date-error"
            class="error"
            role="alert"
          >
            A data da doação não pode ser no futuro.
          </p>
        </div>
      </div>
      <div class="success" v-else>
        <img
          src="/icons/check-circle-red.svg"
          alt=""
          width="200"
          height="200"
        />
        <p role="status">Doação registrada com sucesso!</p>
      </div>
    </transition>
    <AppActionFooter>
      <AppButton
        ref="footerButton"
        class="footer-button"
        :class="{ 'is-loading': loading }"
        :disabled="loading || (!donationRegistered && !canRegister)"
        :aria-busy="loading ? 'true' : undefined"
        @click="handleClick"
        >{{ buttonText }}</AppButton
      >
    </AppActionFooter>
  </div>
</template>

<script setup lang="ts">
import { useUserStore } from "@/stores/user";
import { useBloodBanksStore } from "@/stores/bloodBanks";
import { ref, reactive, computed, watch, nextTick } from "vue";
import { useAppReview } from "@/composables/useAppReview";
import {
  canSubmit,
  dateInputToDonationDate,
  donationLabel as buildDonationLabel,
  isFutureDay,
  todayInputValue,
} from "~/utils/registerDonation";

const userStore = useUserStore();
const { scheduleReviewPrompt } = useAppReview();
const userName = userStore.userWithMetrics!.name;
const token = userStore.token!;
const lastDonationBloodBankLocationId =
  userStore.lastDonationBloodBankLocationId;
const bloodBanksStore = useBloodBanksStore();
const donationRegistered = ref(false);
const loading = ref(false);
const footerButton = ref<{ $el?: HTMLElement } | null>(null);

definePageMeta({
  pageTransition: {
    name: "slide-top-fast-and-furious",
    mode: "out-in",
  },
});

const bloodBanks = await bloodBanksStore.getBloodBanks(token);
const initialBank =
  bloodBanks.find((bank) => bank.id === lastDonationBloodBankLocationId) ??
  null;
// "Hoje" é lido no uso: a tela pode ficar aberta durante a virada do dia.
const now = ref(new Date());
const today = computed(() => todayInputValue(now.value));
const refreshToday = () => {
  now.value = new Date();
};

const form = reactive({
  bloodBankName: "",
  bloodBanksLocationId: initialBank?.id ?? "",
  date: today.value,
});

const bankText = ref(initialBank?.name ?? "");
const bloodbankNotFound = ref(!bloodBanks.length);

const selectedBank = computed(
  () =>
    bloodBanks.find((bank) => bank.id === form.bloodBanksLocationId) ?? null,
);

const isDateInvalid = computed(() => isFutureDay(form.date, now.value));

const donationLabel = computed(() =>
  buildDonationLabel({
    bankName: selectedBank.value?.name ?? "",
    notFound: bloodbankNotFound.value,
    freeText: form.bloodBankName,
  }),
);

const canRegister = computed(() =>
  canSubmit({
    bankName: selectedBank.value?.name ?? "",
    notFound: bloodbankNotFound.value,
    freeText: form.bloodBankName,
    date: form.date,
    now: now.value,
  }),
);

const buttonText = computed(() => {
  if (loading.value) return "Registrando...";
  return donationRegistered.value ? "Voltar para o início" : "Registrar doação";
});

const handleClick = () => {
  if (donationRegistered.value) {
    navigateTo("/");
    return;
  }
  void submitForm();
};

const submitForm = async () => {
  if (loading.value) return;
  refreshToday();
  loading.value = true;

  try {
    if (!form.date) {
      return HemoMessage({
        type: "error",
        message: "Por favor, informe a data da doação.",
      });
    }

    if (isDateInvalid.value) {
      return HemoMessage({
        type: "error",
        message: "A data da doação não pode ser no futuro.",
      });
    }

    if (!donationLabel.value) {
      return HemoMessage({
        type: "error",
        message: "Por favor, informe o banco de sangue.",
      });
    }

    await userStore.createUserDonation({
      ...(form.bloodBanksLocationId
        ? { bloodBanksLocationId: form.bloodBanksLocationId }
        : {}),
      label: donationLabel.value,
      donationDate: dateInputToDonationDate(form.date),
    });
    donationRegistered.value = true;
    scheduleReviewPrompt();
  } catch (error) {
    let errorMessage =
      "Erro ao registrar doação. Por favor, tente novamente mais tarde.";
    if ((error as any).statusCode === 409) {
      errorMessage = (error as any).data?.message || errorMessage;
    }
    HemoMessage({
      message: errorMessage,
      type: "error",
      duration: 5000,
      grouping: true,
      showClose: true,
    });
  } finally {
    loading.value = false;
  }

  if (donationRegistered.value) {
    await nextTick();
    footerButton.value?.$el?.focus();
  }
};

watch(bloodbankNotFound, (value) => {
  if (value) {
    form.bloodBanksLocationId = "";
    bankText.value = "";
  }
});

watch(
  () => form.bloodBanksLocationId,
  (value) => {
    if (value) {
      bloodbankNotFound.value = false;
    }
  }
);
</script>

<style scoped>
.main {
  position: relative;
  display: flex;
  box-sizing: border-box;
  flex-direction: column;
  align-items: center;
  width: 100%;
  min-height: 100%;
  background: var(--cor-fundo);
}

.content {
  display: flex;
  box-sizing: border-box;
  flex-direction: column;
  gap: var(--e-5);
  width: 100%;
  padding: 0 var(--e-4)
    calc(var(--toque) + var(--e-5) + var(--e-1) + env(safe-area-inset-bottom));
}

.intro {
  display: flex;
  flex-direction: column;
  gap: var(--e-1);
}

.intro p {
  margin: 0;
  color: var(--cor-texto-2);
  font: 400 var(--t-3) / 1.45 var(--fonte-texto);
}

.field {
  display: flex;
  box-sizing: border-box;
  flex-direction: column;
  gap: var(--e-2);
  width: 100%;
}

.field__label {
  color: var(--cor-texto);
  font: 700 var(--t-2) / 1.2 var(--fonte-texto);
}

.text-input {
  box-sizing: border-box;
  width: 100%;
  min-height: var(--toque);
  padding: 0 var(--e-4);
  border: 1.5px solid var(--cor-borda);
  border-radius: var(--raio-campo);
  background: var(--cor-superficie);
  color: var(--cor-texto);
  font: 400 16px / 1.3 var(--fonte-texto);
}

.text-input:focus {
  border-color: var(--cor-foco);
}

.text-input[aria-invalid="true"] {
  border-width: 2px;
  border-color: var(--cor-sangue);
}

.check {
  display: flex;
  align-items: center;
  gap: var(--e-3);
  min-height: var(--toque);
  color: var(--cor-texto);
  font: 400 var(--t-3) / 1.4 var(--fonte-texto);
  cursor: pointer;
}

.check input {
  flex: none;
  width: 22px;
  height: 22px;
  margin: 0;
  accent-color: var(--cor-sangue);
}

.hint {
  margin: 0;
  color: var(--cor-texto-2);
  font: 400 var(--t-2) / 1.4 var(--fonte-texto);
}

.error {
  margin: 0;
  color: var(--cor-sangue-forte);
  font: 700 var(--t-2) / 1.4 var(--fonte-texto);
}

.success {
  display: flex;
  flex: 1 0 auto;
  box-sizing: border-box;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--e-4);
  width: 100%;
  padding: var(--e-6) var(--e-4) calc(var(--toque) + var(--e-5));
  text-align: center;
}

.success img {
  width: 200px;
  height: 200px;
  max-width: 100%;
}

.success p {
  margin: 0;
  color: var(--cor-texto);
  font: 700 var(--t-4) / 1.3 var(--fonte-texto);
}

.footer-button.is-loading:disabled {
  border-color: var(--cor-sangue);
  background: var(--cor-sangue);
  color: var(--cor-sobre-sangue);
  cursor: progress;
}
</style>
