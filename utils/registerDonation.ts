export interface BloodBankOption {
  id: string;
  name: string;
  address?: string | null;
}

export interface DonationLabelInput {
  bankName?: string | null;
  notFound: boolean;
  freeText?: string | null;
}

export interface CanSubmitInput extends DonationLabelInput {
  date: string;
  now?: Date;
}

const padTwo = (value: number) => String(value).padStart(2, "0");

const inputDay = (value: string) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const probe = new Date(year, month - 1, day);
  if (
    probe.getFullYear() !== year ||
    probe.getMonth() !== month - 1 ||
    probe.getDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
};

// Compara sem acento e sem diferença de caixa.
export function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

// Busca vazia mostra todos os locais; a busca cobre nome e endereço.
export function filterBloodBanks<T extends BloodBankOption>(
  banks: readonly T[],
  query: string,
): T[] {
  const term = normalizeText(query);
  if (!term) return [...banks];

  return banks.filter((bank) => {
    return (
      normalizeText(bank.name).includes(term) ||
      normalizeText(bank.address ?? "").includes(term)
    );
  });
}

// O id só vale enquanto o texto for exatamente o nome do banco escolhido.
// O id nunca é procurado pelo nome: dois bancos homônimos não se confundem.
export function reconcileBankSelection<T extends BloodBankOption>(
  banks: readonly T[],
  selectedId: string,
  text: string,
): string {
  if (!selectedId) return "";

  const selected = banks.find((bank) => bank.id === selectedId);
  if (!selected) return "";
  return text === selected.name ? selectedId : "";
}

export interface BankPickerHintInput {
  bankId?: string | null;
  text?: string | null;
  notFound: boolean;
}

// A dica pede escolha na lista enquanto houver texto digitado sem local escolhido.
export function showsBankPickerHint({
  bankId,
  text,
  notFound,
}: BankPickerHintInput): boolean {
  if (notFound) return false;
  if (!(text ?? "").trim()) return false;
  return !bankId;
}

export function donationLabel({
  bankName,
  notFound,
  freeText,
}: DonationLabelInput): string | null {
  const name = (notFound ? (freeText ?? "") : (bankName ?? "")).trim();
  return name ? `Doação para ${name}` : null;
}

// Dia do calendário local, no formato de <input type="date">.
export function todayInputValue(now: Date = new Date()): string {
  return `${now.getFullYear()}-${padTwo(now.getMonth() + 1)}-${padTwo(
    now.getDate(),
  )}`;
}

// Um valor fora do formato não conta como dia futuro.
export function isFutureDay(value: string, now: Date = new Date()): boolean {
  const day = inputDay(value);
  if (!day) return false;

  const today = {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  };
  if (day.year !== today.year) return day.year > today.year;
  if (day.month !== today.month) return day.month > today.month;
  return day.day > today.day;
}

// O instante enviado é o mesmo dia às 12h locais, em ISO.
export function dateInputToDonationDate(value: string): string {
  const day = inputDay(value);
  if (!day) return "";
  return new Date(day.year, day.month - 1, day.day, 12).toISOString();
}

export function canSubmit({
  date,
  now = new Date(),
  ...label
}: CanSubmitInput): boolean {
  if (!date) return false;
  if (!inputDay(date)) return false;
  if (isFutureDay(date, now)) return false;
  return donationLabel(label) !== null;
}
