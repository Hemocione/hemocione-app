// The home screen scrolls inside the `.page` container. Scroll the card to the
// top of that container, then move focus to its title without scrolling again.
export function scrollToLastDonation(): void {
  const container = document.getElementById("ultima-doacao");
  if (!container) return;

  container.scrollIntoView({ block: "start" });
  const title = container.querySelector("h2");
  title?.focus({ preventScroll: true });
}
