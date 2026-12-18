import Foundation

enum LocationUpdateDecision {
    case startContinuous
    case waitForAuthorization
    case keepOneShot
    case stopAll
}

func decide(watchCount: Int, pendingCurrentCount: Int, authorized: Bool) -> LocationUpdateDecision {
    if watchCount > 0 {
        return authorized ? .startContinuous : .waitForAuthorization
    }
    if pendingCurrentCount > 0 {
        return .keepOneShot
    }
    return .stopAll
}
