(function () {
  "use strict";

  var allowedOrigins = {
    "https://ondedoar.hemocione.com.br": true,
    "https://copa.hemocione.com.br": true,
  };
  if (window === window.top || !allowedOrigins[window.location.origin] || window.__hemocioneGeolocationBridgeInstalled) return;
  window.__hemocioneGeolocationBridgeInstalled = true;

  var nextId = 1;
  var requests = Object.create(null);
  var permissionStatuses = [];
  var originalPermissions = navigator.permissions;
  var originalPermissionQuery = originalPermissions && typeof originalPermissions.query === "function"
    ? originalPermissions.query.bind(originalPermissions)
    : null;

  function post(message) {
    document.dispatchEvent(new CustomEvent("hemocione-geo-request", { detail: JSON.stringify(message) }));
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
    var status = { name: "geolocation", state: state, onchange: null, listeners: [],
      addEventListener: function (type, listener) {
        if (type === "change" && listener && status.listeners.indexOf(listener) === -1) status.listeners.push(listener);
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
  function normalizedOptions(options) {
    options = options || {};
    return { enableHighAccuracy: Boolean(options.enableHighAccuracy), timeout: Number.isFinite(options.timeout) ? options.timeout : null, maximumAge: Number.isFinite(options.maximumAge) ? options.maximumAge : null };
  }
  function createRequest(action, success, failure, options) {
    var id = nextId++;
    var request = { action: action, success: success, failure: failure, timer: null };
    if (action === "getCurrentPosition" && options.timeout !== null && options.timeout >= 0) request.timeout = options.timeout;
    requests[id] = request;
    post({ action: action, id: id, options: options });
    return id;
  }

  var permissions = originalPermissions || {};
  permissions.query = function (descriptor) {
    if (!descriptor || descriptor.name !== "geolocation") {
      if (originalPermissionQuery) return originalPermissionQuery(descriptor);
      return Promise.reject(new TypeError("Permission name is not supported"));
    }
    return new Promise(function (resolve, reject) {
      var id = nextId++;
      requests[id] = { action: "permissionState", permissionResolve: resolve, permissionReject: reject, timer: null };
      post({ action: "permissionState", id: id });
    });
  };
  if (!originalPermissions) Object.defineProperty(navigator, "permissions", { configurable: true, value: permissions });
  Object.defineProperty(navigator, "geolocation", { configurable: true, value: {
    getCurrentPosition: function (success, failure, options) { return createRequest("getCurrentPosition", success, failure, normalizedOptions(options)); },
    watchPosition: function (success, failure, options) { return createRequest("watchPosition", success, failure, normalizedOptions(options)); },
    clearWatch: function (id) { removeRequest(id); post({ action: "clearWatch", id: id }); },
  } });

  document.addEventListener("hemocione-geo-response", function (event) {
    if (typeof event.detail !== "string") return;
    var message;
    try { message = JSON.parse(event.detail); } catch (_) { return; }
    if (!message || !Number.isInteger(message.id) || message.id <= 0) return;
    var request = requests[message.id];
    if (!request) return;
    if (message.type === "acquiring") {
      if (request.action !== "getCurrentPosition" || request.timeout === undefined || request.timer !== null) return;
      request.timer = setTimeout(function () {
        var expired = removeRequest(message.id);
        if (!expired) return;
        post({ action: "cancel", id: message.id });
        if (typeof expired.failure === "function") expired.failure(makeError({ code: 3, message: "Timeout expired" }));
      }, request.timeout);
      return;
    }
    if (message.type === "resolve") {
      if (request.action !== "watchPosition") removeRequest(message.id);
      if (request.action === "permissionState") { request.permissionResolve(createPermissionStatus(message.payload && message.payload.state)); return; }
      updatePermissionState("granted");
      if (typeof request.success === "function") request.success(message.payload);
    } else if (message.type === "reject") {
      if (request.action !== "watchPosition") removeRequest(message.id);
      if (request.action === "permissionState") { request.permissionReject(makeError(message.payload)); return; }
      if (message.payload && message.payload.code === 1) updatePermissionState("denied");
      if (typeof request.failure === "function") request.failure(makeError(message.payload));
    }
  });
  window.addEventListener("pagehide", function () {
    Object.keys(requests).forEach(removeRequest);
    post({ action: "clearAll" });
  });
})();
