import type { Achievement } from "~/stores/avatar";
import type { Donation, ReviewStatus } from "~/stores/user";
import { calendarDay, type CalendarDay } from "~/utils/homeStatus";

export interface HistoryDonationItem {
  type: "donation";
  donation: Donation;
  day: CalendarDay;
}

export interface HistoryAchievementItem {
  type: "achievement";
  achievement: Achievement;
  day: CalendarDay;
}

export type HistoryItem = HistoryDonationItem | HistoryAchievementItem;

export interface DonationYearGroup {
  year: number;
  confirmedCount: number;
  items: HistoryItem[];
}

export interface DonationChipView {
  label: string;
  variant: "ready" | "accent";
}

const MONTHS_SHORT = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];

const dayKey = ({ year, month, day }: CalendarDay): number =>
  Date.UTC(year, month - 1, day);

// Achievements carry a real instant, so they keep the device time zone.
const localDay = (value: string): CalendarDay | null => {
  const time = Date.parse(value);
  if (Number.isNaN(time)) return null;
  const date = new Date(time);
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
  };
};

export function donationChip(status: ReviewStatus): DonationChipView | null {
  if (status === "confirmed") {
    return { label: "Confirmada", variant: "ready" };
  }
  if (status === "pending") {
    return { label: "Aguardando confirmação", variant: "accent" };
  }
  return null;
}

export function dateBlock(day: CalendarDay): { day: string; month: string } {
  return {
    day: String(day.day).padStart(2, "0"),
    month: MONTHS_SHORT[day.month - 1],
  };
}

export function yearCountLabel(count: number): string {
  if (count <= 0) return "";
  return count === 1 ? "1 doação" : `${count} doações`;
}

export function pendingNoticeText(count: number): string {
  return count === 1
    ? "1 doação aguarda sua confirmação"
    : `${count} doações aguardam sua confirmação`;
}

export function historyClosingText(count: number): string {
  if (count <= 0) return "";
  const donations = count === 1 ? "doação" : "doações";
  return `Parabéns! Você já realizou ${count} ${donations} de sangue e salvou até ${count * 4} vidas. Continue doando e ajudando a salvar vidas`;
}

export function groupDonationsByYear({
  donations,
  achievements,
}: {
  donations: Donation[];
  achievements: Achievement[];
}): DonationYearGroup[] {
  const groups = new Map<number, DonationYearGroup>();
  const arrival = new Map<HistoryItem, number>();
  let sequence = 0;

  const groupFor = (year: number): DonationYearGroup => {
    let group = groups.get(year);
    if (!group) {
      group = { year, confirmedCount: 0, items: [] };
      groups.set(year, group);
    }
    return group;
  };

  for (const donation of donations) {
    if (
      donation.reviewStatus !== "confirmed" &&
      donation.reviewStatus !== "pending"
    ) {
      continue;
    }
    const day = calendarDay(donation.donationDate);
    if (!day) continue;
    const group = groupFor(day.year);
    const item: HistoryDonationItem = { type: "donation", donation, day };
    arrival.set(item, sequence);
    sequence += 1;
    group.items.push(item);
    if (donation.reviewStatus === "confirmed") {
      group.confirmedCount += 1;
    }
  }

  for (const achievement of achievements) {
    if (!achievement.unlocked || !achievement.unlockedAt) continue;
    const day = localDay(achievement.unlockedAt);
    if (!day) continue;
    const group = groupFor(day.year);
    const item: HistoryAchievementItem = {
      type: "achievement",
      achievement,
      day,
    };
    arrival.set(item, sequence);
    sequence += 1;
    group.items.push(item);
  }

  const result = [...groups.values()];
  result.sort((a, b) => b.year - a.year);

  for (const group of result) {
    group.items.sort((a, b) => {
      const byDay = dayKey(b.day) - dayKey(a.day);
      if (byDay !== 0) return byDay;
      // On the same calendar day the achievement goes above the donation that
      // likely unlocked it; otherwise the arrival order stays untouched.
      if (a.type !== b.type) return a.type === "achievement" ? -1 : 1;
      return (arrival.get(a) ?? 0) - (arrival.get(b) ?? 0);
    });
  }

  return result;
}
