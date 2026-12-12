# Study CAS

Study CAS is a free, open-source computer algebra and graphing calculator for VCE Mathematical Methods. Type with your keyboard or use the on-screen keypad, switch between exact and decimal answers, and share function definitions between Calculator and Graphs in the same problem. Calculations run in your browser and require no account.

**[Open the calculator](https://137757.github.io/CAS/)** · [Watch the animated demo](https://137757.github.io/CAS/study/) · [Check Methods compatibility](compatibility/methods.md)

![Study CAS Calculator with its keypad, exact roots, a definite integral and a binomial probability result](docs/screenshots/calculator.png)

## Try it in two minutes

| Task | What to enter or select | Expected result |
| --- | --- | --- |
| Solve a quadratic | `solve(x^2-5x+3=0,x)` | Two exact roots, (5 ± √13)/2 |
| Integrate | `integral(x^2,x,0,2)` | 8/3 |
| Graph an intersection | Add a Graphs page, enter `x^2-4` and `x+2`, then choose **Menu → Analyze Graph → Intersection** and use bounds 1.5 and 4.5 | (3, 5) |
| Find a binomial probability | `binomCdf(20,0.35,8,20)` | About 39.9% for at least 8 successes |

## Tips

- **Open the current page’s menu** with **Cmd+M** on macOS or **Ctrl+M** on Windows and Linux. In Calculator, press **3**, then **1** to insert `solve()`. The keypad’s **menu** button works if your browser intercepts the shortcut.
- **Choose exact or decimal results.** Press **Enter** to evaluate or **Cmd/Ctrl+Enter** to request an approximation. Use **RAD/DEG** to switch angle modes. Use Up and Down to browse calculation history and Enter to recall the selected item.
- **Enter fractions and templates.** Use **Cmd/Ctrl+/** for a stacked fraction or the **Templates** key beside **9** for roots, derivatives and integrals. Use the arrow keys or **Tab** to move between fields. **Right Arrow** leaves an exponent.
- **Reuse functions across pages.** Enter `define g(x)=x^2-4` in Calculator, then plot `g(x)` in Graphs in the same problem. For a parameter slider, try `ax+b` and select the variables to vary.
- **Move between pages.** Click the arrows beside the tabs or use **Ctrl/Cmd+Left/Right**. For a new Graphs page, press **doc → 4 → 4**. Use **doc → 5 → 6** to delete the current page.
- **Keep your work.** A fresh tab starts a blank document. Refreshing the same tab restores its document and draft. Use **Document → Save Document…** to export a copy you can reopen later. The calculator can reload offline after its first online load.

## Graphs, probability and data

Drag to pan or scroll to zoom. Use **Window** to set bounds, **Trace** to inspect a curve and **Table** to see values. With **Analyze Graph**, select the relevant curve or pair of curves, then click or type the bounds. The result stays on the plot after analysis.

![Study CAS Graphs with two plotted functions and their labelled intersection at (3, 5)](docs/screenshots/graphs.png)

In Calculator, **Menu → Probability → Distributions** opens entry dialogs for binomial and normal calculations. Binomial CDF includes both supplied bounds. Use **Lists & Spreadsheet** for linked data and **Data & Statistics** to explore it.

![Binomial CDF dialog with 20 trials, success probability 0.35, and inclusive bounds of 8 and 20](docs/evidence/binomial-dialog.png)

See the [numbered Document menu](docs/screenshots/document-menu.png) for the File, View, Insert, Page Layout and Settings routes.

## Run locally

Use Node.js 22 or later. From the repository, run:

```sh
npm run build
npm start -- --dist
```

Open the [local calculator](http://127.0.0.1:4173/) or the [local landing page](http://127.0.0.1:4173/study/). The server binds to loopback and the build has no third-party runtime dependencies. Use `npm start` to serve source files during development, or set `PORT=4174` if port 4173 is in use.

Build the optional macOS wrapper with `./native/build.sh` using Python 3 and the Apple Command Line Tools.

## Verification and compatibility

```sh
npm test
npm run audit
npm run build
```

With Playwright and Chromium installed, run `node scripts/browser-smoke.mjs` for the calculator and `node scripts/browser-landing.mjs` against a running distribution server for the landing page. Set `STUDY_CAS_URL` to check another deployment, `STUDY_CAS_PLAYWRIGHT` to use an external Playwright module, or `STUDY_CAS_CHROMIUM` to use an existing browser binary.

GitHub Pages publishes this fork’s main branch after its tests pass. [See the deployed source revision.](https://137757.github.io/CAS/build-revision.txt)

The [2016–2026 VCAA Exam 2 audit](docs/evidence/vcaa-exam2-audit.md) records tested workflows and remaining manual steps. Run the exam checks with `node --test tests/vcaa-exam2.test.mjs`.

[Methods capabilities](compatibility/methods.md) · [Known differences](compatibility/known-differences.md) · [Reliability evidence](docs/evidence/reliability.md) · [Project status](STATUS.md) · [Reference index](references/README.md)

Study CAS is independently developed and unaffiliated with Texas Instruments. The source code is licensed under [Apache License 2.0](LICENSE).
