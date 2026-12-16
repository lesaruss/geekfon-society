import UIKit
import WebKit
import Capacitor

// Native shell around the geekfon.ai web view (2026-12-14, App Store guideline 4.2 work).
// A real UITabBar sits under the Capacitor web view: Home, Radio, Artists, You.
// The web view is a child view controller, so Capacitor itself is untouched.
// A tab tap asks the page to route client side (window.__gfTab, set by the web app),
// and falls back to a normal page load when the page has not set it.
final class TabHostViewController: UIViewController, UITabBarDelegate {

    private struct Tab { let title: String; let symbol: String; let path: String }

    private let tabs: [Tab] = [
        Tab(title: "Home", symbol: "house.fill", path: "/"),
        Tab(title: "Radio", symbol: "dot.radiowaves.left.and.right", path: "/radio"),
        Tab(title: "Artists", symbol: "person.3.fill", path: "/roster"),
        Tab(title: "You", symbol: "person.crop.circle", path: "/you"),
    ]

    private let bridgeVC = CAPBridgeViewController()
    private let tabBar = UITabBar()
    private var urlObservation: NSKeyValueObservation?

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black

        addChild(bridgeVC)
        bridgeVC.view.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(bridgeVC.view)
        bridgeVC.didMove(toParent: self)

        let appearance = UITabBarAppearance()
        appearance.configureWithOpaqueBackground()
        appearance.backgroundColor = .black
        tabBar.standardAppearance = appearance
        tabBar.scrollEdgeAppearance = appearance
        tabBar.tintColor = .white
        tabBar.unselectedItemTintColor = UIColor(white: 0.6, alpha: 1)
        tabBar.items = tabs.enumerated().map { i, t in
            UITabBarItem(title: t.title, image: UIImage(systemName: t.symbol), tag: i)
        }
        tabBar.selectedItem = tabBar.items?.first
        tabBar.delegate = self
        tabBar.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(tabBar)

        NSLayoutConstraint.activate([
            bridgeVC.view.topAnchor.constraint(equalTo: view.topAnchor),
            bridgeVC.view.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            bridgeVC.view.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            bridgeVC.view.bottomAnchor.constraint(equalTo: tabBar.topAnchor),
            tabBar.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            tabBar.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            tabBar.bottomAnchor.constraint(equalTo: view.bottomAnchor),
        ])

        // Keep the selected tab in step with where the page actually is.
        urlObservation = bridgeVC.webView?.observe(\.url, options: [.new]) { [weak self] web, _ in
            DispatchQueue.main.async { self?.syncSelection(web.url) }
        }
    }

    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }
    override var childForStatusBarStyle: UIViewController? { nil }

    func tabBar(_ tabBar: UITabBar, didSelect item: UITabBarItem) {
        let path = tabs[item.tag].path
        let js = "window.__gfTab ? window.__gfTab(\(jsString(path))) : window.location.assign(\(jsString(path)))"
        bridgeVC.webView?.evaluateJavaScript(js, completionHandler: nil)
    }

    private func syncSelection(_ url: URL?) {
        guard let path = url?.path else { return }
        let index: Int
        if path.hasPrefix("/radio") { index = 1 }
        else if path.hasPrefix("/roster") { index = 2 }
        else if path.hasPrefix("/you") || path.hasPrefix("/dashboard") || path.hasPrefix("/login") { index = 3 }
        else if path == "/" || path.isEmpty { index = 0 }
        else { return } // artist pages and articles keep whatever tab led there
        tabBar.selectedItem = tabBar.items?[index]
    }

    private func jsString(_ s: String) -> String {
        let data = try? JSONSerialization.data(withJSONObject: [s])
        let arr = data.flatMap { String(data: $0, encoding: .utf8) } ?? "[\"/\"]"
        return String(arr.dropFirst().dropLast())
    }
}
