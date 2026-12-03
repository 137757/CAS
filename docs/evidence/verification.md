# Calculator slice verification

The browser workflow passed in Chromium headless shell from Playwright 1.65.1 on macOS arm64. The run used a 1280 × 900 viewport and checked for horizontal overflow at 390 × 844. The shell used single-process mode because the normal Chromium child-process launch was blocked in the execution sandbox.

The browser exercised hardware-style button and keyboard interleaving, matching exact results in two viewports, history recall, Ctrl-latch approximation, a fraction template with Tab navigation, Catalog insertion and factoring, higher-degree solving, numerical root solving, MathML matrix display and matrix template entry, problem and Scratchpad isolation, preview modes, angle settings, document download and import, autosave across reload, and history clear and undo. The [workbench capture](workbench.png) shows the returned document after these checks.

Build files were served through browser interception. An ordinary loopback server could not bind in this session, so installation, service-worker activation, and offline reload from a real origin still need verification. The build and 35 automated Node tests passed on Node v26.14.0. This was an implementation test with independent mathematical expectations. A licensed TI reference comparison remains pending.

## Standalone macOS build

Built with Swift 6.3.3 on Apple silicon. The Mach-O executable links Apple system frameworks. Opened the packaged app, solved a cubic into both viewports, inserted `solve()` with `menu`, `3`, `1`, and confirmed the result was restored after relaunch. Browser smoke additionally covered keypad navigation inside the Calculator and Document menus, template entry, view switching and document export/import. The native file dialogs have not been exercised end to end.
