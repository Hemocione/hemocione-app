import { describe, expect, it, vi } from "vitest";

// As regras de calendário usam o dia local do aparelho, então o fuso é fixado
// antes de qualquer Date ser construído.
process.env.TZ = "America/Sao_Paulo";

import {
  canSubmit,
  dateInputToDonationDate,
  donationLabel,
  filterBloodBanks,
  isFutureDay,
  normalizeText,
  reconcileBankSelection,
  showsBankPickerHint,
  todayInputValue,
} from "~/utils/registerDonation";

const banks = [
  {
    id: "bank-a",
    name: "Hemocentro Regional Centro",
    address: "Av. Exemplo, 100 · Centro",
  },
  {
    id: "bank-b",
    name: "Hemocentro Regional Leste",
    address: "Rua Fictícia, 42 · Leste",
  },
  {
    id: "bank-c",
    name: "Banco de Sangue São Paulo",
    address: "Praça São Paulo, 7",
  },
];

const homonyms = [
  { id: "north", name: "Hemocentro", address: "Rua Norte, 1" },
  { id: "south", name: "Hemocentro", address: "Rua Sul, 2" },
];

const lateNight = new Date(2026, 11, 9, 23, 30);

describe("fuso do teste", () => {
  it("roda em America/Sao_Paulo (UTC-3, sem horário de verão)", () => {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const offset = new Date(2026, 11, 1).getTimezoneOffset();
    console.info(`fuso do teste: ${zone}, deslocamento ${offset} min`);
    expect(zone).toBe("America/Sao_Paulo");
    expect(offset).toBe(180);
  });
});

describe("normalizeText", () => {
  it("tira acento, caixa e espaço das pontas", () => {
    expect(normalizeText("  São Paulo ")).toBe("sao paulo");
    expect(normalizeText("HEMOCENTRO")).toBe("hemocentro");
    expect(normalizeText("Ação")).toBe("acao");
  });
});

describe("filterBloodBanks", () => {
  it("busca vazia mostra todos", () => {
    expect(filterBloodBanks(banks, "")).toEqual(banks);
    expect(filterBloodBanks(banks, "   ")).toEqual(banks);
  });

  it("busca sem acento e sem caixa sobre o nome", () => {
    expect(filterBloodBanks(banks, "hemocentro").map((bank) => bank.id)).toEqual(
      ["bank-a", "bank-b"],
    );
    expect(
      filterBloodBanks(banks, "SAO PAULO").map((bank) => bank.id),
    ).toEqual(["bank-c"]);
  });

  it("busca sem acento e sem caixa sobre o endereço", () => {
    expect(
      filterBloodBanks(banks, "rua ficticia").map((bank) => bank.id),
    ).toEqual(["bank-b"]);
    expect(
      filterBloodBanks(banks, "sao paulo").map((bank) => bank.id),
    ).toEqual(["bank-c"]);
  });

  it("sem resultado devolve lista vazia", () => {
    expect(filterBloodBanks(banks, "nada aqui")).toEqual([]);
  });
});

describe("reconcileBankSelection", () => {
  it("mantém o id enquanto o texto é exatamente o nome do banco do id", () => {
    expect(
      reconcileBankSelection(banks, "bank-a", "Hemocentro Regional Centro"),
    ).toBe("bank-a");
  });

  it("zera o id quando o texto é editado", () => {
    expect(
      reconcileBankSelection(banks, "bank-a", "Hemocentro"),
    ).toBe("");
    expect(
      reconcileBankSelection(banks, "bank-a", "hemocentro regional centro"),
    ).toBe("");
  });

  it("zera o id quando ele não existe na lista", () => {
    expect(
      reconcileBankSelection(banks, "bank-x", "Hemocentro Regional Centro"),
    ).toBe("");
    expect(reconcileBankSelection([], "bank-a", "Hemocentro Regional Centro")).toBe(
      "",
    );
  });

  it("homônimos: o id escolhido decide, nunca o nome", () => {
    expect(reconcileBankSelection(homonyms, "north", "Hemocentro")).toBe(
      "north",
    );
    expect(reconcileBankSelection(homonyms, "south", "Hemocentro")).toBe(
      "south",
    );
  });

  it("digitar exatamente um nome sem escolher a opção não seleciona nada", () => {
    expect(reconcileBankSelection(banks, "", "Hemocentro Regional Centro")).toBe(
      "",
    );
  });
});

describe("showsBankPickerHint", () => {
  it("pede escolha quando há texto digitado sem local escolhido", () => {
    expect(
      showsBankPickerHint({ bankId: "", text: "Hemo", notFound: false }),
    ).toBe(true);
    expect(showsBankPickerHint({ text: "Hemo", notFound: false })).toBe(true);
  });

  it("some com local escolhido ou campo vazio", () => {
    expect(
      showsBankPickerHint({
        bankId: "bank-a",
        text: "Hemocentro Regional Centro",
        notFound: false,
      }),
    ).toBe(false);
    expect(showsBankPickerHint({ bankId: "", text: "", notFound: false })).toBe(
      false,
    );
    expect(
      showsBankPickerHint({ bankId: null, text: "   ", notFound: false }),
    ).toBe(false);
  });

  it("some com 'não encontrei' marcado", () => {
    expect(
      showsBankPickerHint({
        bankId: "",
        text: "Clínica Fictícia",
        notFound: true,
      }),
    ).toBe(false);
  });
});

describe("donationLabel", () => {
  it("usa o nome do banco escolhido", () => {
    expect(
      donationLabel({
        bankName: " Hemocentro Regional Centro ",
        notFound: false,
      }),
    ).toBe("Doação para Hemocentro Regional Centro");
  });

  it("usa o texto livre aparado quando não encontrou o local", () => {
    expect(
      donationLabel({
        bankName: "Banco antigo",
        notFound: true,
        freeText: "  Clínica Fictícia  ",
      }),
    ).toBe("Doação para Clínica Fictícia");
  });

  it("devolve null sem nome", () => {
    expect(donationLabel({ notFound: true, freeText: "   " })).toBeNull();
    expect(donationLabel({ notFound: false, bankName: "" })).toBeNull();
    expect(donationLabel({ notFound: false })).toBeNull();
  });
});

describe("todayInputValue", () => {
  it("às 23:30 local ainda é o dia local, mesmo com o dia UTC já virado", () => {
    console.info(
      `local (23:30): ${todayInputValue(lateNight)}; UTC: ${lateNight
        .toISOString()
        .slice(0, 10)}`,
    );
    expect(lateNight.toISOString().slice(0, 10)).toBe("2026-12-10");
    expect(todayInputValue(lateNight)).toBe("2026-12-09");
  });

  it("formata com dois dígitos", () => {
    expect(todayInputValue(new Date(2026, 0, 5))).toBe("2026-01-05");
  });
});

describe("isFutureDay", () => {
  it("compara o dia local", () => {
    expect(isFutureDay("2026-12-10", lateNight)).toBe(true);
    expect(isFutureDay("2026-12-09", lateNight)).toBe(false);
    expect(isFutureDay("2026-12-08", lateNight)).toBe(false);
  });

  it("valor vazio ou inválido não é futuro", () => {
    expect(isFutureDay("", lateNight)).toBe(false);
    expect(isFutureDay("2026-13-01", lateNight)).toBe(false);
    expect(isFutureDay("ontem", lateNight)).toBe(false);
  });
});

describe("dateInputToDonationDate", () => {
  it("é o mesmo instante que o seletor antigo produzia, ao meio-dia local", () => {
    const legacy = new Date(new Date(2026, 11, 1).setHours(12)).toISOString();
    console.info(`ISO do dia 2026-12-01: ${dateInputToDonationDate("2026-12-01")}`);
    expect(dateInputToDonationDate("2026-12-01")).toBe(legacy);
    expect(dateInputToDonationDate("2026-12-01")).toBe(
      "2026-12-01T15:00:00.000Z",
    );
  });
});

describe("virada da meia-noite", () => {
  it("o dia de hoje e a validação acompanham o relógio", () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date(2026, 11, 9, 23, 59));
      expect(todayInputValue()).toBe("2026-12-09");
      expect(isFutureDay("2026-12-10")).toBe(true);
      expect(
        canSubmit({
          bankName: "Hemocentro Regional Centro",
          notFound: false,
          date: "2026-12-10",
        }),
      ).toBe(false);

      vi.setSystemTime(new Date(2026, 11, 10, 0, 1));
      expect(todayInputValue()).toBe("2026-12-10");
      expect(isFutureDay("2026-12-10")).toBe(false);
      expect(
        canSubmit({
          bankName: "Hemocentro Regional Centro",
          notFound: false,
          date: "2026-12-10",
        }),
      ).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("canSubmit", () => {
  it("libera com banco e dia de hoje", () => {
    expect(
      canSubmit({
        bankName: "Hemocentro Regional Centro",
        notFound: false,
        date: "2026-12-09",
        now: lateNight,
      }),
    ).toBe(true);
  });

  it("bloqueia sem local, sem data ou com data futura", () => {
    expect(
      canSubmit({ notFound: false, date: "2026-12-09", now: lateNight }),
    ).toBe(false);
    expect(
      canSubmit({
        bankName: "Hemocentro Regional Centro",
        notFound: false,
        date: "",
        now: lateNight,
      }),
    ).toBe(false);
    expect(
      canSubmit({
        bankName: "Hemocentro Regional Centro",
        notFound: false,
        date: "2026-12-10",
        now: lateNight,
      }),
    ).toBe(false);
  });

  it("bloqueia data que não existe no calendário", () => {
    expect(
      canSubmit({
        bankName: "Hemocentro Regional Centro",
        notFound: false,
        date: "2026-02-30",
        now: lateNight,
      }),
    ).toBe(false);
    expect(
      canSubmit({
        bankName: "Hemocentro Regional Centro",
        notFound: false,
        date: "2026-13-01",
        now: lateNight,
      }),
    ).toBe(false);
  });

  it("libera com 'não encontrei' e texto livre, e bloqueia com texto vazio", () => {
    expect(
      canSubmit({
        notFound: true,
        freeText: "Clínica Fictícia",
        date: "2026-12-09",
        now: lateNight,
      }),
    ).toBe(true);
    expect(
      canSubmit({
        notFound: true,
        freeText: "   ",
        date: "2026-12-09",
        now: lateNight,
      }),
    ).toBe(false);
  });
});
