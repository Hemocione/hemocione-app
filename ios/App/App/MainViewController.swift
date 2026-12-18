import UIKit
import Capacitor
import WebKit
import CoreLocation

class MainViewController: CAPBridgeViewController {

    private let geolocationBridge = GeolocationBridge()

    override open func capacitorDidLoad() {
        super.capacitorDidLoad()

        guard let contentController = webView?.configuration.userContentController else {
            return
        }

        if let scriptURL = Bundle.main.url(forResource: "GeolocationBridge", withExtension: "js"),
           let source = try? String(contentsOf: scriptURL, encoding: .utf8) {
            let userScript = WKUserScript(
                source: source,
                injectionTime: .atDocumentStart,
                forMainFrameOnly: false,
                in: .page
            )
            contentController.addUserScript(userScript)
        }

        if let scriptURL = Bundle.main.url(forResource: "GeolocationBridgeIsolated", withExtension: "js"),
           let source = try? String(contentsOf: scriptURL, encoding: .utf8) {
            let userScript = WKUserScript(
                source: source,
                injectionTime: .atDocumentStart,
                forMainFrameOnly: false,
                in: GeolocationBridge.contentWorld
            )
            contentController.addUserScript(userScript)
        }

        if let scriptURL = Bundle.main.url(forResource: "GeolocationFramesObserver", withExtension: "js"),
           let source = try? String(contentsOf: scriptURL, encoding: .utf8) {
            let userScript = WKUserScript(
                source: source,
                injectionTime: .atDocumentStart,
                forMainFrameOnly: true,
                in: GeolocationBridge.contentWorld
            )
            contentController.addUserScript(userScript)
        }

        contentController.removeScriptMessageHandler(
            forName: "hemocioneGeolocation",
            contentWorld: GeolocationBridge.contentWorld
        )
        contentController.add(
            WeakScriptMessageHandler(target: geolocationBridge),
            contentWorld: GeolocationBridge.contentWorld,
            name: "hemocioneGeolocation"
        )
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
