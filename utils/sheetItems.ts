// Itens do sheet "Mais": tudo do menu que não virou aba da barra inferior.
// Função pura para o sheet renderizar e para o teste conferir que nenhum
// destino se perdeu.

export type SheetItemKind = "route" | "external" | "action";

export interface SheetItem {
  id: string;
  label: string;
  icon: string;
  kind: SheetItemKind;
  to?: string;
  url?: string;
}

export type SheetGroupId = "services" | "donations" | "account";

export interface SheetGroup {
  id: SheetGroupId;
  title: string;
  items: SheetItem[];
}

export interface SheetItemsInput {
  hasInstitutionRole?: boolean;
  pendingCount?: number;
  rejectedCount?: number;
}

const SERVICE_ITEMS: ReadonlyArray<SheetItem> = [
  { id: "events", label: "Eventos", icon: "calendar", kind: "route", to: "/events" },
  {
    id: "competitions",
    label: "Copas Hemocione",
    icon: "trophy",
    kind: "route",
    to: "/competitions",
  },
  { id: "jogos", label: "Jogos", icon: "game", kind: "route", to: "/jogos" },
  {
    id: "where",
    label: "Onde Doar",
    icon: "location",
    kind: "route",
    to: "/where",
  },
  {
    id: "can-donate",
    label: "Posso Doar?",
    icon: "question",
    kind: "route",
    to: "/can-donate",
  },
  {
    id: "hemarcio",
    label: "Hemárcio",
    icon: "hemarcio",
    kind: "route",
    to: "/hemarcio",
  },
  {
    id: "ask-for-help",
    label: "Pedir Ajuda",
    icon: "help",
    kind: "route",
    to: "/ask-for-help",
  },
];

const INSTITUTIONS_ITEM: SheetItem = {
  id: "institutions",
  label: "Instituições",
  icon: "institution",
  kind: "route",
  to: "/institutions",
};

const DONATION_ITEMS: ReadonlyArray<SheetItem> = [
  {
    id: "donations-pending",
    label: "Confirmações pendentes",
    icon: "alert-pending",
    kind: "route",
    to: "/donations/pending",
  },
  {
    id: "donations-rejected",
    label: "Doações rejeitadas",
    icon: "donation-canceled",
    kind: "route",
    to: "/donations/rejected",
  },
];

const ACCOUNT_ITEMS: ReadonlyArray<SheetItem> = [
  {
    id: "support-us",
    label: "Apoiar o Hemocione",
    icon: "external-link",
    kind: "external",
    url: "https://apoie.hemocione.com.br",
  },
  { id: "logout", label: "Sair", icon: "logout", kind: "action" },
];

export function sheetItems({
  hasInstitutionRole = false,
  pendingCount = 0,
  rejectedCount = 0,
}: SheetItemsInput = {}): SheetGroup[] {
  const services = [...SERVICE_ITEMS];
  if (hasInstitutionRole) {
    services.push(INSTITUTIONS_ITEM);
  }

  const groups: SheetGroup[] = [
    { id: "services", title: "Serviços", items: services },
  ];

  const donations = DONATION_ITEMS.filter((item) => {
    if (item.id === "donations-pending") return pendingCount > 0;
    if (item.id === "donations-rejected") return rejectedCount > 0;
    return false;
  });
  if (donations.length) {
    groups.push({ id: "donations", title: "Doações", items: donations });
  }

  groups.push({ id: "account", title: "Conta", items: [...ACCOUNT_ITEMS] });

  return groups;
}
