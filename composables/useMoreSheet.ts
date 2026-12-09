import { ref } from "vue";

// Estado único do sheet "Mais": a barra inferior abre e fecha, o sheet lê e
// fecha. `returnFocusOnClose` guarda o caminho de fechamento: navegar para um
// destino não devolve o foco ao botão "Mais" (a pessoa já está na página nova).
const isOpen = ref(false);
const returnFocusOnClose = ref(true);

export function useMoreSheet() {
  const open = () => {
    returnFocusOnClose.value = true;
    isOpen.value = true;
  };

  const close = (options: { restoreFocus?: boolean } = {}) => {
    if (!isOpen.value) {
      return;
    }
    if (options.restoreFocus === false) {
      returnFocusOnClose.value = false;
    }
    isOpen.value = false;
  };

  const toggle = () => {
    if (isOpen.value) {
      close();
    } else {
      open();
    }
  };

  // Lê a intenção uma única vez, no fechamento, e volta ao padrão.
  const consumeReturnFocus = () => {
    const value = returnFocusOnClose.value;
    returnFocusOnClose.value = true;
    return value;
  };

  return { isOpen, open, close, toggle, consumeReturnFocus };
}
