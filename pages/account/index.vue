<template>
  <div class="main">
    <div class="account-content">
      <h1 class="account-title">Minha conta</h1>
      <AccountSummary v-bind="summary" />
      <ElForm :model="form" class="account-form" label-position="top" size="large">
        <section class="account-section" aria-labelledby="account-personal-title">
          <h2 id="account-personal-title" class="account-section__title">Dados pessoais</h2>
          <div class="account-section__fields">
            <ElFormItem :show-message="false" class="item" prop="givenName" required>
              <template #label>Nome<span class="sr-only"> (obrigatório)</span></template>
              <ElInput v-model="form.givenName" placeholder="Nome" />
            </ElFormItem>
            <ElFormItem :show-message="false" class="item" prop="surName" required>
              <template #label>Sobrenome<span class="sr-only"> (obrigatório)</span></template>
              <ElInput v-model="form.surName" placeholder="Sobrenome" />
            </ElFormItem>
            <ElFormItem :show-message="false" class="item" prop="email" required>
              <template #label>Email<span class="sr-only"> (obrigatório)</span></template>
              <ElInput v-model="form.email" placeholder="Email" />
            </ElFormItem>
            <ElFormItem :show-message="false" class="item" prop="document" required>
              <template #label>CPF<span class="sr-only"> (obrigatório)</span></template>
              <CommonMaskedInput mask="###.###.###-##" v-model="form.document" placeholder="123.456.789-10" />
            </ElFormItem>
            <div class="two-columns">
              <ElFormItem :show-message="false" class="item" label="Gênero" prop="gender" required>
                <ElSelect v-model="form.gender" placeholder="Gênero" popper-class="account-select-popper">
                  <ElOption label="Masculino" value="M" />
                  <ElOption label="Feminino" value="F" />
                  <ElOption label="Prefiro não informar" value="O" />
                </ElSelect>
              </ElFormItem>
              <ElFormItem :show-message="false" class="item" label="Data de nascimento" prop="birthDate" required>
                <ElDatePicker
                  v-model="form.birthDate"
                  type="date"
                  format="DD/MM/YYYY"
                  popper-class="account-select-popper"
                />
              </ElFormItem>
            </div>
            <ElFormItem :show-message="false" class="item" prop="phone" required>
              <template #label>Telefone<span class="sr-only"> (obrigatório)</span></template>
              <CommonMaskedInput mask="(##) #####-####" v-model="form.phone" placeholder="(21) 99999-9999" />
            </ElFormItem>
          </div>
        </section>

        <section class="account-section" aria-labelledby="account-blood-title">
          <h2 id="account-blood-title" class="account-section__title">Tipo sanguíneo</h2>
          <div class="account-section__fields">
            <ElFormItem :show-message="false" class="item" prop="bloodType">
              <AccountBloodTypeSelector v-model="form.bloodType" />
              <label class="account-check">
                <input type="checkbox" v-model="unknownBloodType" />
                <span>Não sei meu tipo sanguíneo</span>
              </label>
            </ElFormItem>
          </div>
        </section>

        <section class="account-section" aria-labelledby="account-address-title">
          <h2 id="account-address-title" class="account-section__title">Endereço</h2>
          <div class="account-section__fields">
            <div class="two-columns">
              <ElFormItem :show-message="false" class="item" prop="address_postalCode" required>
                <template #label>CEP<span class="sr-only"> (obrigatório)</span></template>
                <CommonMaskedInput mask="#####-###" v-model="form.address_postalCode" placeholder="CEP" />
              </ElFormItem>
              <ElFormItem :show-message="false" class="item" prop="address_state" required>
                <template #label>Estado<span class="sr-only"> (obrigatório)</span></template>
                <ElSelect
                  v-model="form.address_state"
                  placeholder="Estado"
                  popper-class="account-select-popper"
                  :disabled="loadingCepChange"
                  :loading="loadingCepChange"
                  required
                >
                  <ElOption
                    v-for="state in states"
                    :key="state.value"
                    :label="state.label"
                    :value="state.value"
                  />
                </ElSelect>
              </ElFormItem>
            </div>
            <div class="two-columns">
              <ElFormItem :show-message="false" class="item" prop="address_city" required>
                <template #label>Cidade<span class="sr-only"> (obrigatório)</span></template>
                <ElSelect
                  v-model="form.address_city"
                  placeholder="Cidade"
                  popper-class="account-select-popper"
                  :disabled="searchingCities || !form.address_state || !cities?.length || loadingCepChange"
                  :loading="searchingCities || loadingCepChange"
                  required
                >
                  <ElOption
                    v-for="city in cities"
                    :key="city"
                    :label="city"
                    :value="city"
                  />
                </ElSelect>
              </ElFormItem>
              <ElFormItem :show-message="false" class="item" label="Bairro" prop="address_neighborhood" required>
                <ElInput v-model="form.address_neighborhood" placeholder="Bairro" />
              </ElFormItem>
            </div>
            <div class="two-columns">
              <ElFormItem :show-message="false" class="item" label="Rua" prop="address_street" required>
                <ElInput v-model="form.address_street" placeholder="Rua" :disabled="loadingCepChange" />
              </ElFormItem>
              <ElFormItem :show-message="false" class="item" label="Número" prop="address_number" required>
                <ElInput v-model="form.address_number" placeholder="Número" />
              </ElFormItem>
            </div>
            <ElFormItem :show-message="false" class="item" label="Complemento" prop="address_complement">
              <ElInput v-model="form.address_complement" placeholder="Complemento" />
            </ElFormItem>
          </div>
        </section>
      </ElForm>
      <p v-if="disabledReason" id="account-reason" class="account-reason">
        {{ disabledReason }}
      </p>
    </div>
    <AppActionFooter>
      <AppButton
        class="footer-button"
        :class="{ 'is-loading': loading }"
        :disabled="invalidChanges || loading"
        :aria-busy="loading ? 'true' : undefined"
        :aria-describedby="disabledReason ? 'account-reason' : undefined"
        @click="handleClick"
        >{{ loading ? "Salvando..." : "Salvar alterações" }}</AppButton
      >
    </AppActionFooter>
  </div>
</template>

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

.account-content {
  display: flex;
  box-sizing: border-box;
  flex-direction: column;
  gap: var(--e-5);
  width: 100%;
  max-width: 640px;
  padding: var(--e-3) var(--e-4)
    calc(var(--toque) + var(--e-5) + var(--e-1) + env(safe-area-inset-bottom));
}

.account-title {
  margin: 0;
  color: var(--cor-texto);
  font: 700 var(--t-4) / 1.2 var(--fonte-marca);
}

.account-reason {
  margin: 0;
  color: var(--cor-texto-2);
  font: 400 var(--t-2) / 1.4 var(--fonte-texto);
}

.account-form {
  --el-color-primary: var(--cor-sangue);
  --el-color-danger: var(--cor-sangue);
  --el-color-error: var(--cor-sangue);
  --el-text-color-regular: var(--cor-texto);
  --el-text-color-placeholder: var(--cor-texto-2);
  --el-text-color-secondary: var(--cor-texto-2);
  --el-border-color: var(--cor-borda);
  --el-border-color-hover: var(--cor-foco);
  --el-border-color-light: var(--cor-borda);
  --el-fill-color-blank: var(--cor-superficie);
  --el-disabled-bg-color: var(--cor-superficie-2);
  --el-disabled-text-color: var(--cor-texto-2);
  --el-disabled-border-color: var(--cor-borda);
  --el-border-radius-base: var(--raio-campo);

  display: flex;
  box-sizing: border-box;
  flex-direction: column;
  gap: var(--e-5);
  width: 100%;
}

.account-section {
  display: flex;
  box-sizing: border-box;
  flex-direction: column;
  gap: var(--e-4);
  width: 100%;
  padding: var(--e-4);
  border: 1px solid var(--cor-borda);
  border-radius: var(--raio-bloco);
  background: var(--cor-superficie);
}

.account-section__title {
  margin: 0;
  color: var(--cor-texto);
  font: 700 var(--t-3) / 1.3 var(--fonte-texto);
}

.account-section__fields {
  display: flex;
  box-sizing: border-box;
  flex-direction: column;
  gap: var(--e-4);
  width: 100%;
}

.two-columns {
  display: grid;
  align-items: end;
  grid-template-columns: 1fr 1fr;
  gap: var(--e-2);
  width: 100%;
}

.account-check {
  display: flex;
  box-sizing: border-box;
  align-items: center;
  gap: var(--e-3);
  min-height: var(--toque);
  color: var(--cor-texto);
  font: 400 var(--t-3) / 1.4 var(--fonte-texto);
  cursor: pointer;
}

.account-check input {
  flex: none;
  width: 22px;
  height: 22px;
  margin: 0;
  accent-color: var(--cor-sangue);
}

.item {
  width: 100%;
  margin-bottom: 0;
}

.item:deep(.el-form-item__label) {
  margin-bottom: var(--e-2) !important;
  color: var(--cor-texto);
  font: 700 var(--t-2) / 1.3 var(--fonte-texto);
}

.account-form :deep(.el-input__wrapper),
.account-form :deep(.el-select__wrapper) {
  min-height: var(--toque);
  padding: 0 var(--e-4);
  border-radius: var(--raio-campo);
  background: var(--cor-superficie);
  box-shadow: 0 0 0 1.5px var(--cor-borda) inset;
}

.account-form :deep(.el-input__wrapper.is-focus),
.account-form :deep(.el-select__wrapper.is-focused) {
  box-shadow: 0 0 0 2px var(--cor-foco) inset;
}

.account-form :deep(.el-input.is-disabled .el-input__wrapper),
.account-form :deep(.el-select.is-disabled .el-select__wrapper) {
  background: var(--cor-superficie-2);
  box-shadow: 0 0 0 1.5px var(--cor-borda) inset;
}

.account-form :deep(.el-input__inner) {
  height: calc(var(--toque) - 3px);
  color: var(--cor-texto);
  font-size: 16px;
}

.account-form :deep(.el-select__wrapper) {
  color: var(--cor-texto);
}

.account-form :deep(.el-select__placeholder) {
  color: var(--cor-texto-2);
}

.account-form :deep(.el-select),
.account-form :deep(.el-date-editor.el-input) {
  width: 100%;
}

.account-form :deep(.el-date-editor.el-input) {
  height: auto;
}

.account-form :deep(.masked-input) {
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

.account-form :deep(.masked-input)::placeholder {
  color: var(--cor-texto-2);
}

.account-form :deep(.masked-input):focus {
  border-color: var(--cor-foco);
}

.account-form :deep(.masked-input):disabled {
  background: var(--cor-superficie-2);
  color: var(--cor-texto-2);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}

:global(.account-select-popper) {
  --el-bg-color-overlay: var(--cor-superficie);
  --el-border-color-light: var(--cor-borda);
  --el-text-color-regular: var(--cor-texto);
  --el-color-primary: var(--cor-sangue);
  border: 1px solid var(--cor-borda);
  border-radius: var(--raio-campo);
}

:global(.account-select-popper .el-select-dropdown__item) {
  min-height: 44px;
  color: var(--cor-texto);
  font: 400 var(--t-3) / 1.3 var(--fonte-texto);
}

:global(.account-select-popper .el-select-dropdown__item.is-selected) {
  color: var(--cor-sangue);
  font-weight: 700;
}

:global(.account-select-popper .el-select-dropdown__item.is-hovering) {
  background: var(--cor-superficie-2);
}

:global(.account-select-popper .el-date-table td.available:hover) {
  color: var(--cor-sangue);
}

:global(.account-select-popper .el-date-table td.current:not(.disabled) .el-date-table-cell__text) {
  background: var(--cor-sangue);
  color: var(--cor-sobre-sangue);
}

@media (max-width: 359.98px) {
  .two-columns {
    grid-template-columns: 1fr;
  }
}

.footer-button.is-loading:disabled {
  border-color: var(--cor-sangue);
  background: var(--cor-sangue);
  color: var(--cor-sobre-sangue);
  cursor: progress;
}
</style>

<script setup lang="ts">
import { cloneDeep } from "lodash";
import { useUserStore, type UserUpdate } from "@/stores/user";
import { useAvatarStore } from "@/stores/avatar";
import { hasValidEmail, invalidReason } from "~/utils/accountSummary";

definePageMeta({
  bottomBar: true,
  pageTransition: {
    name: "slide-left-fast-and-furious",
    mode: "out-in",
  },
});

const userStore = useUserStore();
const userCopy = cloneDeep(userStore.user)!;
const addressCopy = userCopy?.addresses?.[0];

const summary = computed(() => {
  const metrics = userStore.userWithMetrics;
  return {
    givenName: metrics?.givenName ?? "",
    surName: metrics?.surName ?? "",
    bloodType: metrics?.bloodType ?? "",
    donations: metrics?.donations ?? [],
    totalDonations: metrics?.totalDonations ?? 0,
  };
});

const phoneNoCountryCode = userCopy?.phone?.replace("+55", "");

const cities = ref<string[]>([]);
onMounted(async () => {
  if (!form.address_state) {
    return;
  }

  if (form.address_state) {
    cities.value = await getCidadesFromEstado(form.address_state);
  }
});

const form = reactive({
  id: userCopy.id,
  givenName: userCopy.givenName,
  surName: userCopy.surName,
  email: userCopy.email,
  document: userCopy.document || "",
  gender: userCopy.gender,
  birthDate: new Date(userCopy.birthDate || ""),
  bloodType: userCopy.bloodType,
  phone: phoneNoCountryCode || "",
  address_postalCode: addressCopy?.postalCode || "",
  address_state: addressCopy?.state,
  address_city: addressCopy?.city,
  address_neighborhood: addressCopy?.neighborhood,
  address_street: addressCopy?.street,
  address_number: addressCopy?.number,
  address_complement: addressCopy?.complement,
});

let persistedStateHash = encodeBase64(form)

const validAddress = computed(() => {
  return (
    form.address_postalCode &&
    form.address_state &&
    form.address_city
  );
});

const getUserUpdatePayload = (): UserUpdate => {
  const userTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  // Converte a data para o início do dia no fuso do usuário
  const birthDate = form.birthDate
    ? new Date(
        new Date(form.birthDate).toLocaleString("en-US", { timeZone: userTimezone })
      )
    : null;

  return {
    ...form,
    email: form.email.trim().toLowerCase(),
    phone: `+55${form.phone}`,
    birthDate: birthDate?.toISOString() || userCopy.birthDate, // this is a brazilian "date" - we should handle the timezone here as well and store the correct day (AKA we should store the start of the brazilian day or the user's timezone)
   ...(validAddress.value ? { addresses: [{
      id: addressCopy?.id || undefined,
      userId: addressCopy?.userId || userCopy.id,
      postalCode: form.address_postalCode,
      state: form.address_state,
      city: form.address_city,
      neighborhood: form.address_neighborhood,
      street: form.address_street,
      number: form.address_number,
      complement: form.address_complement
    }] } : {}),
  };
};

const loading = ref(false);

const requiredFields: (keyof typeof form)[] = [
  "givenName",
  "surName",
  "email",
  "document",
  "phone"
];

const documentCorrectLength = computed(() => form.document.length === 11);
const phoneCorrectLength = computed(() => form.phone.length === 11);
const isValidEmail = computed(() => hasValidEmail(form.email));

const invalidChanges = computed(() => {
  return persistedStateHash === encodeBase64(form) || !validAddress.value || requiredFields.some(field => !form[field]) || !documentCorrectLength.value || !phoneCorrectLength.value || !isValidEmail.value;
});

const disabledReason = computed(() => invalidReason(form));

const handleClick = async () => {
  if (loading.value) return;
  loading.value = true;
  const attemptHash = encodeBase64(form);
  try {
    await userStore.updateUser(getUserUpdatePayload());
    persistedStateHash = attemptHash;
    HemoMessage({
      type: 'success',
      message: "Alterações salvas com sucesso."
    })
    nextTick(async () => {
      const avatarStore = useAvatarStore();
      avatarStore.invalidateCache();
      await navigateTo("/") // go to home after successfull update
    });
  } catch (error) {
    HemoMessage({
      type: 'error',
      message: "Erro ao salvar alterações."
    })
  } finally {
    loading.value = false;
  }
};

const states = getEstadosListWithLabel();

const unknownBloodType = ref(userStore.user?.bloodType === "-");

const loadingCepChange = ref(false);
const debouncedHandleCepChange = useDebounceFn(async (cep: string) => {
  try {
    if (cep.length !== 8) {
      throw new Error("CEP inválido");
    }
    const data = await getCepData(cep);
    form.address_state = data.state ?? form.address_state;
    form.address_city = data.city ?? form.address_city;
    form.address_neighborhood = data.neighborhood ?? form.address_neighborhood;
    form.address_street = data.street ?? form.address_street;
  } catch (error) {
    // do nothing
  }
  loadingCepChange.value = false;
}, 300);

const searchingCities = ref(false);
const debouncedSearchCities = useDebounceFn(async (state: string) => {
  const currentSelectedCity = form.address_city;
  try {
    cities.value = await getCidadesFromEstado(state);
    if (cities.value.length === 1) {
      form.address_city = cities.value[0];
    }

    if (currentSelectedCity && !cities.value.includes(currentSelectedCity)) {
      form.address_city = "";
    }
  } catch (error) {
    // do nothing
  }
  searchingCities.value = false;
}, 300);

watch(() => form.address_postalCode, (newVal) => {
  loadingCepChange.value = true;
  debouncedHandleCepChange(newVal);
});

watch(() => form.address_state, (newVal) => {
  if (!newVal) {
    return;
  }
  searchingCities.value = true;
  debouncedSearchCities(newVal);
});
 

watch(() => form.bloodType, (newVal) => {
  if (unknownBloodType.value && newVal !== "-") {
    unknownBloodType.value = false;
  }
});

watch(() => unknownBloodType.value, (newVal) => {
  if (newVal) {
    form.bloodType = "-";
  }
});
</script>
