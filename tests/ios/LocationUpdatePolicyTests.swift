// Run on Mac:
// ssh mac 'cd /tmp && rm -rf lup && mkdir lup'
// scp ios/App/App/LocationUpdatePolicy.swift tests/ios/LocationUpdatePolicyTests.swift mac:/tmp/lup/
// ssh mac 'xcrun swiftc -o /tmp/lup/t /tmp/lup/LocationUpdatePolicy.swift /tmp/lup/LocationUpdatePolicyTests.swift && /tmp/lup/t'
import Foundation

var passed = 0

func expect(_ actual: LocationUpdateDecision, _ expected: LocationUpdateDecision, _ name: String) {
    switch (actual, expected) {
    case (.startContinuous, .startContinuous),
         (.waitForAuthorization, .waitForAuthorization),
         (.keepOneShot, .keepOneShot),
         (.stopAll, .stopAll):
        passed += 1
    default:
        fatalError("FAIL: \(name)")
    }
}

@main
enum LocationUpdatePolicyTests {
    static func main() {
        expect(decide(watchCount: 1, pendingCurrentCount: 0, authorized: true), .startContinuous, "authorized watch")
        expect(decide(watchCount: 1, pendingCurrentCount: 0, authorized: false), .waitForAuthorization, "unauthorized watch")
        expect(decide(watchCount: 0, pendingCurrentCount: 1, authorized: true), .keepOneShot, "pending current")
        expect(decide(watchCount: 0, pendingCurrentCount: 0, authorized: true), .stopAll, "idle")
        expect(decide(watchCount: 0, pendingCurrentCount: 1, authorized: true), .keepOneShot, "slow capture during active iframe mutation")
        expect(decide(watchCount: 0, pendingCurrentCount: 0, authorized: true), .stopAll, "second request after cancellation")
        print("OK \(passed)")
    }
}
