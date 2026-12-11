import { describe, expect, it } from "vitest";

// The grouping rules mix calendar days (donations) with device-local instants
// (achievements), so the zone is pinned before any Date is built.
process.env.TZ = "America/Sao_Paulo";

import type { Achievement } from "~/stores/avatar";
import type { Donation } from "~/stores/user";
import {
  dateBlock,
  donationChip,
  groupDonationsByYear,
  historyClosingText,
  pendingNoticeText,
  yearCountLabel,
  type HistoryDonationItem,
} from "~/utils/donationHistory";

const donation = (overrides: Partial<Donation> = {}): Donation => ({
  id: 1,
  label: "Hemocentro Central",
  donationDate: "2025-05-12T15:00:00.000Z",
  donationProvider: null,
  reviewStatus: "confirmed",
  bloodBanksLocationId: null,
  reviewedAt: null,
  metadata: null,
  isVirtual: false,
  ...overrides,
});

const achievement = (overrides: Partial<Achievement> = {}): Achievement => ({
  id: 1,
  key: "primeira-doacao",
  name: "Primeira doação",
  description: "Conquista de teste.",
  unlocked: true,
  unlockedAt: "2025-05-12T15:00:00.000Z",
  progress: null,
  rewardItem: null,
  ...overrides,
});

const group = (donations: Donation[], achievements: Achievement[] = []) =>
  groupDonationsByYear({ donations, achievements });

const typesOf = (items: ReturnType<typeof group>[number]["items"]) =>
  items.map((item) => item.type);

const donationIds = (items: ReturnType<typeof group>[number]["items"]) =>
  items
    .filter((item): item is HistoryDonationItem => item.type === "donation")
    .map((item) => item.donation.id);

describe("fuso do teste", () => {
  it("roda em America/Sao_Paulo (UTC-3, sem horário de verão)", () => {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const offset = new Date(2026, 11, 1).getTimezoneOffset();
    console.info(`fuso do teste: ${zone}, deslocamento ${offset} min`);
    expect(zone).toBe("America/Sao_Paulo");
    expect(offset).toBe(180);
  });
});

describe("groupDonationsByYear", () => {
  it.each([
    "2024-12-01",
    "2024-12-01T15:00:00.000Z",
    "2024-12-01T00:00:00.000Z",
  ])("agrupa %s no dia 1 de dezembro de 2024", (donationDate) => {
    const groups = group([donation({ donationDate })]);
    expect(groups).toHaveLength(1);
    expect(groups[0].year).toBe(2024);
    expect(groups[0].items[0].day).toEqual({ year: 2024, month: 12, day: 1 });
  });

  it("põe 1º de janeiro gravado à meia-noite UTC no ano certo do calendário", () => {
    const groups = group([
      donation({ donationDate: "2025-01-01T00:00:00.000Z" }),
    ]);
    expect(groups[0].year).toBe(2025);
    expect(groups[0].items[0].day).toEqual({ year: 2025, month: 1, day: 1 });
  });

  it("ordena os anos e os itens do ano por dia decrescente", () => {
    const groups = group([
      donation({ id: 1, donationDate: "2023-12-01T15:00:00.000Z" }),
      donation({ id: 2, donationDate: "2025-03-10T15:00:00.000Z" }),
      donation({ id: 3, donationDate: "2024-07-20T15:00:00.000Z" }),
      donation({ id: 4, donationDate: "2025-09-02T15:00:00.000Z" }),
    ]);
    expect(groups.map((item) => item.year)).toEqual([2025, 2024, 2023]);
    expect(donationIds(groups[0].items)).toEqual([4, 2]);
  });

  it("conta só as confirmadas, mas lista confirmadas e pendentes", () => {
    const groups = group([
      donation({ id: 1, donationDate: "2025-08-12T15:00:00.000Z" }),
      donation({
        id: 2,
        donationDate: "2025-12-03T15:00:00.000Z",
        reviewStatus: "pending",
      }),
    ]);
    expect(groups[0].confirmedCount).toBe(1);
    expect(groups[0].items).toHaveLength(2);
  });

  it("deixa a doação recusada fora da lista", () => {
    const groups = group([
      donation({ id: 1, donationDate: "2025-08-12T15:00:00.000Z" }),
      donation({
        id: 2,
        donationDate: "2025-09-03T15:00:00.000Z",
        reviewStatus: "rejected",
      }),
    ]);
    expect(donationIds(groups[0].items)).toEqual([1]);
    expect(groups[0].confirmedCount).toBe(1);
  });

  it("intercala a conquista pela própria data", () => {
    const groups = group(
      [
        donation({ id: 1, donationDate: "2025-03-01T15:00:00.000Z" }),
        donation({ id: 2, donationDate: "2025-01-01T15:00:00.000Z" }),
      ],
      [achievement({ id: 9, unlockedAt: "2025-06-01T15:00:00.000Z" })],
    );
    expect(typesOf(groups[0].items)).toEqual([
      "achievement",
      "donation",
      "donation",
    ]);
  });

  it("mantém em 2026 a conquista de 31/12 às 22:30 em São Paulo", () => {
    const groups = group(
      [],
      [achievement({ unlockedAt: "2027-01-01T01:30:00.000Z" })],
    );
    expect(groups[0].year).toBe(2026);
    expect(groups[0].items[0].day).toEqual({
      year: 2026,
      month: 12,
      day: 31,
    });
  });

  it("no mesmo dia, a conquista fica acima da doação", () => {
    const groups = group(
      [donation({ donationDate: "2025-05-12T15:00:00.000Z" })],
      [achievement({ unlockedAt: "2025-05-12T18:00:00.000Z" })],
    );
    expect(typesOf(groups[0].items)).toEqual([
      "achievement",
      "donation",
    ]);
  });

  it("no mesmo dia, duas doações mantêm a ordem de chegada", () => {
    const groups = group([
      donation({ id: 12, donationDate: "2025-05-12T15:00:00.000Z" }),
      donation({ id: 11, donationDate: "2025-05-12T15:00:00.000Z" }),
    ]);
    expect(donationIds(groups[0].items)).toEqual([12, 11]);
  });

  it("ignora conquista bloqueada ou sem data de desbloqueio", () => {
    const groups = group(
      [donation({ donationDate: "2025-05-12T15:00:00.000Z" })],
      [
        achievement({ id: 1, unlocked: false, unlockedAt: "2025-06-01T15:00:00.000Z" }),
        achievement({ id: 2, unlocked: true, unlockedAt: null }),
      ],
    );
    expect(typesOf(groups[0].items)).toEqual(["donation"]);
  });
});

describe("donationChip", () => {
  it("rotula confirmada com a variante ready", () => {
    expect(donationChip("confirmed")).toEqual({
      label: "Confirmada",
      variant: "ready",
    });
  });

  it("rotula pendente com a variante accent", () => {
    expect(donationChip("pending")).toEqual({
      label: "Aguardando confirmação",
      variant: "accent",
    });
  });

  it("não cria chip para recusada, que fica fora da lista", () => {
    expect(donationChip("rejected")).toBeNull();
  });
});

describe("dateBlock", () => {
  it("devolve o dia com dois dígitos e o mês abreviado em minúsculas", () => {
    expect(dateBlock({ year: 2026, month: 8, day: 12 })).toEqual({
      day: "12",
      month: "ago",
    });
    expect(dateBlock({ year: 2026, month: 5, day: 3 })).toEqual({
      day: "03",
      month: "mai",
    });
    expect(dateBlock({ year: 2026, month: 12, day: 31 })).toEqual({
      day: "31",
      month: "dez",
    });
  });
});

describe("yearCountLabel", () => {
  it("fica vazio sem doação confirmada no ano", () => {
    expect(yearCountLabel(0)).toBe("");
  });

  it("usa o singular com uma doação confirmada", () => {
    expect(yearCountLabel(1)).toBe("1 doação");
  });

  it("usa o plural a partir de duas doações confirmadas", () => {
    expect(yearCountLabel(2)).toBe("2 doações");
    expect(yearCountLabel(7)).toBe("7 doações");
  });
});

describe("pendingNoticeText", () => {
  it("usa o singular com uma doação", () => {
    expect(pendingNoticeText(1)).toBe("1 doação aguarda sua confirmação");
  });

  it("usa o plural com mais de uma doação", () => {
    expect(pendingNoticeText(3)).toBe(
      "3 doações aguardam sua confirmação",
    );
  });
});

describe("historyClosingText", () => {
  it("usa o singular com uma doação", () => {
    expect(historyClosingText(1)).toBe(
      "Parabéns! Você já realizou 1 doação de sangue e salvou até 4 vidas. Continue doando e ajudando a salvar vidas",
    );
  });

  it("usa o plural e quatro vidas por doação", () => {
    expect(historyClosingText(3)).toBe(
      "Parabéns! Você já realizou 3 doações de sangue e salvou até 12 vidas. Continue doando e ajudando a salvar vidas",
    );
  });

  it("não termina com emoji", () => {
    expect(historyClosingText(2)).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(historyClosingText(2).endsWith("vidas")).toBe(true);
  });

  it("fica vazio sem doação confirmada", () => {
    expect(historyClosingText(0)).toBe("");
  });
});
