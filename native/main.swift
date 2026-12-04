import AppKit
import JavaScriptCore
import WebKit
import UniformTypeIdentifiers

final class Calculator {
    private let queue = DispatchQueue(label: "org.studycas.calculation", qos: .userInitiated)
    private let source: String
    private var context: JSContext?

    init(source: String) { self.source = source }

    func evaluate(_ payload: String) -> String? {
        if context == nil {
            guard let runtime = JSContext() else { return nil }
            runtime.evaluateScript(source)
            guard runtime.exception == nil else { return nil }
            context = runtime
        }
        return context?.objectForKeyedSubscript("studyCalculate")?.call(withArguments: [payload])?.toString()
    }

    func submit(_ payload: String, respond: @escaping (String?) -> Void) {
        queue.async {
            let response = self.evaluate(payload)
            DispatchQueue.main.async { respond(response) }
        }
    }
}

final class Desktop: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate, WKUIDelegate {
    private let resources: URL
    private var calculator: Calculator
    private var window: NSWindow!
    private var webView: WKWebView!
    private var runnerGeneration = 0
    private var documentMenuItem: NSMenuItem!
    private var pageMenuItem: NSMenuItem!

    init(resources: URL, calculator: Calculator) {
        self.resources = resources
        self.calculator = calculator
    }

    func applicationDidFinishLaunching(_ notification: Notification) {
        let config = WKWebViewConfiguration()
        config.userContentController.addUserScript(WKUserScript(
            source: "globalThis.studyCASNative = { setMenus: payload => window.webkit.messageHandlers.studyCAS.postMessage(Object.assign({ action: 'menus' }, payload)), perform: action => window.webkit.messageHandlers.studyCAS.postMessage({action:'perform',command:action}) };",
            injectionTime: .atDocumentStart, forMainFrameOnly: true))
        config.userContentController.add(self, name: "studyCAS")
        webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = self
        webView.uiDelegate = self

        let screen = NSScreen.main?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1140, height: 820)
        window = NSWindow(contentRect: NSRect(x: 0, y: 0,
            width: min(1140, screen.width - 32), height: min(800, screen.height - 64)),
            styleMask: [.titled, .resizable, .closable, .miniaturizable], backing: .buffered, defer: false)
        window.title = "Study CAS"
        window.titleVisibility = .hidden
        window.titlebarAppearsTransparent = true
        window.backgroundColor = NSColor(srgbRed: 247 / 255, green: 249 / 255, blue: 250 / 255, alpha: 1)
        window.minSize = NSSize(width: 640, height: 455)
        window.contentView = webView
        window.center()
        window.makeKeyAndOrderFront(nil)
        installMenu()
        NSApp.activate(ignoringOtherApps: true)
        do {
            let page = try String(contentsOf: resources.appendingPathComponent("index.html"), encoding: .utf8)
            webView.loadHTMLString(page, baseURL: nil)
        } catch {
            NSAlert(error: error).runModal()
        }
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }

    private func installMenu() {
        let menu = NSMenu()
        let appMenu = NSMenu()
        appMenu.addItem(withTitle: "Quit Study CAS", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        let appItem = NSMenuItem()
        appItem.submenu = appMenu
        menu.addItem(appItem)
        let edit = NSMenu(title: "Edit")
        for (title, selector, key) in [("Cut", "cut:", "x"), ("Copy", "copy:", "c"),
                                      ("Paste", "paste:", "v"), ("Select All", "selectAll:", "a")] {
            edit.addItem(withTitle: title, action: NSSelectorFromString(selector), keyEquivalent: key)
        }
        let editItem = NSMenuItem()
        editItem.submenu = edit
        menu.addItem(editItem)
        documentMenuItem = NSMenuItem(title: "Document", action: nil, keyEquivalent: "")
        documentMenuItem.submenu = NSMenu(title: "Document")
        menu.addItem(documentMenuItem)
        pageMenuItem = NSMenuItem(title: "Menu", action: nil, keyEquivalent: "")
        pageMenuItem.submenu = NSMenu(title: "Menu")
        menu.addItem(pageMenuItem)
        NSApp.mainMenu = menu
    }

    private func installItems(_ definitions: [[String: Any]], into menu: NSMenu) {
        menu.removeAllItems()
        for definition in definitions {
            guard let title = definition["title"] as? String else { continue }
            let item = NSMenuItem(title: title, action: nil, keyEquivalent: "")
            var isEnabled = true
            if let children = definition["children"] as? [[String: Any]] {
                let submenu = NSMenu(title: title)
                installItems(children, into: submenu)
                item.submenu = submenu
                if submenu.items.isEmpty { isEnabled = false }
            } else if let command = definition["action"] as? String {
                item.target = self
                item.action = #selector(performMenuItem(_:))
                item.representedObject = command
                if let key = definition["key"] as? String, !key.isEmpty {
                    item.keyEquivalent = key
                    item.keyEquivalentModifierMask = [.command]
                }
            } else {
                isEnabled = false
            }
            if (definition["disabled"] as? Bool) == true { isEnabled = false }
            item.isEnabled = isEnabled
            menu.addItem(item)
        }
    }

    @objc private func performMenuItem(_ sender: NSMenuItem) {
        guard let command = sender.representedObject as? String else { return }
        call("globalThis.studyCASNative.perform(command)", arguments: ["command": command])
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) {
            webView.evaluateJavaScript("globalThis.studyCASNative.updateMenus({})")
        }
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(navigationAction.request.url?.absoluteString == "about:blank" ? .allow : .cancel)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let alert = NSAlert()
        alert.messageText = message
        alert.addButton(withTitle: "Continue")
        alert.addButton(withTitle: "Cancel")
        alert.beginSheetModal(for: window) { completionHandler($0 == .alertFirstButtonReturn) }
    }

    private func call(_ body: String, arguments: [String: Any]) {
        webView.callAsyncJavaScript(body, arguments: arguments, in: nil, in: .page) { _ in }
    }

    private func report(_ message: String) {
        call("globalThis.studyCASNative.report(message)", arguments: ["message": message])
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let body = message.body as? [String: Any],
              let action = body["action"] as? String else { return }
        switch action {
        case "menus":
            guard let root = body["menus"] as? [[String: Any]], let pageEntries = body["page"] as? [[String: Any]] else { return }
            installItems(root, into: documentMenuItem.submenu!)
            installItems(pageEntries, into: pageMenuItem.submenu!)
        case "perform":
            if let command = body["command"] as? String { call("globalThis.studyCASNative.perform(command)", arguments: ["command": command]) }
        case "calculate":
            guard let payload = body["payload"] as? String, payload.utf8.count <= 8_000_000 else { return }
            let generation = runnerGeneration
            calculator.submit(payload) { [weak self] result in
                guard let self, generation == self.runnerGeneration else { return }
                if let result {
                    self.call("globalThis.studyCASNative.receive(result)", arguments: ["result": result])
                } else {
                    self.report("The calculation runtime could not initialize.")
                }
            }
        case "cancel":
            runnerGeneration += 1
            // A new context accepts the next request independently of an in-flight bounded calculation.
            if let source = try? String(contentsOf: resources.appendingPathComponent("calculation.js"), encoding: .utf8) {
                calculator = Calculator(source: source)
            }
        case "open": openDocument()
        case "save":
            if let data = documentData(body) { saveDocument(data) }
        default: break
        }
    }

    private func documentData(_ body: [String: Any]) -> Data? {
        guard let document = body["document"] as? String, document.utf8.count <= 32_000_000 else { return nil }
        return Data(document.utf8)
    }

    private func openDocument() {
        let panel = NSOpenPanel()
        panel.allowedContentTypes = [UTType(filenameExtension: "studycas") ?? .json, .json]
        panel.beginSheetModal(for: window) { choice in
            guard choice == .OK, let url = panel.url else { return }
            do {
                let length = try url.resourceValues(forKeys: [.fileSizeKey]).fileSize ?? 0
                guard length <= 32_000_000 else { self.report("Document exceeds the supported size."); return }
                let document = try String(contentsOf: url, encoding: .utf8)
                self.call("globalThis.studyCASNative.open(document)", arguments: ["document": document])
            } catch { self.report("Could not open document. \(error.localizedDescription)") }
        }
    }

    private func saveDocument(_ data: Data) {
        let panel = NSSavePanel()
        panel.allowedContentTypes = [UTType(filenameExtension: "studycas") ?? .json]
        panel.nameFieldStringValue = "calculator.studycas"
        panel.beginSheetModal(for: window) { choice in
            guard choice == .OK, let url = panel.url else { return }
            do { try data.write(to: url, options: .atomic) }
            catch { self.report("Could not save document. \(error.localizedDescription)") }
        }
    }
}

guard let resources = Bundle.main.resourceURL,
      let source = try? String(contentsOf: resources.appendingPathComponent("calculation.js"), encoding: .utf8) else {
    fatalError("Calculation resources are missing.")
}
let calculator = Calculator(source: source)
if CommandLine.arguments.count == 3 && CommandLine.arguments[1] == "--calculate" {
    guard let result = calculator.evaluate(CommandLine.arguments[2]) else { exit(1) }
    print(result)
} else {
    let app = NSApplication.shared
    let desktop = Desktop(resources: resources, calculator: calculator)
    app.setActivationPolicy(.regular)
    app.delegate = desktop
    app.run()
}
