import { calendarDay } from "~/utils/homeStatus";

export interface SummaryDonation {
  donationDate: string;
  reviewStatus: string;
}

export interface AccountSummaryData {
  bloodType?: string | null;
  totalDonations?: number | null;
  donations?: SummaryDonation[] | null;
}

export const oldestConfirmedYear = (
  donations?: SummaryDonation[] | null,
): number | null => {
  let oldest: number | null = null;

  for (const donation of donations ?? []) {
    if (donation.reviewStatus !== "confirmed") continue;
    const day = calendarDay(donation.donationDate);
    if (!day) continue;
    if (oldest === null || day.year < oldest) oldest = day.year;
  }

  return oldest;
};

export const accountSummaryLine = ({
  bloodType,
  totalDonations,
  donations,
}: AccountSummaryData): string => {
  const type =
    bloodType && bloodType !== "-" ? `Tipo ${bloodType}` : "Tipo não informado";
  const total = Math.max(0, Math.trunc(totalDonations ?? 0));

  if (total === 0) return type;

  const count = total === 1 ? "1 doação" : `${total} doações`;
  const year = oldestConfirmedYear(donations);
  return year === null ? `${type} · ${count}` : `${type} · ${count} desde ${year}`;
};

export interface AccountFormValues {
  givenName?: string | null;
  surName?: string | null;
  email?: string | null;
  document?: string | null;
  phone?: string | null;
  address_postalCode?: string | null;
  address_state?: string | null;
  address_city?: string | null;
}

export const hasValidEmail = (email: string): boolean =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

export const invalidReason = (form: AccountFormValues): string => {
  if (!form.givenName) return "Falta preencher o nome";
  if (!form.surName) return "Falta preencher o sobrenome";
  if (!form.email) return "Falta preencher o e-mail";
  if (!form.document) return "Falta preencher o CPF";
  if (!form.phone) return "Falta preencher o telefone";
  if (form.document.length !== 11) return "CPF precisa ter 11 dígitos";
  if (form.phone.length !== 11) return "Telefone precisa ter 11 dígitos";
  if (!hasValidEmail(form.email)) return "E-mail inválido";
  if (!form.address_postalCode || !form.address_state || !form.address_city) {
    return "Informe CEP, estado e cidade";
  }
  return "";
};
