// Runs in the main frame, in the isolated content world "hemocioneGeolocation".
// The native bridge calls hemocioneGeolocationFrameActive(document, window, origin, frame)
// before it accepts a request and before every delivery.

function hemocioneGeolocationAllowDelegates(allow, origin) {
  if (typeof allow !== "string") return false;
  var directives = allow.split(";");
  for (var i = 0; i < directives.length; i++) {
    var tokens = directives[i].trim().split(/\s+/).filter(Boolean);
    if (tokens[0] !== "geolocation") continue;
    var list = tokens.slice(1);
    if (list.length === 0) return true;
    if (list.indexOf("'none'") !== -1) return false;
    return (
      list.indexOf("*") !== -1 ||
      list.indexOf("'src'") !== -1 ||
      list.indexOf(origin) !== -1
    );
  }
  return false;
}

function hemocioneGeolocationFrameActive(doc, win, origin, frame) {
  try {
    var iframes = doc.querySelectorAll("iframe");
    var matches = [];
    for (var i = 0; i < iframes.length; i++) {
      if (iframes[i].name === frame) matches.push(iframes[i]);
    }
    if (matches.length !== 1) return false;
    var iframe = matches[0];
    var frameOrigin;
    try {
      frameOrigin = new URL(iframe.src, win.location.href).origin;
    } catch (error) {
      return false;
    }
    if (frameOrigin !== origin) return false;
    if (!hemocioneGeolocationAllowDelegates(iframe.getAttribute("allow"), origin)) return false;
    if (iframe.getClientRects().length === 0) return false;
    if (win.getComputedStyle(iframe).visibility === "hidden") return false;
    return true;
  } catch (error) {
    return false;
  }
}
