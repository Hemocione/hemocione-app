(function () {
  "use strict";

  var allowedOrigins = {
    "https://ondedoar.hemocione.com.br": true,
    "https://copa.hemocione.com.br": true,
  };
  if (window === window.top || !allowedOrigins[window.location.origin]) return;
  var frame = window.name;
  if (typeof frame !== "string" || !/^hemocione-frame-[0-9a-f]{16}$/.test(frame)) return;

  var handler = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.hemocioneGeolocation;
  if (!handler || typeof handler.postMessage !== "function") return;
  var bytes = new Uint8Array(16);
  if (window.crypto && typeof window.crypto.getRandomValues === "function") window.crypto.getRandomValues(bytes);
  else for (var i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  var doc = Array.prototype.map.call(bytes, function (value) { return value.toString(16).padStart(2, "0"); }).join("");
  var actions = { getCurrentPosition: true, watchPosition: true, clearWatch: true, cancel: true, permissionState: true, clearAll: true };

  document.addEventListener("hemocione-geo-request", function (event) {
    if (!event || typeof event.detail !== "string") return;
    var request;
    try { request = JSON.parse(event.detail); } catch (_) { return; }
    if (!request || !actions[request.action]) return;
    if (request.action !== "clearAll" && (!Number.isInteger(request.id) || request.id <= 0)) return;
    if ((request.action === "getCurrentPosition" || request.action === "watchPosition") && (!request.options || typeof request.options !== "object" || Array.isArray(request.options))) return;
    if ((request.action === "clearWatch" || request.action === "cancel" || request.action === "permissionState") && request.options !== undefined) return;
    handler.postMessage({ action: request.action, id: request.id, options: request.options, doc: doc, frame: frame });
  });

  window.__hemocioneGeolocationDeliver = function (messageDoc, messageJSON) {
    if (messageDoc !== doc) {
      var staleMessage = { action: "staleDelivery", doc: doc, frame: frame };
      if (typeof messageDoc === "string" && /^[0-9a-f]{32}$/.test(messageDoc)) staleMessage.staleDoc = messageDoc;
      handler.postMessage(staleMessage);
      return;
    }
    if (typeof messageJSON !== "string") return;
    document.dispatchEvent(new CustomEvent("hemocione-geo-response", { detail: messageJSON }));
  };
})();
