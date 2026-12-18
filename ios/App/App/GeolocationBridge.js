(function () {
  "use strict";

  var allowedOrigins = {
    "https://ondedoar.hemocione.com.br": true,
    "https://copa.hemocione.com.br": true,
  };
  var nativeHandler =
    window.webkit &&
    window.webkit.messageHandlers &&
    window.webkit.messageHandlers.hemocioneGeolocation;

  if (
    window === window.top ||
    !allowedOrigins[window.location.origin] ||
    !nativeHandler ||
    window.__hemocioneGeolocationBridgeInstalled
  ) {
    return;
  }

  window.__hemocioneGeolocationBridgeInstalled = true;
  var nextId = 1;
  var requests = Object.create(null);

  function post(message) {
    nativeHandler.postMessage(message);
  }

  function makeError(payload) {
    var error = new Error(payload && payload.message ? payload.message : "Geolocation error");
    error.code = payload && payload.code ? payload.code : 2;
    error.PERMISSION_DENIED = 1;
    error.POSITION_UNAVAILABLE = 2;
    error.TIMEOUT = 3;
    return error;
  }

  function removeRequest(id) {
    var request = requests[id];
    if (!request) return null;
    if (request.timer !== null) clearTimeout(request.timer);
    delete requests[id];
    return request;
  }

  function normalizedOptions(options) {
    options = options || {};
    return {
      enableHighAccuracy: Boolean(options.enableHighAccuracy),
      timeout: Number.isFinite(options.timeout) ? options.timeout : null,
      maximumAge: Number.isFinite(options.maximumAge) ? options.maximumAge : null,
    };
  }

  function createRequest(action, success, failure, options) {
    var id = nextId++;
    var timeout = options.timeout;
    var request = {
      action: action,
      success: success,
      failure: failure,
      timer: null,
    };
    requests[id] = request;
    if (action === "getCurrentPosition" && timeout !== null && timeout >= 0) {
      request.timer = setTimeout(function () {
        var expired = removeRequest(id);
        if (expired && typeof expired.failure === "function") {
          expired.failure(makeError({ code: 3, message: "Timeout expired" }));
        }
      }, timeout);
    }
    post({ action: action, id: id, options: options });
    return id;
  }

  var geolocation = {
    getCurrentPosition: function (success, failure, options) {
      return createRequest(
        "getCurrentPosition",
        success,
        failure,
        normalizedOptions(options),
      );
    },
    watchPosition: function (success, failure, options) {
      return createRequest("watchPosition", success, failure, normalizedOptions(options));
    },
    clearWatch: function (id) {
      removeRequest(id);
      post({ action: "clearWatch", id: id });
    },
  };

  window.__hemocioneGeolocation = {
    resolve: function (id, position) {
      var request = requests[id];
      if (!request) return;
      if (request.action === "getCurrentPosition") removeRequest(id);
      if (typeof request.success === "function") request.success(position);
    },
    reject: function (id, payload) {
      var request = requests[id];
      if (!request) return;
      if (request.action === "getCurrentPosition") removeRequest(id);
      if (typeof request.failure === "function") request.failure(makeError(payload));
    },
  };

  Object.defineProperty(navigator, "geolocation", {
    configurable: true,
    value: geolocation,
  });

  window.addEventListener("pagehide", function () {
    Object.keys(requests).forEach(removeRequest);
    post({ action: "clearAll" });
  });
})();
