import UIKit
import Capacitor
import WebKit
import CoreLocation

final class GeolocationBridge: NSObject, WKScriptMessageHandler, CLLocationManagerDelegate {

    private static let allowedFrameOrigins: Set<String> = [
        "https://ondedoar.hemocione.com.br",
        "https://copa.hemocione.com.br"
    ]

    private struct Options {
        let enableHighAccuracy: Bool
        let maximumAge: TimeInterval?
    }

    private struct CurrentRequest {
        let id: Int
        let frameInfo: WKFrameInfo
        let frameKey: String
        let enableHighAccuracy: Bool
        let maximumAge: TimeInterval?
    }

    private struct WatchRequest {
        let id: Int
        let frameInfo: WKFrameInfo
        let frameKey: String
        let enableHighAccuracy: Bool
    }

    private let locationManager = CLLocationManager()
    private weak var webView: WKWebView?

    private var pendingCurrent: [CurrentRequest] = []
    private var watches: [WatchRequest] = []
    private var lastLocation: CLLocation?
    private var isRequestingLocation = false

    private var isAuthorized: Bool {
        let status = locationManager.authorizationStatus
        return status == .authorizedWhenInUse || status == .authorizedAlways
    }

    override init() {
        super.init()
        locationManager.delegate = self
        locationManager.desiredAccuracy = kCLLocationAccuracyHundredMeters
    }

    // MARK: - WKScriptMessageHandler

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "hemocioneGeolocation" else { return }
        guard let body = message.body as? [String: Any],
              let action = body["action"] as? String else { return }

        let webView = message.webView
        self.webView = webView

        let id: Int?
        if let number = body["id"] as? NSNumber {
            id = number.intValue
        } else if let intValue = body["id"] as? Int {
            id = intValue
        } else {
            id = nil
        }

        let frameInfo = message.frameInfo
        let frameKey = frameKey(for: frameInfo)
        guard isAllowedFrame(frameInfo, webView: webView) else {
            if let id = id {
                reject(id: id, frameInfo: frameInfo, code: 1, message: "Origin not allowed")
            }
            return
        }

        switch action {
        case "clearAll":
            clearAll(frameKey: frameKey)
        case "clearWatch":
            guard let id = id else { return }
            clearWatch(id: id, frameKey: frameKey)
        case "getCurrentPosition":
            guard let id = id else { return }
            let options = parseOptions(body["options"])
            handleGetCurrentPosition(id: id, frameInfo: frameInfo, frameKey: frameKey, options: options)
        case "watchPosition":
            guard let id = id else { return }
            let options = parseOptions(body["options"])
            handleWatchPosition(id: id, frameInfo: frameInfo, frameKey: frameKey, options: options)
        case "permissionState":
            guard let id = id else { return }
            handlePermissionState(id: id, frameInfo: frameInfo)
        default:
            return
        }
    }

    // MARK: - Access control

    private func isAllowedFrame(_ frameInfo: WKFrameInfo, webView: WKWebView?) -> Bool {
        guard frameInfo.isMainFrame == false else { return false }

        let origin = frameInfo.securityOrigin
        guard origin.protocol.lowercased() == "https" else { return false }
        guard origin.port == 0 || origin.port == 443 else { return false }

        let originString = "https://\(origin.host.lowercased())"
        guard Self.allowedFrameOrigins.contains(originString) else { return false }

        guard let pageURL = webView?.url,
              let pageScheme = pageURL.scheme?.lowercased(),
              let pageHost = pageURL.host?.lowercased(),
              pageScheme == "capacitor",
              pageHost == "localhost" else {
            return false
        }

        return true
    }

    private func frameKey(for frameInfo: WKFrameInfo) -> String {
        let origin = frameInfo.securityOrigin
        let frameURL = frameInfo.request.url?.absoluteString ?? ""
        return "\(origin.protocol)://\(origin.host):\(origin.port)|\(frameInfo.isMainFrame ? "main" : "sub")|\(frameURL)"
    }

    private func parseOptions(_ raw: Any?) -> Options {
        guard let dict = raw as? [String: Any] else {
            return Options(enableHighAccuracy: false, maximumAge: nil)
        }
        let highAccuracy = (dict["enableHighAccuracy"] as? NSNumber)?.boolValue ?? false
        let maximumAge = (dict["maximumAge"] as? NSNumber)?.doubleValue
        return Options(enableHighAccuracy: highAccuracy, maximumAge: maximumAge)
    }

    // MARK: - Request handling

    private func handleGetCurrentPosition(id: Int, frameInfo: WKFrameInfo, frameKey: String, options: Options) {
        let request = CurrentRequest(
            id: id,
            frameInfo: frameInfo,
            frameKey: frameKey,
            enableHighAccuracy: options.enableHighAccuracy,
            maximumAge: options.maximumAge
        )

        switch locationManager.authorizationStatus {
        case .notDetermined:
            pendingCurrent.append(request)
            locationManager.requestWhenInUseAuthorization()
        case .denied, .restricted:
            reject(id: id, frameInfo: frameInfo, code: 1, message: "User denied Geolocation")
        case .authorizedWhenInUse, .authorizedAlways:
            pendingCurrent.append(request)
            scheduleCurrentRequests()
        @unknown default:
            reject(id: id, frameInfo: frameInfo, code: 2, message: "Position unavailable")
        }
    }

    private func handleWatchPosition(id: Int, frameInfo: WKFrameInfo, frameKey: String, options: Options) {
        watches.removeAll { $0.id == id && $0.frameKey == frameKey }
        let request = WatchRequest(
            id: id,
            frameInfo: frameInfo,
            frameKey: frameKey,
            enableHighAccuracy: options.enableHighAccuracy
        )

        switch locationManager.authorizationStatus {
        case .notDetermined:
            watches.append(request)
            locationManager.requestWhenInUseAuthorization()
        case .denied, .restricted:
            reject(id: id, frameInfo: frameInfo, code: 1, message: "User denied Geolocation")
        case .authorizedWhenInUse, .authorizedAlways:
            watches.append(request)
            updateAccuracy()
            locationManager.startUpdatingLocation()
        @unknown default:
            reject(id: id, frameInfo: frameInfo, code: 2, message: "Position unavailable")
        }
    }

    private func handlePermissionState(id: Int, frameInfo: WKFrameInfo) {
        let state: String
        switch locationManager.authorizationStatus {
        case .notDetermined:
            state = "prompt"
        case .denied, .restricted:
            state = "denied"
        case .authorizedWhenInUse, .authorizedAlways:
            state = "granted"
        @unknown default:
            state = "prompt"
        }
        let payload: [String: Any] = ["state": state]
        guard let json = jsonString(for: payload) else { return }
        let js = "window.__hemocioneGeolocation.resolve(\(id), \(json))"
        evaluate(js, in: frameInfo)
    }

    private func clearWatch(id: Int, frameKey: String) {
        watches.removeAll { $0.id == id && $0.frameKey == frameKey }
        updateLocationUpdates()
    }

    private func clearAll(frameKey: String) {
        pendingCurrent.removeAll { $0.frameKey == frameKey }
        watches.removeAll { $0.frameKey == frameKey }
        updateLocationUpdates()
    }

    private func scheduleCurrentRequests() {
        guard isAuthorized else { return }

        if let location = lastLocation {
            let now = Date()
            var remaining: [CurrentRequest] = []
            for request in pendingCurrent {
                if let maximumAge = request.maximumAge,
                   maximumAge >= 0,
                   now.timeIntervalSince(location.timestamp) <= maximumAge {
                    resolve(request: request, location: location)
                } else {
                    remaining.append(request)
                }
            }
            pendingCurrent = remaining
        }

        guard !pendingCurrent.isEmpty else { return }
        updateAccuracy()
        if !isRequestingLocation {
            isRequestingLocation = true
            locationManager.requestLocation()
        }
    }

    private func updateLocationUpdates() {
        updateAccuracy()
        if watches.isEmpty {
            locationManager.stopUpdatingLocation()
        } else if isAuthorized {
            locationManager.startUpdatingLocation()
        }
    }

    private func updateAccuracy() {
        let highAccuracy = pendingCurrent.contains { $0.enableHighAccuracy }
            || watches.contains { $0.enableHighAccuracy }
        locationManager.desiredAccuracy = highAccuracy ? kCLLocationAccuracyBest : kCLLocationAccuracyHundredMeters
    }

    // MARK: - CLLocationManagerDelegate

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        switch manager.authorizationStatus {
        case .authorizedWhenInUse, .authorizedAlways:
            if !pendingCurrent.isEmpty {
                scheduleCurrentRequests()
            }
            if !watches.isEmpty {
                updateAccuracy()
                manager.startUpdatingLocation()
            }
        case .denied, .restricted:
            let pending = pendingCurrent
            pendingCurrent.removeAll()
            for request in pending {
                reject(id: request.id, frameInfo: request.frameInfo, code: 1, message: "User denied Geolocation")
            }
            let pendingWatches = watches
            watches.removeAll()
            for watch in pendingWatches {
                reject(id: watch.id, frameInfo: watch.frameInfo, code: 1, message: "User denied Geolocation")
            }
            manager.stopUpdatingLocation()
        case .notDetermined:
            break
        @unknown default:
            break
        }
    }

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard let location = locations.last else { return }
        lastLocation = location

        let pending = pendingCurrent
        pendingCurrent.removeAll()
        isRequestingLocation = false
        for request in pending {
            resolve(request: request, location: location)
        }

        let activeWatches = watches
        for watch in activeWatches {
            resolveWatch(watch, location: location)
        }
    }

    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        let denied: Bool
        if let clError = error as? CLError, clError.code == .denied {
            denied = true
        } else {
            denied = false
        }
        let code = denied ? 1 : 2
        let message: String
        if denied {
            message = "User denied Geolocation"
        } else if error.localizedDescription.isEmpty {
            message = "Position unavailable"
        } else {
            message = error.localizedDescription
        }

        let pending = pendingCurrent
        pendingCurrent.removeAll()
        isRequestingLocation = false
        for request in pending {
            reject(id: request.id, frameInfo: request.frameInfo, code: code, message: message)
        }

        let failedWatches = watches
        watches.removeAll()
        for watch in failedWatches {
            reject(id: watch.id, frameInfo: watch.frameInfo, code: code, message: message)
        }

        manager.stopUpdatingLocation()
        updateAccuracy()
    }

    // MARK: - Responses

    private func resolve(request: CurrentRequest, location: CLLocation) {
        guard let payload = positionPayload(location) else { return }
        let js = "window.__hemocioneGeolocation.resolve(\(request.id), \(payload))"
        evaluate(js, in: request.frameInfo)
    }

    private func resolveWatch(_ watch: WatchRequest, location: CLLocation) {
        guard let payload = positionPayload(location) else { return }
        let js = "window.__hemocioneGeolocation.resolve(\(watch.id), \(payload))"
        evaluate(js, in: watch.frameInfo) { [weak self] in
            guard let self = self else { return }
            self.watches.removeAll { $0.id == watch.id && $0.frameKey == watch.frameKey }
            self.updateLocationUpdates()
        }
    }

    private func reject(id: Int, frameInfo: WKFrameInfo, code: Int, message: String) {
        let payload: [String: Any] = [
            "code": code,
            "message": message
        ]
        guard let json = jsonString(for: payload) else { return }
        let js = "window.__hemocioneGeolocation.reject(\(id), \(json))"
        evaluate(js, in: frameInfo)
    }

    private func positionPayload(_ location: CLLocation) -> String? {
        let verticalAccuracy = location.verticalAccuracy
        let hasAltitude = verticalAccuracy >= 0
        let altitude: Any = hasAltitude ? location.altitude : NSNull()
        let altitudeAccuracy: Any = hasAltitude ? verticalAccuracy : NSNull()
        let heading: Any = location.course >= 0 ? location.course : NSNull()
        let speed: Any = location.speed >= 0 ? location.speed : NSNull()

        let coords: [String: Any] = [
            "latitude": location.coordinate.latitude,
            "longitude": location.coordinate.longitude,
            "accuracy": location.horizontalAccuracy,
            "altitude": altitude,
            "altitudeAccuracy": altitudeAccuracy,
            "heading": heading,
            "speed": speed
        ]
        let payload: [String: Any] = [
            "coords": coords,
            "timestamp": Int(location.timestamp.timeIntervalSince1970 * 1000)
        ]
        return jsonString(for: payload)
    }

    private func jsonString(for object: [String: Any]) -> String? {
        guard JSONSerialization.isValidJSONObject(object),
              let data = try? JSONSerialization.data(withJSONObject: object, options: []),
              let string = String(data: data, encoding: .utf8) else {
            return nil
        }
        return string
    }

    private func evaluate(_ js: String, in frameInfo: WKFrameInfo, onFailure: (() -> Void)? = nil) {
        let run = { [weak self] in
            guard let self = self, let webView = self.webView else {
                onFailure?()
                return
            }
            webView.evaluateJavaScript(js, in: frameInfo, in: .page) { result in
                if case .failure = result {
                    DispatchQueue.main.async {
                        onFailure?()
                    }
                }
            }
        }

        if Thread.isMainThread {
            run()
        } else {
            DispatchQueue.main.async(execute: run)
        }
    }
}
