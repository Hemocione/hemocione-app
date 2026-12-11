export interface CalendarDay {
  year: number;
  month: number;
  day: number;
}

export type HomeStatusState =
  | "able-to-donate"
  | "never-donated"
  | "unable-to-donate"
  | "pending-review";

export type HomeDropVariant = "empty" | "full" | "paused";

export interface HomeAction {
  label: string;
  to?: string;
  variant: "primary" | "secondary";
  scrollTo?: string;
}

export interface HomeStatusView {
  state: HomeStatusState;
  tone: "ready" | "neutral";
  drop: HomeDropVariant;
  title: string;
  subtitle: string;
  actions: HomeAction[];
}

const DATE_PREFIX = /^(\d{4})-(\d{2})-(\d{2})/;
const MS_PER_DAY = 86_400_000;
const MONTHS = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];
const TRAILING_EMOJI = /(\s*\p{Extended_Pictographic}️?)+\s*$/u;
const INTERVAL_LABEL =
  /^Última doação há (\d+) (?:dia|dias) - você ainda não pode doar novamente\.$/u;
const NEVER_DONATED_SUBTITLE =
  "Uma doação pode ajudar até 4 pessoas. Veja onde doar.";

const isRealDay = ({ year, month, day }: CalendarDay): boolean => {
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

const toUtcDays = ({ year, month, day }: CalendarDay): number =>
  Date.UTC(year, month - 1, day) / MS_PER_DAY;

export function calendarDay(
  value: string | null | undefined,
): CalendarDay | null {
  if (!value) return null;

  const prefix = DATE_PREFIX.exec(value);
  if (prefix) {
    const day = {
      year: Number(prefix[1]),
      month: Number(prefix[2]),
      day: Number(prefix[3]),
    };
    return isRealDay(day) ? day : null;
  }

  const time = Date.parse(value);
  if (Number.isNaN(time)) return null;
  const date = new Date(time);
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
  };
}

export function daysSince(
  value: string | null | undefined,
  now: Date = new Date(),
): number | null {
  const donation = calendarDay(value);
  if (!donation) return null;

  const today = {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  };
  return Math.max(0, toUtcDays(today) - toUtcDays(donation));
}

export function formatLongDate({ day, month }: CalendarDay): string {
  return `${day} de ${MONTHS[month - 1]}`;
}

export function formatFullDate({ day, month, year }: CalendarDay): string {
  return `${day} de ${MONTHS[month - 1]} de ${year}`;
}

export function stripTrailingEmoji(text: string): string {
  return text.replace(TRAILING_EMOJI, "");
}

export function unseenItemsText(count: number): string {
  return count === 1
    ? "1 item novo para o seu avatar"
    : `${count} itens novos para o seu avatar`;
}

const MISSING_BLOOD_TYPES = new Set(["", "-", "N/A"]);

export function summaryValues(
  metrics:
    | {
        totalDonations?: number | null;
        bloodType?: string | null;
        livesSaved?: number | null;
      }
    | null
    | undefined,
): { donations: string; bloodType: string; lives: string } {
  const bloodType = String(metrics?.bloodType ?? "").trim();
  return {
    donations: String(metrics?.totalDonations ?? 0),
    bloodType: MISSING_BLOOD_TYPES.has(bloodType.toUpperCase())
      ? "Não informado"
      : bloodType,
    lives: String(metrics?.livesSaved ?? 0),
  };
}

export function confirmedLastDonation<
  T extends { donationDate: string; reviewStatus: string },
>(donations: T[]): T | null {
  let latest: T | null = null;
  let latestTime = Number.NEGATIVE_INFINITY;

  for (const donation of donations) {
    if (donation.reviewStatus !== "confirmed") continue;
    const time = Date.parse(donation.donationDate);
    if (Number.isNaN(time) || time <= latestTime) continue;
    latest = donation;
    latestTime = time;
  }

  return latest;
}

export function newestDonation<T extends { donationDate: string }>(
  donations: T[],
): T | null {
  let latest: T | null = null;
  let latestTime = Number.NEGATIVE_INFINITY;

  for (const donation of donations) {
    const time = Date.parse(donation.donationDate);
    if (Number.isNaN(time) || time <= latestTime) continue;
    latest = donation;
    latestTime = time;
  }

  return latest;
}

// Calendar-day comparison: a pending donation on the same day as the confirmed
// one does not hide the normal state.
export function pendingNewerThanConfirmed(
  pendingDate: string | null | undefined,
  confirmedDate: string | null | undefined,
): boolean {
  const pending = calendarDay(pendingDate);
  if (!pending) return false;

  const confirmed = calendarDay(confirmedDate);
  if (!confirmed) return true;

  return toUtcDays(pending) > toUtcDays(confirmed);
}

function ableSubtitle(
  label: string,
  confirmedDonationDate: string | null,
  now: Date,
): string {
  const donation = calendarDay(confirmedDonationDate);
  const days = daysSince(confirmedDonationDate, now);
  if (!donation || days === null) return stripTrailingEmoji(label);
  if (days === 0) return "Sua última doação foi hoje.";
  const unit = days === 1 ? "dia" : "dias";
  return `Sua última doação foi há ${days} ${unit}, em ${formatLongDate(donation)}.`;
}

function unableSubtitle(label: string): string {
  const text = stripTrailingEmoji(label).trim();
  const match = INTERVAL_LABEL.exec(text);
  if (!match) return text;

  const days = Number(match[1]);
  const unit = days === 1 ? "dia" : "dias";
  return `Você doou há ${days} ${unit}. O intervalo entre doações ainda não terminou.`;
}

export function homeStatusView({
  status,
  label,
  confirmedDonationDate,
  pendingDonationDate = null,
  now = new Date(),
}: {
  status: string | undefined;
  label: string;
  confirmedDonationDate: string | null;
  pendingDonationDate?: string | null;
  now?: Date;
}): HomeStatusView {
  const pending = calendarDay(pendingDonationDate);
  const pendingIsNewer = pendingNewerThanConfirmed(
    pendingDonationDate,
    confirmedDonationDate,
  );
  if (pending && pendingIsNewer) {
    const pendingTitle =
      pending.year === now.getFullYear()
        ? `Confirme sua doação de ${formatLongDate(pending)}`
        : `Confirme sua doação de ${formatFullDate(pending)}`;
    return {
      state: "pending-review",
      tone: "neutral",
      drop: "empty",
      title: pendingTitle,
      subtitle:
        "Você fez esta doação? Confirme para ela contar nas suas doações.",
      actions: [
        {
          label: "Ver doação",
          scrollTo: "ultima-doacao",
          variant: "primary",
        },
      ],
    };
  }

  if (status === "able-to-donate") {
    return {
      state: "able-to-donate",
      tone: "ready",
      drop: "full",
      title: "Você já pode doar",
      subtitle: ableSubtitle(label, confirmedDonationDate, now),
      actions: [
        { label: "Onde doar", to: "/where", variant: "primary" },
        {
          label: "Registrar doação",
          to: "/donations/new",
          variant: "secondary",
        },
      ],
    };
  }

  if (status === "never-donated") {
    return {
      state: "never-donated",
      tone: "neutral",
      drop: "empty",
      title: "Faça sua primeira doação",
      subtitle: NEVER_DONATED_SUBTITLE,
      actions: [
        { label: "Onde doar", to: "/where", variant: "primary" },
        {
          label: "Registrar doação",
          to: "/donations/new",
          variant: "secondary",
        },
      ],
    };
  }

  return {
    state: "unable-to-donate",
    tone: "neutral",
    drop: "paused",
    title: "Ainda não pode doar",
    subtitle: unableSubtitle(label),
    actions: [
      {
        label: "Registrar doação",
        to: "/donations/new",
        variant: "secondary",
      },
    ],
  };
}
