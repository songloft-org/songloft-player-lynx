import AVFoundation
import MediaPlayer
import UIKit

/**
 * AirPlay route selection module. Exposed to JS as `NativeModules.SongloftAirPlay`.
 *
 * Mirrors the `NSObject, LynxModule` + `methodLookup` shape of
 * `SongloftDlnaModule`. Read methods answer with a JSON string through a Lynx
 * callback (Lynx native methods do not return Promises; the TS facade in
 * `src/native/airplay.ts` does the Promise-ifying).
 *
 * There is no public API to present the system route sheet directly — the
 * supported entry point is the button inside `AVRoutePickerView`. We add a
 * tiny, nearly transparent picker to the key window and send the button its
 * touch event on the main thread, which opens the same sheet a user tap would.
 */
final class SongloftAirPlayModule: NSObject, LynxModule {
    @objc required init(param: Any) {}
    override init() { super.init() }

    @objc static var name: String { "SongloftAirPlay" }

    @objc static var methodLookup: [String: String] {
        [
            "presentRoutePicker": NSStringFromSelector(#selector(SongloftAirPlayModule.presentRoutePicker)),
            "isAirPlayAvailable": NSStringFromSelector(#selector(SongloftAirPlayModule.isAirPlayAvailable(_:))),
            "getActiveRoute": NSStringFromSelector(#selector(SongloftAirPlayModule.getActiveRoute(_:))),
        ]
    }

    // MARK: - JS Methods

    @objc func presentRoutePicker() {
        DispatchQueue.main.async {
            guard let window = Self.keyWindow() else { return }
            let picker = AVRoutePickerView(
                frame: CGRect(x: window.bounds.width - 56, y: 64, width: 44, height: 44)
            )
            picker.alpha = 0.01
            picker.tintColor = .label
            window.addSubview(picker)
            if let button = Self.firstButton(in: picker) {
                button.sendActions(for: .touchUpInside)
            }
            // The route sheet belongs to the system, not to this view. Keep the
            // anchor alive briefly so the presentation transaction completes,
            // then remove it instead of leaving an invisible view in the tree.
            DispatchQueue.main.asyncAfter(deadline: .now() + 5) {
                picker.removeFromSuperview()
            }
        }
    }

    @objc func isAirPlayAvailable(_ callback: @escaping (String) -> Void) {
        let session = AVAudioSession.sharedInstance()
        let available = (session.availableOutputs ?? []).contains { $0.portType == .airPlay }
            || session.currentRoute.outputs.contains { $0.portType == .airPlay }
        callback(available ? "true" : "false")
    }

    @objc func getActiveRoute(_ callback: @escaping (String) -> Void) {
        let outputs = AVAudioSession.sharedInstance().currentRoute.outputs
        let routes: [[String: Any]] = outputs.map { output in
            [
                "portType": output.portType.rawValue,
                "portName": output.portName,
                "uid": output.uid,
                "isAirPlay": output.portType == .airPlay,
            ]
        }
        let result: [String: Any] = [
            "isAirPlay": outputs.contains { $0.portType == .airPlay },
            "outputs": routes,
            "portType": outputs.first?.portType.rawValue ?? "",
            "portName": outputs.first?.portName ?? "",
        ]
        guard let data = try? JSONSerialization.data(withJSONObject: result),
              let json = String(data: data, encoding: .utf8) else {
            callback("{\"isAirPlay\":false,\"outputs\":[],\"portType\":\"\",\"portName\":\"\"}")
            return
        }
        callback(json)
    }

    // MARK: - UIKit helpers

    private static func keyWindow() -> UIWindow? {
        UIApplication.shared.connectedScenes
            .compactMap { $0 as? UIWindowScene }
            .flatMap { $0.windows }
            .first { $0.isKeyWindow }
    }

    private static func firstButton(in view: UIView) -> UIButton? {
        if let button = view as? UIButton { return button }
        for subview in view.subviews {
            if let button = firstButton(in: subview) { return button }
        }
        return nil
    }
}
