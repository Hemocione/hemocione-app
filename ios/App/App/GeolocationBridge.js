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
  var docBytes = new Uint8Array(16);
  if (window.crypto && typeof window.crypto.getRandomValues === "function") {
    window.crypto.getRandomValues(docBytes);
  } else {
    for (var byteIndex = 0; byteIndex < docBytes.length; byteIndex++) {
      docBytes[byteIndex] = Math.floor(Math.random() * 256);
    }
  }
  var doc = Array.prototype.map.call(docBytes, function (value) {
    return value.toString(16).padStart(2, "0");
  }).join("");
  var nextId = 1;
  var requests = Object.create(null);
  var permissionStatuses = [];
  var originalPermissions = navigator.permissions;
  var originalPermissionQuery =
    originalPermissions && typeof originalPermissions.query === "function"
      ? originalPermissions.query.bind(originalPermissions)
      : null;

  function updatePermissionState(state) {
    permissionStatuses.forEach(function (status) {
      if (status.state === state) return;
      status.state = state;
      var event = { type: "change", target: status, currentTarget: status };
      if (typeof status.onchange === "function") status.onchange.call(status, event);
      status.listeners.slice().forEach(function (listener) {
        if (typeof listener === "function") listener.call(status, event);
        else if (listener && typeof listener.handleEvent === "function") listener.handleEvent(event);
      });
    });
  }

  function createPermissionStatus(state) {
    var status = {
      name: "geolocation",
      state: state,
      onchange: null,
      listeners: [],
      addEventListener: function (type, listener) {
        if (type === "change" && listener && status.listeners.indexOf(listener) === -1) {
          status.listeners.push(listener);
        }
      },
      removeEventListener: function (type, listener) {
        if (type !== "change") return;
        var index = status.listeners.indexOf(listener);
        if (index !== -1) status.listeners.splice(index, 1);
      },
    };
    permissionStatuses.push(status);
    return status;
  }

  var permissions = originalPermissions || {};
  permissions.query = function (descriptor) {
    if (!descriptor || descriptor.name !== "geolocation") {
      if (originalPermissionQuery) return originalPermissionQuery(descriptor);
      return Promise.reject(new TypeError("Permission name is not supported"));
    }
    return new Promise(function (resolve, reject) {
      var id = nextId++;
      requests[id] = {
        action: "permissionState",
        permissionResolve: resolve,
        permissionReject: reject,
        timer: null,
      };
      post({ action: "permissionState", doc: doc, id: id });
    });
  };
  if (!originalPermissions) {
    Object.defineProperty(navigator, "permissions", {
      configurable: true,
      value: permissions,
    });
  }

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
      request.timeout = timeout;
    }
    post({ action: action, doc: doc, id: id, options: options });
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
      post({ action: "clearWatch", doc: doc, id: id });
    },
  };

  window.__hemocioneGeolocation = {
    acquiring: function (messageDoc, id) {
      if (messageDoc !== doc) return;
      var request = requests[id];
      if (!request || request.action !== "getCurrentPosition" || request.timeout === undefined || request.timer !== null) return;
      request.timer = setTimeout(function () {
        var expired = removeRequest(id);
        if (expired) {
          post({ action: "cancel", doc: doc, id: id });
          if (typeof expired.failure === "function") expired.failure(makeError({ code: 3, message: "Timeout expired" }));
        }
      }, request.timeout);
    },
    resolve: function (messageDoc, id, position) {
      if (messageDoc !== doc) return;
      var request = requests[id];
      if (!request) return;
      if (request.action === "permissionState") {
        removeRequest(id);
        request.permissionResolve(createPermissionStatus(position && position.state));
        return;
      }
      if (request.action === "getCurrentPosition") removeRequest(id);
      updatePermissionState("granted");
      if (typeof request.success === "function") request.success(position);
    },
    reject: function (messageDoc, id, payload) {
      if (messageDoc !== doc) return;
      var request = requests[id];
      if (!request) return;
      if (request.action === "permissionState") {
        removeRequest(id);
        request.permissionReject(makeError(payload));
        return;
      }
      if (request.action === "getCurrentPosition") removeRequest(id);
      if (payload && payload.code === 1) updatePermissionState("denied");
      if (typeof request.failure === "function") request.failure(makeError(payload));
    },
  };

  Object.defineProperty(navigator, "geolocation", {
    configurable: true,
    value: geolocation,
  });

  window.addEventListener("pagehide", function () {
    Object.keys(requests).forEach(removeRequest);
    post({ action: "clearAll", doc: doc });
  });
})();
