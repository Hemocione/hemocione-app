import UIKit
import Capacitor
import WebKit
import CoreLocation

final class GeolocationBridge: NSObject, WKScriptMessageHandler, CLLocationManagerDelegate {

    static let contentWorld = WKContentWorld.world(name: "hemocioneGeolocation")

    private static let allowedFrameOrigins: Set<String> = [
        "https://ondedoar.hemocione.com.br",
        "https://copa.hemocione.com.br"
    ]

    private struct Options {
        let enableHighAccuracy: Bool
        let maximumAge: TimeInterval?
    }

    private struct RequestKey: Hashable {
        let doc: String
        let id: Int
    }

    private struct CurrentRequest {
        let doc: String
        let id: Int
        let frame: String
        let frameInfo: WKFrameInfo
        let origin: String
        let enableHighAccuracy: Bool
        let maximumAge: TimeInterval?
        var acquisitionStarted: Bool
    }

    private struct WatchRequest {
        let doc: String
        let id: Int
        let frame: String
        let frameInfo: WKFrameInfo
        let origin: String
        let enableHighAccuracy: Bool
    }

    private let locationManager = CLLocationManager()
    private weak var webView: WKWebView?

    private var pendingCurrent: [CurrentRequest] = []
    private var watches: [WatchRequest] = []
    private var inFlightCurrent: Set<RequestKey> = []
    private var cancelledCurrent: Set<RequestKey> = []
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
        if action == "framesChanged" {
            handleFramesChanged(message)
            return
        }
        guard let doc = body["doc"] as? String,
              isValidDocumentID(doc) else { return }
        guard let frame = body["frame"] as? String,
              isValidFrameName(frame) else { return }

        let webView = message.webView
        self.webView = webView

        let id = parseID(body["id"])
        let frameInfo = message.frameInfo
        guard let origin = allowedOrigin(for: frameInfo, webView: webView) else {
            if let id = id {
                reject(doc: doc, id: id, frameInfo: frameInfo, code: 1, message: "Origin not allowed")
            }
            return
        }

        switch action {
        case "clearAll":
            let removed = dropDocument(doc)
            NSLog(
                "[hemocione-geo] clearAll doc=%@ removed current=%d watches=%d",
                Self.shortDoc(doc),
                removed.current,
                removed.watches
            )
        case "staleDelivery":
            guard let staleDoc = body["staleDoc"] as? String,
                  isValidDocumentID(staleDoc) else { return }
            _ = dropDocument(staleDoc)
            NSLog("[hemocione-geo] stale delivery dropped")
        case "clearWatch":
            guard let id = id else { return }
            clearWatch(doc: doc, id: id)
        case "cancel":
            guard let id = id else { return }
            cancelPending(doc: doc, id: id)
        case "getCurrentPosition":
            guard let id = id else { return }
            let options = parseOptions(body["options"])
            let request = CurrentRequest(
                doc: doc,
                id: id,
                frame: frame,
                frameInfo: frameInfo,
                origin: origin,
                enableHighAccuracy: options.enableHighAccuracy,
                maximumAge: options.maximumAge,
                acquisitionStarted: false
            )
            verifyActiveFrame(origin: origin, frame: frame) { [weak self] active in
                guard let self = self else { return }
                guard active else {
                    NSLog("[hemocione-geo] frame not active at request, dropped doc=%@ id=%d", Self.shortDoc(doc), id)
                    self.reject(doc: doc, id: id, frameInfo: frameInfo, code: 2, message: "Frame not active")
                    return
                }
                NSLog("[hemocione-geo] request accepted action=%@ doc=%@ id=%d", action, Self.shortDoc(doc), id)
                self.handleGetCurrentPosition(request)
            }
        case "watchPosition":
            guard let id = id else { return }
            let options = parseOptions(body["options"])
            let request = WatchRequest(
                doc: doc,
                id: id,
                frame: frame,
                frameInfo: frameInfo,
                origin: origin,
                enableHighAccuracy: options.enableHighAccuracy
            )
            verifyActiveFrame(origin: origin, frame: frame) { [weak self] active in
                guard let self = self else { return }
                guard active else {
                    NSLog("[hemocione-geo] frame not active at request, dropped doc=%@ id=%d", Self.shortDoc(doc), id)
                    self.reject(doc: doc, id: id, frameInfo: frameInfo, code: 2, message: "Frame not active")
                    return
                }
                NSLog("[hemocione-geo] request accepted action=%@ doc=%@ id=%d", action, Self.shortDoc(doc), id)
                self.handleWatchPosition(request)
            }
        case "permissionState":
            guard let id = id else { return }
            handlePermissionState(doc: doc, id: id, frameInfo: frameInfo)
        default:
            return
        }
    }

    // MARK: - Route changes

    private func handleFramesChanged(_ message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame,
              let webView = message.webView,
              let pageURL = webView.url,
              pageURL.scheme?.lowercased() == "capacitor",
              pageURL.host?.lowercased() == "localhost" else {
            return
        }
        self.webView = webView
        revalidateAll { current, watches in
            NSLog("[hemocione-geo] framesChanged dropped current=%d watches=%d", current, watches)
        }
    }

    /// Checks every pending request and watch against the active, delegated iframe.
    /// Drops the ones whose iframe left the active route. Calls completion with the counts.
    private func revalidateAll(completion: @escaping (Int, Int) -> Void) {
        let currentSnapshot = pendingCurrent
        let watchSnapshot = watches
        guard !currentSnapshot.isEmpty || !watchSnapshot.isEmpty else {
            completion(0, 0)
            return
        }

        let group = DispatchGroup()
        var inactiveCurrent: [RequestKey] = []
        var inactiveWatches: [RequestKey] = []

        for request in currentSnapshot {
            group.enter()
            verifyActiveFrame(origin: request.origin, frame: request.frame) { active in
                if !active {
                    inactiveCurrent.append(RequestKey(doc: request.doc, id: request.id))
                }
                group.leave()
            }
        }
        for watch in watchSnapshot {
            group.enter()
            verifyActiveFrame(origin: watch.origin, frame: watch.frame) { active in
                if !active {
                    inactiveWatches.append(RequestKey(doc: watch.doc, id: watch.id))
                }
                group.leave()
            }
        }

        group.notify(queue: .main) { [weak self] in
            guard let self = self else { return }
            let currentSet = Set(inactiveCurrent)
            let watchSet = Set(inactiveWatches)
            let droppedCurrent = self.pendingCurrent.filter { currentSet.contains(RequestKey(doc: $0.doc, id: $0.id)) }
            self.pendingCurrent.removeAll { currentSet.contains(RequestKey(doc: $0.doc, id: $0.id)) }
            let droppedWatches = self.watches.filter { watchSet.contains(RequestKey(doc: $0.doc, id: $0.id)) }
            self.watches.removeAll { watchSet.contains(RequestKey(doc: $0.doc, id: $0.id)) }
            for request in droppedCurrent {
                self.reject(doc: request.doc, id: request.id, frameInfo: request.frameInfo, code: 2, message: "Frame not active")
            }
            for watch in droppedWatches {
                self.reject(doc: watch.doc, id: watch.id, frameInfo: watch.frameInfo, code: 2, message: "Frame not active")
            }
            self.updateLocationUpdates()
            completion(droppedCurrent.count, droppedWatches.count)
        }
    }

    // MARK: - Message parsing

    private static func shortDoc(_ doc: String) -> String {
        return String(doc.prefix(6))
    }

    private func parseID(_ raw: Any?) -> Int? {
        if let number = raw as? NSNumber {
            return number.intValue
        }
        if let intValue = raw as? Int {
            return intValue
        }
        return nil
    }

    // MARK: - Access control

    private func isValidDocumentID(_ doc: String) -> Bool {
        let bytes = Array(doc.utf8)
        guard bytes.count == 32 else { return false }
        for byte in bytes {
            let isDigit = byte >= 48 && byte <= 57
            let isLowerHex = byte >= 97 && byte <= 102
            let isUpperHex = byte >= 65 && byte <= 70
            if !isDigit && !isLowerHex && !isUpperHex {
                return false
            }
        }
        return true
    }

    private func isValidFrameName(_ frame: String) -> Bool {
        let prefix = "hemocione-frame-"
        guard frame.hasPrefix(prefix) else { return false }
        let suffix = Array(frame.dropFirst(prefix.count).utf8)
        guard suffix.count == 16 else { return false }
        for byte in suffix {
            let isDigit = byte >= 48 && byte <= 57
            let isLowerHex = byte >= 97 && byte <= 102
            if !isDigit && !isLowerHex {
                return false
            }
        }
        return true
    }

    private func allowedOrigin(for frameInfo: WKFrameInfo, webView: WKWebView?) -> String? {
        guard frameInfo.isMainFrame == false else { return nil }

        let origin = frameInfo.securityOrigin
        guard origin.protocol.lowercased() == "https" else { return nil }
        guard origin.port == 0 || origin.port == 443 else { return nil }

        let originString = "https://\(origin.host.lowercased())"
        guard Self.allowedFrameOrigins.contains(originString) else { return nil }

        guard let pageURL = webView?.url,
              let pageScheme = pageURL.scheme?.lowercased(),
              let pageHost = pageURL.host?.lowercased(),
              pageScheme == "capacitor",
              pageHost == "localhost" else {
            return nil
        }

        return originString
    }

    private func parseOptions(_ raw: Any?) -> Options {
        guard let dict = raw as? [String: Any] else {
            return Options(enableHighAccuracy: false, maximumAge: nil)
        }
        let highAccuracy = (dict["enableHighAccuracy"] as? NSNumber)?.boolValue ?? false
        let maximumAgeMs = (dict["maximumAge"] as? NSNumber)?.doubleValue
        let maximumAge: TimeInterval?
        if let maximumAgeMs = maximumAgeMs, maximumAgeMs.isFinite, maximumAgeMs > 0 {
            maximumAge = maximumAgeMs / 1000
        } else {
            maximumAge = nil
        }
        return Options(enableHighAccuracy: highAccuracy, maximumAge: maximumAge)
    }

    // MARK: - Request handling

    private func handleGetCurrentPosition(_ request: CurrentRequest) {
        let doc = request.doc
        let id = request.id
        let frameInfo = request.frameInfo

        switch locationManager.authorizationStatus {
        case .notDetermined:
            pendingCurrent.append(request)
            locationManager.requestWhenInUseAuthorization()
        case .denied, .restricted:
            reject(doc: doc, id: id, frameInfo: frameInfo, code: 1, message: "User denied Geolocation")
        case .authorizedWhenInUse, .authorizedAlways:
            pendingCurrent.append(request)
            scheduleCurrentRequests()
        @unknown default:
            reject(doc: doc, id: id, frameInfo: frameInfo, code: 2, message: "Position unavailable")
        }
    }

    private func handleWatchPosition(_ request: WatchRequest) {
        watches.removeAll { $0.doc == request.doc && $0.id == request.id }
        let doc = request.doc
        let id = request.id
        let frameInfo = request.frameInfo

        switch locationManager.authorizationStatus {
        case .notDetermined:
            watches.append(request)
            locationManager.requestWhenInUseAuthorization()
        case .denied, .restricted:
            reject(doc: doc, id: id, frameInfo: frameInfo, code: 1, message: "User denied Geolocation")
        case .authorizedWhenInUse, .authorizedAlways:
            watches.append(request)
            updateAccuracy()
            locationManager.startUpdatingLocation()
        @unknown default:
            reject(doc: doc, id: id, frameInfo: frameInfo, code: 2, message: "Position unavailable")
        }
    }

    private func handlePermissionState(doc: String, id: Int, frameInfo: WKFrameInfo) {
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
        deliver(
            doc: doc,
            frameInfo: frameInfo,
            type: "resolve",
            id: id,
            payload: ["state": state]
        )
    }

    private func clearWatch(doc: String, id: Int) {
        watches.removeAll { $0.doc == doc && $0.id == id }
        updateLocationUpdates()
    }

    private func dropDocument(_ doc: String) -> (current: Int, watches: Int) {
        let currentKeys = Set(pendingCurrent.filter { $0.doc == doc }.map { RequestKey(doc: $0.doc, id: $0.id) })
            .union(inFlightCurrent.filter { $0.doc == doc })
        let watchCount = watches.filter { $0.doc == doc }.count

        for request in pendingCurrent where request.doc == doc {
            cancelledCurrent.insert(RequestKey(doc: doc, id: request.id))
        }
        for key in inFlightCurrent where key.doc == doc {
            cancelledCurrent.insert(key)
        }
        pendingCurrent.removeAll { $0.doc == doc }
        watches.removeAll { $0.doc == doc }
        inFlightCurrent = inFlightCurrent.filter { $0.doc != doc }
        updateLocationUpdates()
        return (current: currentKeys.count, watches: watchCount)
    }

    private func cancelPending(doc: String, id: Int) {
        let key = RequestKey(doc: doc, id: id)
        let wasTracked = pendingCurrent.contains { $0.doc == doc && $0.id == id }
            || inFlightCurrent.contains(key)
        pendingCurrent.removeAll { $0.doc == doc && $0.id == id }
        if wasTracked {
            cancelledCurrent.insert(key)
        }
        updateAccuracy()
    }

    private func scheduleCurrentRequests() {
        guard isAuthorized else { return }

        if let location = lastLocation {
            let now = Date()
            var remaining: [CurrentRequest] = []
            for request in pendingCurrent {
                if let maximumAge = request.maximumAge,
                   now.timeIntervalSince(location.timestamp) <= maximumAge {
                    deliverCurrent(request, location: location)
                } else {
                    remaining.append(request)
                }
            }
            pendingCurrent = remaining
        }

        guard !pendingCurrent.isEmpty else { return }
        updateAccuracy()
        for index in pendingCurrent.indices where !pendingCurrent[index].acquisitionStarted {
            pendingCurrent[index].acquisitionStarted = true
            let request = pendingCurrent[index]
            acquiring(doc: request.doc, id: request.id, frameInfo: request.frameInfo)
        }
        if !isRequestingLocation {
            isRequestingLocation = true
            locationManager.requestLocation()
        }
    }

    private func updateLocationUpdates() {
        updateAccuracy()
        switch decide(
            watchCount: watches.count,
            pendingCurrentCount: pendingCurrent.count,
            authorized: isAuthorized
        ) {
        case .startContinuous:
            locationManager.startUpdatingLocation()
        case .waitForAuthorization, .keepOneShot:
            break
        case .stopAll:
            locationManager.stopUpdatingLocation()
            isRequestingLocation = false
        }
    }

    private func updateAccuracy() {
        let highAccuracy = pendingCurrent.contains { $0.enableHighAccuracy }
            || watches.contains { $0.enableHighAccuracy }
        locationManager.desiredAccuracy = highAccuracy ? kCLLocationAccuracyBest : kCLLocationAccuracyHundredMeters
    }

    // MARK: - Active frame check

    private static let frameCheckSource: String? = {
        guard let url = Bundle.main.url(forResource: "GeolocationFrameCheck", withExtension: "js") else {
            return nil
        }
        return try? String(contentsOf: url, encoding: .utf8)
    }()

    /// Runs GeolocationFrameCheck.js in the main frame, in the isolated world, so the
    /// page cannot replace the DOM helpers it uses.
    private func verifyActiveFrame(origin: String, frame: String, completion: @escaping (Bool) -> Void) {
        let done: (Bool) -> Void = { active in
            if Thread.isMainThread {
                completion(active)
            } else {
                DispatchQueue.main.async {
                    completion(active)
                }
            }
        }

        guard let checkSource = Self.frameCheckSource else {
            done(false)
            return
        }
        let body = checkSource + "\nreturn hemocioneGeolocationFrameActive(document, window, origin, frame);"

        let run = { [weak self] in
            guard let self = self, let webView = self.webView else {
                done(false)
                return
            }
            webView.callAsyncJavaScript(
                body,
                arguments: ["origin": origin, "frame": frame],
                in: nil,
                in: Self.contentWorld
            ) { result in
                switch result {
                case .success(let value):
                    if let number = value as? NSNumber {
                        done(number.boolValue)
                    } else if let boolValue = value as? Bool {
                        done(boolValue)
                    } else {
                        done(false)
                    }
                case .failure:
                    done(false)
                }
            }
        }

        if Thread.isMainThread {
            run()
        } else {
            DispatchQueue.main.async(execute: run)
        }
    }

    // MARK: - CLLocationManagerDelegate

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        switch manager.authorizationStatus {
        case .authorizedWhenInUse, .authorizedAlways:
            // The route can change while the system alert is open. Check every
            // request again before the acquisition starts.
            revalidateAll { [weak self] current, watches in
                guard let self = self else { return }
                if current > 0 || watches > 0 {
                    NSLog("[hemocione-geo] after consent dropped current=%d watches=%d", current, watches)
                }
                if !self.pendingCurrent.isEmpty {
                    self.scheduleCurrentRequests()
                }
                if !self.watches.isEmpty {
                    self.updateAccuracy()
                    self.locationManager.startUpdatingLocation()
                }
            }
        case .denied, .restricted:
            let pending = pendingCurrent
            pendingCurrent.removeAll()
            for request in pending {
                reject(doc: request.doc, id: request.id, frameInfo: request.frameInfo, code: 1, message: "User denied Geolocation")
            }
            let pendingWatches = watches
            watches.removeAll()
            for watch in pendingWatches {
                reject(doc: watch.doc, id: watch.id, frameInfo: watch.frameInfo, code: 1, message: "User denied Geolocation")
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
            deliverCurrent(request, location: location)
        }

        let activeWatches = watches
        for watch in activeWatches {
            deliverWatch(watch, location: location)
        }
        updateLocationUpdates()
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
            reject(doc: request.doc, id: request.id, frameInfo: request.frameInfo, code: code, message: message)
        }

        let failedWatches = watches
        watches.removeAll()
        for watch in failedWatches {
            reject(doc: watch.doc, id: watch.id, frameInfo: watch.frameInfo, code: code, message: message)
        }

        manager.stopUpdatingLocation()
        updateAccuracy()
    }

    // MARK: - Responses

    private func deliverCurrent(_ request: CurrentRequest, location: CLLocation) {
        let key = RequestKey(doc: request.doc, id: request.id)
        inFlightCurrent.insert(key)
        verifyActiveFrame(origin: request.origin, frame: request.frame) { [weak self] active in
            guard let self = self else { return }
            self.inFlightCurrent.remove(key)
            let wasCancelled = self.cancelledCurrent.remove(key) != nil
            guard !wasCancelled else {
                NSLog("[hemocione-geo] delivery dropped, cancelled doc=%@ id=%d", Self.shortDoc(request.doc), request.id)
                return
            }
            guard active else {
                NSLog("[hemocione-geo] frame not active at delivery, dropped doc=%@ id=%d", Self.shortDoc(request.doc), request.id)
                return
            }
            self.resolve(request: request, location: location)
        }
    }

    private func deliverWatch(_ watch: WatchRequest, location: CLLocation) {
        verifyActiveFrame(origin: watch.origin, frame: watch.frame) { [weak self] active in
            guard let self = self else { return }
            guard self.watches.contains(where: { $0.doc == watch.doc && $0.id == watch.id }) else {
                NSLog("[hemocione-geo] delivery dropped, watch removed doc=%@ id=%d", Self.shortDoc(watch.doc), watch.id)
                return
            }
            guard active else {
                NSLog("[hemocione-geo] frame not active at delivery, dropped doc=%@ id=%d", Self.shortDoc(watch.doc), watch.id)
                self.watches.removeAll { $0.doc == watch.doc && $0.id == watch.id }
                self.updateLocationUpdates()
                return
            }
            self.resolveWatch(watch, location: location)
        }
    }

    private func resolve(request: CurrentRequest, location: CLLocation) {
        deliver(
            doc: request.doc,
            frameInfo: request.frameInfo,
            type: "resolve",
            id: request.id,
            payload: positionPayload(location)
        )
    }

    private func resolveWatch(_ watch: WatchRequest, location: CLLocation) {
        deliver(
            doc: watch.doc,
            frameInfo: watch.frameInfo,
            type: "resolve",
            id: watch.id,
            payload: positionPayload(location)
        ) { [weak self] in
            guard let self = self else { return }
            self.clearWatch(doc: watch.doc, id: watch.id)
        }
    }

    private func reject(doc: String, id: Int, frameInfo: WKFrameInfo, code: Int, message: String) {
        deliver(
            doc: doc,
            frameInfo: frameInfo,
            type: "reject",
            id: id,
            payload: [
                "code": code,
                "message": message
            ]
        )
    }

    private func acquiring(doc: String, id: Int, frameInfo: WKFrameInfo) {
        deliver(doc: doc, frameInfo: frameInfo, type: "acquiring", id: id, payload: NSNull()) { [weak self] in
            guard let self = self else { return }
            self.cancelPending(doc: doc, id: id)
        }
    }

    private func deliver(
        doc: String,
        frameInfo: WKFrameInfo,
        type: String,
        id: Int,
        payload: Any,
        onFailure: (() -> Void)? = nil
    ) {
        let message: [String: Any] = [
            "type": type,
            "id": id,
            "payload": payload
        ]
        guard let messageJSON = jsonString(for: message),
              let messageJSONFragment = jsonFragment(messageJSON),
              let docJSON = jsonFragment(doc) else {
            NSLog("[hemocione-geo] delivery failed, dropped doc=%@ id=%d error=%@", Self.shortDoc(doc), id, "json encoding failed")
            onFailure?()
            return
        }
        let js = "window.__hemocioneGeolocationDeliver(\(docJSON), \(messageJSONFragment))"
        evaluate(js, in: frameInfo, doc: doc, id: id, type: type, onFailure: onFailure)
    }

    private func positionPayload(_ location: CLLocation) -> [String: Any] {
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
        return [
            "coords": coords,
            "timestamp": Int(location.timestamp.timeIntervalSince1970 * 1000)
        ]
    }

    private func jsonString(for object: [String: Any]) -> String? {
        guard JSONSerialization.isValidJSONObject(object),
              let data = try? JSONSerialization.data(withJSONObject: object, options: []),
              let string = String(data: data, encoding: .utf8) else {
            return nil
        }
        return string
    }

    private func jsonFragment(_ value: Any) -> String? {
        guard let data = try? JSONSerialization.data(withJSONObject: value, options: [.fragmentsAllowed]),
              let string = String(data: data, encoding: .utf8) else {
            return nil
        }
        return string
    }

    private func evaluate(
        _ js: String,
        in frameInfo: WKFrameInfo,
        doc: String,
        id: Int,
        type: String,
        onFailure: (() -> Void)? = nil
    ) {
        let run: () -> Void = { [weak self] in
            guard let self = self, let webView = self.webView else {
                NSLog("[hemocione-geo] delivery failed, dropped doc=%@ id=%d error=%@", Self.shortDoc(doc), id, "webview unavailable")
                onFailure?()
                return
            }
            webView.evaluateJavaScript(js, in: frameInfo, in: Self.contentWorld) { result in
                self.handleEvaluationResult(result, type: type, doc: doc, id: id, onFailure: onFailure)
            }
        }

        if Thread.isMainThread {
            run()
        } else {
            DispatchQueue.main.async(execute: run)
        }
    }

    private func handleEvaluationResult(
        _ result: Result<Any, Error>,
        type: String,
        doc: String,
        id: Int,
        onFailure: (() -> Void)?
    ) {
        switch result {
        case .failure(let error):
            NSLog("[hemocione-geo] delivery failed, dropped doc=%@ id=%d error=%@", Self.shortDoc(doc), id, error.localizedDescription)
            DispatchQueue.main.async {
                onFailure?()
            }
        case .success(_):
            NSLog("[hemocione-geo] delivered type=%@ doc=%@ id=%d", type, Self.shortDoc(doc), id)
        }
    }
}
