// Decide se o foco está num campo que abre teclado virtual. O el-select e o
// date picker do Element abrem sem teclado: os dois expõem um <input readonly>,
// e readonly não pode esconder a barra.

export interface TextEntryLike {
  tagName?: string | null;
  type?: string | null;
  readOnly?: boolean | null;
  isContentEditable?: boolean | null;
}

// Tipos de <input> que não abrem teclado de texto.
const NON_TEXT_INPUT_TYPES = new Set([
  "button",
  "checkbox",
  "color",
  "file",
  "hidden",
  "image",
  "radio",
  "range",
  "reset",
  "submit",
]);

export function isTextEntry(el?: TextEntryLike | null): boolean {
  if (!el) {
    return false;
  }

  if (el.readOnly === true) {
    return false;
  }

  const tag = String(el.tagName ?? "").toLowerCase();
  if (tag === "textarea" || tag === "select") {
    return true;
  }

  if (tag === "input") {
    const type = String(el.type ?? "text").toLowerCase();
    return !NON_TEXT_INPUT_TYPES.has(type);
  }

  return el.isContentEditable === true;
}
