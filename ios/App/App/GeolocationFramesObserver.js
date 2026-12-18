// Runs only in the main frame, in the isolated content world "hemocioneGeolocation".
// When an iframe is added, removed, hidden or changed, it tells the native bridge
// to check again every pending request and watch. It sends no data.
(function () {
  "use strict";

  if (window !== window.top) return;
  if (window.__hemocioneGeolocationFramesObserver) return;
  var handler =
    window.webkit &&
    window.webkit.messageHandlers &&
    window.webkit.messageHandlers.hemocioneGeolocation;
  if (!handler || typeof handler.postMessage !== "function") return;
  if (typeof window.MutationObserver !== "function") return;

  window.__hemocioneGeolocationFramesObserver = true;
  var timer = null;

  function notify() {
    timer = null;
    handler.postMessage({ action: "framesChanged" });
  }

  var observer = new window.MutationObserver(function () {
    if (timer !== null) window.clearTimeout(timer);
    timer = window.setTimeout(notify, 100);
  });

  observer.observe(window.document, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["style", "class", "hidden", "src", "name", "allow"],
  });
})();
