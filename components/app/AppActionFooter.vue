<template>
  <footer class="app-action-footer">
    <div class="app-action-footer__inner">
      <slot />
    </div>
  </footer>
</template>

<style scoped>
.app-action-footer {
  position: fixed;
  right: 0;
  bottom: var(--bottombar-size, 0px);
  left: 0;
  z-index: 10;
  box-sizing: border-box;
  width: 100%;
  max-width: var(--app-max-width);
  margin: 0 auto;
  border-top: 1px solid var(--cor-divisor);
  background: var(--cor-superficie);
}

.app-action-footer__inner {
  display: flex;
  box-sizing: border-box;
  width: 100%;
  padding: var(--e-3) var(--e-4)
    calc(var(--e-3) + env(safe-area-inset-bottom));
}

.app-action-footer__inner :deep(.app-button) {
  width: 100%;
}
</style>
