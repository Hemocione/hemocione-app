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
