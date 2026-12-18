import CoreLocation
import Foundation

/// The Core Location calls that LocationAcquisition makes. CLLocationManager conforms;
/// tests use a fake.
protocol LocationManaging: AnyObject {
    var desiredAccuracy: CLLocationAccuracy { get set }
    func requestLocation()
    func startUpdatingLocation()
    func stopUpdatingLocation()
}

extension CLLocationManager: LocationManaging {}

/// Owns the acquisition state. Every change to the pending requests or watches ends
/// in sync(...), so a cancel, a drop or a new request always reaches Core Location.
final class LocationAcquisition {
    private let manager: LocationManaging
    private(set) var isRequestingOneShot = false
    private(set) var isContinuous = false

    init(manager: LocationManaging) {
        self.manager = manager
    }

    func sync(watchCount: Int, pendingCurrentCount: Int, authorized: Bool, highAccuracy: Bool) {
        manager.desiredAccuracy = highAccuracy ? kCLLocationAccuracyBest : kCLLocationAccuracyHundredMeters

        switch decide(watchCount: watchCount, pendingCurrentCount: pendingCurrentCount, authorized: authorized) {
        case .startContinuous:
            // Continuous updates also serve pending one-shot requests.
            manager.startUpdatingLocation()
            isContinuous = true
            isRequestingOneShot = false
        case .waitForAuthorization:
            break
        case .keepOneShot:
            guard authorized else { return }
            if isContinuous {
                manager.stopUpdatingLocation()
                isContinuous = false
            }
            if !isRequestingOneShot {
                manager.requestLocation()
                isRequestingOneShot = true
            }
        case .stopAll:
            // stopUpdatingLocation also cancels a running requestLocation.
            manager.stopUpdatingLocation()
            isContinuous = false
            isRequestingOneShot = false
        }
    }

    func locationArrived() {
        isRequestingOneShot = false
    }

    func acquisitionFailed() {
        isRequestingOneShot = false
        isContinuous = false
    }
}
