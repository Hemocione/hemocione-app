<template>
  <div class="donation-card" @click="goToDonation">
    <div class="donation-card-content">
      <div class="donation-provider-logo">
        <img :src="logoSrc" />
      </div>
      <div class="donation-info">
        <span class="donation-date">{{ readableSimpleDate }}</span>
        <span class="donation-label">
          {{ props.donation.label }}
        </span>
      </div>
      <!-- TODO: uncomment when donation has a detail page -->
      <ElIcon :size="20">
        <ElIconArrowRightBold />
      </ElIcon>
    </div>
    <!-- any click in the footers should prevent the whole click-->
    <DonationCardRejectedReviewFooter
      v-if="donation.reviewStatus === 'rejected'"
    />
    <DonationCardPendingReviewFooter
      v-else-if="donation.reviewStatus === 'pending'"
      @confirm="handleDonationConfirmation"
      @cancel="handleDonationCancel"
      :loading="updatingDonationStatus"
    />
  </div>
</template>

<style scoped>
.donation-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  border: 1px solid var(--cor-borda);
  border-radius: var(--raio-bloco);
  padding: var(--e-4);
  width: 100%;
  background: var(--cor-superficie);
  gap: var(--e-4);
  transition: height 0.3s;
}

.donation-card-content {
  display: flex;
  align-items: center;
  gap: var(--e-3);
  flex-grow: 1;
  width: 100%;
}

.donation-date {
  font-size: var(--t-1);
  color: var(--cor-texto-2);
}

.donation-info {
  display: flex;
  flex-grow: 1;
  flex-direction: column;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
  height: 100%;
  gap: var(--e-2);
}

.donation-label {
  font-size: var(--t-2);
  overflow: hidden;
  max-lines: 2;
  text-overflow: ellipsis;
  max-width: 100%;
  color: var(--cor-texto);
}

.donation-provider-logo {
  padding: 10px;
  border-radius: var(--raio-pilula);
  display: flex;
  justify-content: center;
  align-items: center;
  height: 45px;
  aspect-ratio: 1;
  background-color: var(--cor-superficie-2);
}

.donation-provider-logo img {
  aspect-ratio: 1;
  width: 100%;
}
</style>

<script setup lang="ts">
import { useUserStore } from "@/stores/user";
import { useAppReview } from "@/composables/useAppReview";
const userStore = useUserStore();
const { scheduleReviewPrompt } = useAppReview();

const props = defineProps<{
  donation: Donation;
}>();

const logoSrc =
  props.donation.donationProvider?.logo || "/icons/syringe-provider.svg";
const readableSimpleDate = computed(() => {
  const date = new Date(Date.parse(String(props.donation.donationDate)));
  return getMinorDate(date);
});

const updatingDonationStatus = ref(false);

const handleDonationConfirmation = async () => {
  updatingDonationStatus.value = true;
  try {
    await userStore.reviewDonation(props.donation, "confirmed");
    scheduleReviewPrompt();
  } catch (error) {
    HemoNotification({
      type: "error",
      message:
        "Erro ao confirmar a doação - por favor, tente novamente mais tarde.",
    });
  }
  updatingDonationStatus.value = false;
};

const handleDonationCancel = async () => {
  updatingDonationStatus.value = true;
  try {
    await userStore.reviewDonation(props.donation, "rejected");
  } catch (error) {
    HemoNotification({
      type: "error",
      message:
        "Erro ao cancelar a doação - por favor, tente novamente mais tarde.",
    });
  }
  updatingDonationStatus.value = false;
};

const goToDonation = () => {
  navigateTo(`/donations/mine/${props.donation.id}`);
};
</script>
