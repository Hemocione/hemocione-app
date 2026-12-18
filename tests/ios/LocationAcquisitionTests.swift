// Run on Mac:
// ssh mac 'rm -rf /tmp/lacq && mkdir /tmp/lacq'
// scp ios/App/App/LocationUpdatePolicy.swift ios/App/App/LocationAcquisition.swift tests/ios/LocationAcquisitionTests.swift mac:/tmp/lacq/
// ssh mac 'cd /tmp/lacq && cp LocationAcquisitionTests.swift main.swift && xcrun swiftc -o t LocationUpdatePolicy.swift LocationAcquisition.swift main.swift && ./t'
import CoreLocation
import Foundation

final class FakeManager: LocationManaging {
    var desiredAccuracy: CLLocationAccuracy = kCLLocationAccuracyHundredMeters
    var requests = 0
    var starts = 0
    var stops = 0

    func requestLocation() { requests += 1 }
    func startUpdatingLocation() { starts += 1 }
    func stopUpdatingLocation() { stops += 1 }
}

var passed = 0

func check(_ condition: Bool, _ name: String) {
    guard condition else { fatalError("FAIL: \(name)") }
    passed += 1
}

// (a) one authorized pending request starts one acquisition.
do {
    let manager = FakeManager()
    let acquisition = LocationAcquisition(manager: manager)
    acquisition.sync(watchCount: 0, pendingCurrentCount: 1, authorized: true, highAccuracy: false)
    check(manager.requests == 1, "one pending request starts requestLocation")
    check(acquisition.isRequestingOneShot, "flag is set while requesting")

    // (b) a DOM mutation during a slow capture syncs again with the same request.
    acquisition.sync(watchCount: 0, pendingCurrentCount: 1, authorized: true, highAccuracy: false)
    check(manager.requests == 1, "resync keeps the running request")
    check(manager.stops == 0, "resync does not cancel the running request")

    // (c) the page cancels the last request (timeout).
    acquisition.sync(watchCount: 0, pendingCurrentCount: 0, authorized: true, highAccuracy: false)
    check(manager.stops == 1, "cancel of the last request stops Core Location")
    check(!acquisition.isRequestingOneShot, "cancel clears the flag")

    // (d) a second request before any callback of the cancelled one.
    acquisition.sync(watchCount: 0, pendingCurrentCount: 1, authorized: true, highAccuracy: false)
    check(manager.requests == 2, "second request after cancel starts a new acquisition")
}

// (e) a watch runs continuous updates; removing it with a pending one-shot stops the
// continuous updates and gives the one-shot its own request.
do {
    let manager = FakeManager()
    let acquisition = LocationAcquisition(manager: manager)
    acquisition.sync(watchCount: 1, pendingCurrentCount: 0, authorized: true, highAccuracy: true)
    check(manager.starts == 1, "watch starts continuous updates")
    check(manager.desiredAccuracy == kCLLocationAccuracyBest, "high accuracy applied")
    acquisition.sync(watchCount: 0, pendingCurrentCount: 1, authorized: true, highAccuracy: false)
    check(manager.stops == 1, "removing the watch stops continuous updates")
    check(manager.requests == 1, "the pending one-shot gets its own request")
}

// (f) a location arrives and nothing is pending: stop everything.
do {
    let manager = FakeManager()
    let acquisition = LocationAcquisition(manager: manager)
    acquisition.sync(watchCount: 0, pendingCurrentCount: 1, authorized: true, highAccuracy: false)
    acquisition.locationArrived()
    acquisition.sync(watchCount: 0, pendingCurrentCount: 0, authorized: true, highAccuracy: false)
    check(!acquisition.isRequestingOneShot, "flag cleared after the location")
    check(manager.stops == 1, "nothing pending stops Core Location")
    acquisition.sync(watchCount: 0, pendingCurrentCount: 1, authorized: true, highAccuracy: false)
    check(manager.requests == 2, "a later request starts again")
}

// (g) not authorized: no request, no start.
do {
    let manager = FakeManager()
    let acquisition = LocationAcquisition(manager: manager)
    acquisition.sync(watchCount: 0, pendingCurrentCount: 1, authorized: false, highAccuracy: false)
    acquisition.sync(watchCount: 1, pendingCurrentCount: 0, authorized: false, highAccuracy: false)
    check(manager.requests == 0 && manager.starts == 0, "nothing starts before authorization")
}

// (h) a failure clears the flag so the next request starts again.
do {
    let manager = FakeManager()
    let acquisition = LocationAcquisition(manager: manager)
    acquisition.sync(watchCount: 0, pendingCurrentCount: 1, authorized: true, highAccuracy: false)
    acquisition.acquisitionFailed()
    acquisition.sync(watchCount: 0, pendingCurrentCount: 1, authorized: true, highAccuracy: false)
    check(manager.requests == 2, "request after failure starts again")
}

print("OK \(passed)")
