import UIKit
import Capacitor
import WebKit
import CoreLocation

class MainViewController: CAPBridgeViewController {

    private let geolocationBridge = GeolocationBridge()

    override func webViewConfiguration(for instanceConfiguration: InstanceConfiguration) -> WKWebViewConfiguration {
        let configuration = super.webViewConfiguration(for: instanceConfiguration)

        if let scriptURL = Bundle.main.url(forResource: "GeolocationBridge", withExtension: "js"),
           let source = try? String(contentsOf: scriptURL, encoding: .utf8) {
            let userScript = WKUserScript(
                source: source,
                injectionTime: .atDocumentStart,
                forMainFrameOnly: false
            )
            configuration.userContentController.addUserScript(userScript)
        }

        configuration.userContentController.add(
            WeakScriptMessageHandler(target: geolocationBridge),
            name: "hemocioneGeolocation"
        )

        return configuration
    }
}

private final class WeakScriptMessageHandler: NSObject, WKScriptMessageHandler {

    private weak var target: WKScriptMessageHandler?

    init(target: WKScriptMessageHandler) {
        self.target = target
        super.init()
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        target?.userContentController(userContentController, didReceive: message)
    }
}
