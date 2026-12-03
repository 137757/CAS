# Study CAS

An experimental, independent calculator for working through school algebra and calculus. The app opens with a live handheld-style calculator on the left and a larger Calculator workspace on the right. Both operate on the same page and history.

## macOS standalone

Build with Apple Command Line Tools and Python 3. The resulting app uses system WebKit and JavaScriptCore and runs directly from Finder.

```sh
./native/build.sh
open "dist/Study CAS.app"
```

Press the handheld `menu` key to browse Calculator commands. Use arrow keys or the touchpad to move through menus. `menu`, `3`, `1` inserts `solve()`. The book key opens the Catalog. `doc` opens documents and settings, and the display button in the status bar switches views. macOS autosave uses `~/Library/Application Support/Study CAS/Current.studycas`.

## Optional browser build

Use Node.js 22 or later.

```sh
npm run build
npm start -- --dist
```

Open `http://127.0.0.1:4173`. The build uses local JavaScript and includes a service worker for static assets on supported origins. The Calculator uses a local worker. You can also serve `dist/` with another static file server. The build and runtime have no third-party package dependencies.

Type an expression or use the on-screen keys. Enter evaluates. Use the on-screen Ctrl and Enter to request approximation, or Ctrl+Enter on Windows and Command+Enter on macOS. Up and Down browse previous entries and results. Enter inserts the selected item into the input. Doc → Save Document exports a `.studycas` file. Browser autosave keeps the current document on the same origin.

Try `solve(x^3-6x^2+11x-6=0,x)`, `nSolve(cos(x)=x,x=1,0,2)` in Radian mode, `linSolve(x+y=3 and x-y=1,x,y)`, or `det([1,2;3,4])`. Press on-screen Ctrl followed by `(` to insert a 2×2 matrix template. Tab moves between its fields. The Catalog lists supported commands. See [known differences](compatibility/known-differences.md) for current limits.

## Verify

```sh
npm test
npm run audit
```

After building, run `node scripts/browser-smoke.mjs` with Playwright and Chromium available. Set `STUDY_CAS_PLAYWRIGHT` to a module path to use an external Playwright installation and `STUDY_CAS_CHROMIUM` to select a Chromium binary. Set `STUDY_CAS_SCREENSHOT` to save a screenshot of the exercised workbench. The smoke test serves build files through browser interception and tests UI workflows. Service worker verification requires a separate real server test.

[Implementation plan](plan.md) · [Project status](STATUS.md) · [Command inventory](compatibility/cas-command-inventory.md) · [Reference index](references/README.md) · [Architecture](docs/architecture.md)

Original source code is licensed under [Apache License 2.0](LICENSE). TI documents and screenshots are external research references. Study CAS is independently developed and unaffiliated with Texas Instruments.
