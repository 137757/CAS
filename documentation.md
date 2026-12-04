# Study CAS — Application and Reference Guide

**A manual for the local VCE Mathematical Methods workspace**

Study CAS is an independent, open-source study calculator and graphing workspace. It is built for students working through VCE Mathematical Methods Units 1–4, not as a replacement for a CAS calculator in every possible task. This manual describes the application as it exists in the repository: its document model, Calculator, Graphs, Lists & Spreadsheet, Data & Statistics, Python page, command language, local file format, limits, and known gaps.

This is a project manual, not an official Texas Instruments publication. Study CAS is not affiliated with, endorsed by, or approved by Texas Instruments. The interface, source code, and artwork are original implementations. TI manuals and screenshots are used only as research references during development.

> **Current scope.** The active release scope is the Methods workspace. The Calculator is the primary mathematical surface and is supported by Graphs, spreadsheet lists, Data & Statistics, and a deliberately bounded Python page. A calculation that is outside the implemented command set should not be treated as “probably works because the parser accepts it.”

---

## How this manual is organised

| Part | Chapters | Purpose |
| --- | --- | --- |
| I. Getting started | 1–4 | What the app is, how to run it, the desktop layout, and a first calculation |
| II. Documents and the Calculator | 5–8 | Documents, entry editing, exact menus, settings, and history |
| III. Mathematical reference | 9–15 | Syntax, every supported command family, solving, calculus, distributions, lists, and matrices |
| IV. Applications | 16–20 | Graphs, Lists & Spreadsheet, Data & Statistics, and Python |
| V. Files and engineering | 21–28 | File format, limits, errors, architecture, verification, compatibility, troubleshooting, and glossary |

Examples use `›` for the Calculator prompt. Text in `code font` is entered literally. `Cmd` means Command on macOS; most chords use `Ctrl` on Windows and Linux. A command shown with square brackets, such as `root[3](27)`, is a display form accepted by the editor and converted to the same calculation as `root(27,3)`.

Three labels recur:

- **Available** means the behaviour is implemented in the source and exercised by tests or a documented browser workflow.
- **Limited** means the behaviour is real but has a stated mathematical, numerical, or workflow boundary.
- **Unavailable** means a menu position or syntax may be visible, but the operation is deliberately absent. Disabled menu entries are not promises.

The manual deliberately separates *implemented behaviour* from *compatibility claims*. Passing a test for a command does not prove that every result or every visual detail matches a TI calculator. Chapter 25 records the verification evidence used for this edition.

---

## Contents

1. [What Study CAS is](#1-what-study-cas-is)
2. [Running the application](#2-running-the-application)
3. [Your first session](#3-your-first-session)
4. [The workspace](#4-the-workspace)
5. [Documents, problems, pages, and scratchpad](#5-documents-problems-pages-and-scratchpad)
6. [Using the Calculator](#6-using-the-calculator)
7. [Menu reference](#7-menu-reference)
8. [Document settings and display](#8-document-settings-and-display)
9. [Calculator language and syntax](#9-calculator-language-and-syntax)
10. [Complete command reference](#10-complete-command-reference)
11. [Variables, functions, and scope](#11-variables-functions-and-scope)
12. [Algebra and equation solving](#12-algebra-and-equation-solving)
13. [Calculus](#13-calculus)
14. [Probability and statistics](#14-probability-and-statistics)
15. [Lists, matrices, and descriptive statistics](#15-lists-matrices-and-descriptive-statistics)
16. [Graphs](#16-graphs)
17. [Lists & Spreadsheet](#17-lists--spreadsheet)
18. [Data & Statistics](#18-data--statistics)
19. [Python](#19-python)
20. [Document files and save/reopen workflows](#20-document-files-and-savereopen-workflows)
21. [Limits, numerical behaviour, and errors](#21-limits-numerical-behaviour-and-errors)
22. [Accessibility, offline use, and security](#22-accessibility-offline-use-and-security)
23. [Architecture and source map](#23-architecture-and-source-map)
24. [Testing and verification](#24-testing-and-verification)
25. [Compatibility status and known differences](#25-compatibility-status-and-known-differences)
26. [Troubleshooting](#26-troubleshooting)
27. [Glossary](#27-glossary)
28. [Appendices](#28-appendices)

---

# Part I — Getting started

## 1. What Study CAS is

Study CAS is a browser-based mathematical workspace with an optional local macOS wrapper. It is designed around one active document and a keypad that mirrors the physical grouping of a CAS handheld while remaining an original interface. The default view has:

- a keypad with no calculator display of its own;
- one large document workspace;
- page tabs for Calculator, Graphs, Lists & Spreadsheet, Data & Statistics, and Python pages;
- problem-scoped variables shared by Calculator and Graphs pages;
- explicit local save and open operations using a versioned `.studycas` file.

The mathematical engine is intentionally not a thin wrapper around a general computer-algebra package. It is a typed parser and evaluator with explicit command dispatch, exact rational arithmetic, bounded numerical fallbacks, and a solver that tracks restrictions such as denominator exclusions. That design makes many Methods calculations reproducible and inspectable. It also means unsupported operations fail or remain symbolic rather than silently returning a plausible-looking answer.

### 1.1 What it is good at

The current workspace is strongest at:

- exact arithmetic with fractions, powers, roots, and common constants;
- linear and polynomial algebra, including rational roots and common restrictions;
- real polynomial and selected transcendental solving, with numerical alternatives;
- elementary symbolic differentiation and antiderivatives, bounded definite integration, limits, tangent and normal lines, and numerical optimisation;
- normal and binomial distribution calculations, random samples, and a one-proportion normal interval;
- function plotting with up to eight expressions, sliders, trace, bounded analysis, and measurements;
- tabular data entry with named lists, formulas, statistics wizards, and linked plots;
- a small Python teaching environment with deterministic resource limits.

### 1.2 What it is not

Study CAS is not a complete TI-Nspire operating-system clone, a general-purpose computer algebra system, or a statistical package. In particular, it does not currently provide:

- geometry, 3D graphing, Notes, Finance, DataQuest, or handheld connectivity;
- TI `.tns` file interoperability;
- the full TI menu, key, wizard, or visual inventory;
- general units and unit conversions;
- arbitrary symbolic inequality solving, general implicit systems, or unrestricted symbolic integration;
- general Python modules, classes, exceptions, or device APIs;
- a remote account, cloud storage, or server-side calculation.

Chapter 25 gives the detailed status. If you are following a TI tutorial, use this manual’s menu tree and command signatures to see whether the particular step is available. A disabled route means the operation is not part of this release.

### 1.3 Originality and references

The implementation is independent. The visual shell follows the general ergonomics of a student keypad and one-document workspace, but it does not reproduce TI artwork, screen captures, or executable material. Menus, command names, and mathematical notation are functional interfaces; explanatory wording and code in this repository are original.

The reference hierarchy for the project is recorded in `plan.md` and `references/README.md`. Baseline documentation is the English student and teacher guidebooks 6.4, the CX II handheld guidebook 6.3, and CAS reference 6.4, supplemented by public TI help where a menu location needs confirmation. The installed target build has not been exhaustively compared. Documentation version alone is not evidence that a particular installed build behaves identically.

---

## 2. Running the application

### 2.1 Requirements

For the browser build and local test suite:

- Node.js 22 or later;
- a modern browser with ES modules, Web Workers, SVG, `<dialog>`, and service-worker support for the offline build;
- no package installation step is required for the runtime, because the checked-in application has no third-party runtime dependency.

The optional macOS wrapper is built separately with Python 3 and the Apple Command Line Tools. It is not required for browser use.

### 2.2 Run from source

From the repository root:

```sh
npm start
```

Open the printed loopback address, normally:

```text
http://127.0.0.1:4173/
```

Serving from source keeps modules readable during development. The server binds to loopback only.

### 2.3 Build and run the distribution

```sh
npm run build
npm start -- --dist
```

The build writes the distribution to `dist/`. To use another port:

```sh
PORT=4174 npm start -- --dist
```

The distribution is static. The build does not require discretionary network access. A production distribution includes the application shell and precache metadata used by the service worker when it is available.

### 2.4 Optional macOS wrapper

The repository retains an optional native shell:

```sh
./native/build.sh
```

It uses the same workspace and opens a blank document. This manual focuses on the shared interface; local file dialogs are supplied by the native container when it is used. The browser remains the canonical test target.

The native shell adds a `Document` and a `Menu` menu to the macOS menu bar. Both are populated from the same menu definitions that drive the in-workspace menu, so the entries mirror the current page (Calculator, Graphs, Lists & Spreadsheet, Data & Statistics, or Python) and invoke the same commands; entries marked unavailable in the interface appear disabled. The menu bar refreshes whenever the document changes.

### 2.5 Offline behaviour

When the built distribution is served over an allowed origin, the app attempts to register `offline.js`. The service worker caches the app shell and the `src/*.mjs` modules, serves network-first for navigation, and falls back to the precache when the network is unavailable. A source-only development session may not install a service worker. The first successful load online is needed before an offline reload can succeed.

Offline use is local-first: calculations run in the browser (or the native calculation service), not on the web server. A page reload starts a blank document. Save before reloading or closing the tab if you need to keep work.

### 2.6 Verification commands

```sh
npm test
npm run audit
npm run build
```

`npm test` runs the Node test suite. `npm run audit` checks documentation/ledger consistency and command coverage. `npm run build` creates the distribution. The optional browser workflow is:

```sh
node scripts/browser-smoke.mjs
```

It requires Playwright and Chromium in the environment. Environment variables allow an external Playwright installation, a browser binary, or a running server to be supplied. See [Chapter 24](#24-testing-and-verification).

---

## 3. Your first session

### 3.1 A basic calculation

The active Calculator page opens with an empty entry line and empty history. Type:

```text
2 + 3
```

and press **Enter**. The history shows the source and result, `5`. The entry line is cleared, and the result is available as `ans` for the next calculation.

The same physical shortcut **Cmd+Enter** on macOS or **Ctrl+Enter** on Windows/Linux evaluates approximately. On the keypad, the **enter** key performs evaluation and its secondary **≈** action requests approximation. The status line reports **Calculating… Esc cancels.** while a request is in flight.

### 3.2 Exact and approximate values

Try these in order:

```text
1/3 + 1/6
2^3^2
0.1 + 0.2
```

Typical output:

```text
1/2
512
0.3
```

By default the calculation mode is **Auto**. Integer and rational inputs stay exact where possible; a decimal literal produces an approximate value. Exact mode tries to keep rational and symbolic forms; approximate mode forces finite binary64 evaluation. **Cmd+Enter** / **Ctrl+Enter** forces an approximation for one calculation without changing the document setting.

`1/3 + 1/6` is exact because both operands are exact integers. `0.1 + 0.2` displays `0.3` in Auto because decimal literals are approximate and the result is formatted, not because binary floating point is mathematically exact. Chapter 9 explains the rules and their presentation consequences.

### 3.3 A Methods calculation

Enter:

```text
solve(x^2 - 5x + 6 = 0, x)
```

The result is:

```text
x=2 or x=3
```

Then try:

```text
d(x^3, x)
∫(x^2, x, 0, 2)
normCdf(0, 1)
```

Expected forms are:

```text
3*x^2
8/3
0.341344746069
```

`normCdf(0, 1)` here means the area between the lower bound 0 and upper bound 1 for the standard normal distribution. It does not mean “mean 0, standard deviation 1.” The full signature is `normCdf(lower, upper[, μ[, σ]])`. This is one of the most common sources of misreading, so it appears again in [Chapter 14](#14-probability-and-statistics).

### 3.4 A graph

1. Open **Document → Insert → Graphs**, or press **+** beside the page tabs and choose **Graphs**.
2. The first function row is active. Enter `x^2 - 4` and press **Enter**.
3. Press **Enter** on the next empty row or use the next-function arrow to add a second expression. Enter `x - 2`.
4. Press **Menu** or **Cmd+M** / **Ctrl+M**, choose **6 Analyze Graph**, then **4 Intersection**.
5. With exactly two curves, the pair is selected automatically. Press **Find** with typed bounds, or click two bounds on the plot. The completed intersection is labelled and remains on the plot.

Graph windows, trace, table, sliders, and analysis are covered in [Chapter 16](#16-graphs).

### 3.5 Saving

Choose **Document → Save Document…**. The browser downloads a file named `calculator.studycas`. The application does **not** silently restore the previous in-memory document after a reload. Use **Document → Open Document…** to restore a saved file. The save format and validation rules are in [Chapter 20](#20-document-files-and-savereopen-workflows).

### 3.6 If a control does nothing

First check whether the menu item is shown in grey. Unavailable leaves are deliberately disabled. A route may also insert a command rather than execute it immediately: for example, **Actions → Define** inserts `Define ` for you to complete, and **Algebra → Solve** inserts a `solve(…)` skeleton. Finally, check the status line for a template-field warning such as **Fill each template field before calculating.** The keypad acts on the active page; it is not a second independent calculator.

---

## 4. The workspace

### 4.1 Layout

The workspace has four horizontal layers:

1. **Desktop tools** — Document, Menu, Catalog, and Settings.
2. **Keypad and document frame** — the virtual handheld on the left and the active document on the right.
3. **Page tabs** — one tab per page in every problem, plus a **+** insert control and, when active, Scratchpad.
4. **Status bar** — messages and the current problem/page indicator.

The page header shows the page number, the application name, the current calculation mode, and a RAD/DEG/GRAD angle button. The document paper below it contains the active page. Only one document page is visible at a time, but all pages belong to the document and are saved together.

The keypad has no small calculator display. This is intentional: the document is the display. The computer keyboard and every keypad key act on the active page.

### 4.2 Page types

| Page type | Tab label | Main purpose |
| --- | --- | --- |
| Calculator | `Calculator` | Entry line, history, exact/symbolic calculations |
| Graphs | `Graphs` | Function plotting, sliders, trace, table, analysis |
| Lists & Spreadsheet | `Lists & Spreadsheet` | Named lists, formulas, summary statistics |
| Data & Statistics | `Data & Statistics` | One linked statistical plot per page |
| Python | `Python` | Source editor and shell for the bounded interpreter |

The page tab text is prefixed with its problem and page number, such as `1.1 Calculator`. Click a tab to switch. The active page is highlighted with `aria-pressed="true"`. Inserting a page always adds it to the active problem.

### 4.3 Keypad zones

The virtual keypad is arranged in four functional zones.

**Navigation / touchpad**

- **esc** — closes the active menu, cancels a pending calculation, or clears the current transient state.
- **▤ scratch** — toggles the independent Scratchpad. Its secondary action is **save**.
- **tab** — moves to the next template field or menu item.
- **▲ / ▼ / ◀ / ▶** — touchpad directions. They move between fields or history, depending on context.
- **● center** — Enter.
- **⌂ home** — opens the Home menu: Scratchpad Calculate, New Document, Open Document, Document Settings.
- **doc** — opens the Document menu. Secondary **+ page** inserts a page.
- **menu** — opens the active application menu.

**Modifiers and editing**

- **ctrl** — latches the next key action to its secondary function. It is also represented by the macOS Command key for many shortcuts.
- **shift** — latches uppercase letter input and supports secondary-key behaviour.
- **var** — opens the Variables palette. Secondary **sto→** inserts the store arrow.
- **del** — structural delete, with a secondary **clear** for the entry.

**Arithmetic and entry**

- typed digits, decimal point, `(−)`, operators, parentheses, comma, and Enter;
- **trig** opens the trigonometry menu;
- **templates** opens the 19-template graphical palette;
- **catalog** (book icon) opens the command catalog; its secondary symbol palette contains π, e, i, ∞, !, →, |, and ᵀ;
- **^** opens a power template; secondary **ⁿ√** opens an nth-root template;
- **x²** inserts a square; secondary **√** opens a square-root template;
- **×** and **÷** insert operators; **÷** secondary inserts a fraction template;
- **eˣ** opens the exponential template; secondary **ln** inserts `ln`;
- **10ˣ** opens a power-of-ten template; secondary **log** opens a base-log template;
- **=** inserts an equals sign; secondary opens the Relations menu;
- **del** deletes structurally; **enter** evaluates, with secondary approximate evaluation.

**Alphabet**

The alphabet zone supplies A–Z, a comma, colon, space, `E` for scientific entry, π, and the logic and symbol menus. Letter keys insert uppercase when **shift** is latched, otherwise lowercase.

### 4.4 Touchpad and physical-key feedback

The touchpad is implemented as accessible buttons, not a pointer-only decorative drawing. The four direction buttons and centre button behave like the handheld navigation cluster. Pressing a physical key briefly highlights the corresponding virtual key, including Command/Ctrl, Shift, Enter, Escape, Tab, Backspace/Delete, arrows, operators, digits, and letters. A latched Ctrl or Shift is reflected in the key's pressed state.

### 4.5 Computer-keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Cmd+M` / `Ctrl+M` | Open or close the active application menu |
| `Cmd+Enter` / `Ctrl+Enter` | Evaluate approximately |
| `Enter` | Evaluate |
| `Esc` | Close menu, close a tool, cancel a pending calculation, or dismiss transient state |
| `Tab` / `Shift+Tab` | Next/previous template field; menu navigation in a menu |
| Arrow keys | Move in template fields, history, system rows, spreadsheet, or graph fields as appropriate |
| `Cmd+Z` / `Ctrl+Z` | Undo an entry edit |
| `Cmd+Shift+Z` / `Ctrl+Shift+Z` (or `Ctrl+Y`) | Redo an entry edit |
| `Cmd+/` / `Ctrl+/` | Insert a fraction, wrapping the current selection in the numerator where applicable |
| `Cmd+Shift+6` / `Ctrl+Shift+6` (`Cmd+^` / `Ctrl+^`) | Insert an nth-root template |
| `Ctrl` then **x²** | Insert a square-root template |
| `Cmd+G` / `Ctrl+G` | Spreadsheet Go To (while the sheet page is active) |
| `Cmd+R` / `Ctrl+R` | Recalculate the active spreadsheet (while the sheet page is active) |
| `Cmd+R` / `Ctrl+R` in Python editor | Run the program |
| `Cmd+B` / `Ctrl+B` in Python editor | Check syntax and save the source |
| `Delete` / `Backspace` | Structural delete or delete selected graph object/history row |
| **menu** / **doc** / **home** buttons | Open the corresponding menu surface |

Two cautions:

- Browser-level shortcut interception varies. If `Cmd+M` minimises a window or is captured by the browser, use the on-screen **menu** key.
- **Cmd+/** and **Cmd+^** are browser/host sentinel combinations in some environments. The keypad's secondary actions remain the fallback.

### 4.6 Menu interaction

The application menu is a nested overlay. Once open:

- number and letter accelerators activate the matching enabled leaf;
- **ArrowLeft** or **Backspace** returns to the previous menu column;
- **ArrowUp** / **ArrowDown** move through enabled items;
- **Enter** or **ArrowRight** activates the focused item;
- **Tab** advances as ArrowDown;
- **Esc** closes the menu.

Items that belong to another menu level show a submenu style. Disabled leaves receive focus only if no enabled target is available and cannot be activated. On a selected menu leaf, the key hint is part of the label; the hint is not a global shortcut outside that menu.

### 4.7 Responsiveness and input focus

The page header, tabs, plot surface, spreadsheet viewport, and dialogs are resized with the viewport. The graph SVG recalculates its coordinate extent after resize so labels and hit areas remain in CSS pixels. On narrow screens, the menu columns can stack and the document may require vertical scrolling. The keypad remains usable as a touch surface, but the application is designed primarily for a desktop-sized document workspace.

Dialogs are modal. When a dialog closes, focus returns to the active page's entry surface. In a spreadsheet, focus returns to the previously active cell when possible. In Graphs, focus returns to the active function input.

---

# Part II — Documents and the Calculator

## 5. Documents, problems, pages, and scratchpad

### 5.1 The startup state

Every launch or browser reload creates a fresh document with:

- format `study-cas`, version `1`;
- one problem;
- one empty Calculator page;
- default settings;
- no saved history.

The application deliberately does not restore a hidden browser copy. An explicit `.studycas` export is the persistence boundary. This makes document state predictable and prevents a stale previous session from appearing when a student expects a blank calculator.

### 5.2 Problems and variables

A **problem** is a container for pages and variables. Variables defined on a Calculator page in problem 1 are visible to other Calculator and Graphs pages in problem 1. They are not visible in problem 2.

A problem can contain up to 32 pages. A document can contain up to 32 problems. Each page has its own history and `ans`. Problem variables are saved with the document, not with each individual page.

The current active problem/page is shown in the header, the tab label, and the status bar. Adding a problem switches to its first empty Calculator page. Adding a page switches to that new page.

### 5.3 History and `ans`

Each Calculator page keeps up to 200 history rows. A row records:

- the submitted source;
- the typed AST for re-evaluation when saving/reopening;
- the result value;
- whether the row was forced approximate.

`ans` always refers to the most recent successful result on the active page. Solution sets, lists, matrices, strings, and `undef` can all become `ans`. History is not shared between pages; `ans` is likewise page-local.

The entry line remembers only the current uncommitted text. Once evaluated, the source moves to history and a result is recorded. Selecting a history row recalls either the source or its result:

- Up/Down starts browsing from the end of history.
- The selected row is highlighted.
- **Enter** inserts the selected side.
- Selecting the source side recalls the source expression; selecting the result side recalls the result in a canonical, re-enterable spelling.
- `Esc` cancels selection.

Deleting a history row removes the row from that page's history but does not retroactively remove variables defined by it. The **Clear History** action clears the page history and preserves a one-step undo snapshot; **Undo Clear History** restores that snapshot if no other history-clearing action has replaced it.

### 5.4 Scratchpad

The Scratchpad is a separate Calculator problem, intentionally independent of the current document. It has its own variables, one Calculator page, history, and `ans`. Pressing **▤ scratch** toggles between the document and the Scratchpad; the tab bar shows a **Scratchpad** tab when active.

Use the Scratchpad for quick work that should not contaminate a problem's variable scope or the saved document. Document save includes the document, not the scratchpad. Switching pages or toggling the scratchpad clears the current entry selection but does not transfer variables between the scratchpad and the document.

### 5.5 Inserting pages

The **+** control and **Document → Insert** offer:

- Calculator;
- Graphs;
- Lists & Spreadsheet;
- Data & Statistics;
- Python;
- Problem.

Inserting a page adds it after the current page and switches to it. Inserting a problem adds a new problem and begins with a Calculator page. Page and problem limits produce **Page limit reached.** or **Problem limit reached.** in the status line.

### 5.6 Deleting and navigating

Select a page tab to switch. The current page's unsubmitted entry is preserved when switching away and restored when switching back only through the live session state; the entry is cleared when a new page is created or a document is opened/new. History and variables persist normally.

A graph or data page may retain unsaved view state while the app is running. Measurements, trace markers, and selected graph objects are session-only. Only graph expressions, window, sliders, and scatter source names are serialized. Spreadsheet cells/formulas/names and Data & Statistics axis/plot state are serialized. Python source is serialized; its runtime variables and shell output are not.

### 5.7 New document and replacement warnings

**Document → New Document** starts a blank document. If the current document has work (history, graph expressions, spreadsheets, data pages, Python source, or variables) or an unsubmitted entry, the browser asks for confirmation. **Document → Open Document…** follows the same protection rule before replacing current work. A blank session is replaced without an extra confirmation.

There is no multi-window document manager and no recovery bin. Export a copy before experimenting with an open/replace workflow.

---

## 6. Using the Calculator

### 6.1 The entry line

The Calculator has a native text input for keyboard and selection behaviour, with a rendered mathematical mirror above it. The mirror is not a second input field; it displays the same source with:

- recognised command names in their catalog spelling;
- constants and problem variables in a distinct style;
- matching brackets highlighted;
- active command tokens highlighted;
- multiplication symbols displayed as a centred dot;
- template fields rendered as selectable mathematical slots.

Because the authoritative source remains the text input, unusual combinations can always be typed, copied, and recalled. The mirror improves readability; it does not alter the AST independently.

### 6.2 Entering ordinary mathematics

The calculator accepts conventional infix notation with implicit multiplication, Unicode operators, and keyboard-friendly alternatives:

```text
2 + 3
4(7 − 2) ÷ 2
2 × 3 · 4
2(3x + 1)
x² + 2x + 1
√9 + √(16)
2√9
```

The parser treats `×` and `·` as multiplication, `÷` as division, `−` as unary or binary minus, and superscript digits as powers. `²` is accepted directly. The `√` character is converted to the square-root template when typed into the entry line. `root[3](27)` and `root(27,3)` are equivalent; both produce 3.

### 6.3 Bracket pairing

When you type an opening bracket (`(`, `[`, or `{`), the editor inserts the matching closer. If the cursor is immediately before an existing matching closer, typing that closer moves past it instead of duplicating it. If text is selected when an opening bracket is typed, the selected text is wrapped. Examples:

| Starting point | Typed | Result |
| --- | --- | --- |
| empty entry | `(` | `()` with the cursor inside |
| `x+2`, all selected | `(` | `(x+2)` with the cursor after the closer |
| `()` with the cursor inside | `)` | moves past the existing `)` |

Delete/Backspace is structural when the caret is inside a rendered template. It can remove an empty field, unwrap a fraction or power, collapse a structure, or restore the preceding selection. Inside ordinary text it removes one character (Backspace) or one character after the caret (Delete). In all cases the entry length is capped at 2,048 characters.

### 6.4 Templates

The **templates** key opens a graphical palette of 19 templates:

1. Fraction
2. Power
3. Square Root
4. Nth Root
5. Exponential
6. Logarithm with Base
7. Piecewise
8. System of Equations
9. Absolute Value
10. 2 × 2 Matrix
11. List
12. First Derivative
13. Sum
14. Product
15. Second Derivative
16. Nth Derivative
17. Definite Integral
18. Indefinite Integral
19. Limit

Templates are entered as source with selected slots. For example, a fraction becomes `(□)/(□)` with the numerator field selected. Fields can be filled with normal typing. Moving out of a field uses **Tab**, **Shift+Tab**, arrow keys, or clicking a rendered field.

The palette is arranged spatially. Arrow keys navigate its tiles, with Left/Right moving within the grid and Up/Down moving by a row. **Esc** closes it. The template tile area is scaled to fit at desktop and narrow widths, so a template should not be clipped.

There are also contextual shortcuts:

- `^` creates a power template around the current expression/selection.
- `√` creates a square-root template.
- **Cmd+/** / **Ctrl+/** creates a fraction around the current selection.
- **Cmd+^** / **Ctrl+^** creates an nth root.
- The keypad's **ctrl** latch exposes secondary template actions, such as √ on **x²**.

Templates insert parseable source. They do not create an opaque object that must be evaluated by a separate GUI path. `∫[0,2](x^2,x)` and `∫(x^2,x,0,2)` reach the same engine command, and `∫[□,□](x^2,x)` is the template spelling for an indefinite integral.

### 6.5 Template navigation details

- Tab and Shift+Tab visit active fields in visual/source order.
- Left/Right move through the source or leave a field when at its edge.
- Up/Down move between fields that differ vertically in the rendered template, including system equation rows and fraction rows.
- The system template is a special multi-row form; Up/Down can move between equation rows.
- Clicking a painted field selects its exact source range.
- Leaving a template through its closing boundary returns the caret to the surrounding expression.
- Empty template slots are represented by `□`. Evaluation refuses to continue while a `□` remains and moves the selection to the first empty field.

### 6.6 Commands, variables, and canonical spelling

Recognition depends on a complete command token and its argument shape, not on a substring in an identifier. In this source:

```text
solve(x=1,x)+ncr(10,3)+BINOMCDF(10,0.5,3)+ncrCount+"ncr"
```

the recognised commands are `solve`, `ncr`, and `BINOMCDF`; `ncrCount` and the quoted string are not commands. On evaluation, complete command tokens are normalised to their catalog spelling, such as `nCr`, `binomCdf`, `nSolve`, and `cPolyRoots`. This means history shows the spelling that can be re-entered reliably.

The Catalog lists supported command names. Selecting a command inserts `name(`, leaving the cursor inside; commands that require a statement rather than a call expression, such as `Define`, `DelVar`, and `zInterval_1Prop`, are inserted as a word with a trailing space. The Variables palette lists names from the active problem, including linked spreadsheet lists; selecting a variable inserts its name.

### 6.7 Multiple statements and assignment

A colon separates statements on one entry line:

```text
3→a:Define f(x)=a*x^2:g(t):=f(t)+1
```

This stores 3 in `a`, defines `f`, defines `g`, and ends with a successful `Done` result. The statements execute in order. If one statement fails, the request is rolled back as a whole by the session's transactional boundary: successful calculations in the same request are not committed to the problem scope.

Assignment forms:

```text
5→a
a:=5
Define f(x)=x^2
Define g(t):=f(t)+1
DelVar a
DelVar a,f
```

`DelVar` accepts one or more variable names. The Actions menu inserts a skeleton with a placeholder. `Define` and `:=` define expression functions with named parameters. Function parameters shadow problem variables inside the body. Recursive definitions are possible syntactically, but execution is bounded; an unbounded recursion reports an operation-limit error rather than hanging.

### 6.8 `ans`

`ans` holds the result of the last successful entry on the active Calculator page. It is a normal value and can be used in commands:

```text
1/3
ans + 1
sin(ans)
```

`ans` is not a history search and does not refer to another page. It is available to a calculation request explicitly, and a failed calculation does not replace the previous `ans`. If the current entry is empty and **Actions → Convert to Decimal** is used, the app inserts `ans` before approximating.

### 6.9 Approximate evaluation

There are three ways to request approximation:

1. set **Calculation mode** to Approximate;
2. press **Cmd+Enter** / **Ctrl+Enter** for a single evaluation;
3. use **Number → Convert to Decimal** (the force-approximate action) on the current input or `ans`.

Approximation is applied after the expression is parsed. It converts constants and supported symbolic values through the evaluator, preserving structure where the expression can still be represented. `1/3` approximates to `0.333333333333` at 12 significant digits; `sqrt(2)` approximates to `1.41421356237`. See [Chapter 8](#8-document-settings-and-display) for display precision and [Chapter 9](#9-calculator-language-and-syntax) for exactness rules.

### 6.10 History browsing, recall, and deletion

- Press **Up** at the entry line to start from the newest history row; **Down** moves toward newer rows or back to the empty entry.
- The history row is selected visually and with `aria-pressed`.
- Press **Enter** to recall the selected source or result side. The recalled text replaces the entry and places the caret at the end.
- Press **Delete** or **Backspace** while a row is selected to delete that entire row.
- **Actions → Clear History** clears all rows on the page; **Undo Clear History** restores the previous list if available.
- Left/Right editing remains local to the entry; history selection is separate from the problem's variables.

The history renderer uses MathML for results when the rendered result is not too long. Long results fall back to formatted text. Recalling a result uses a 17-digit/preserve-type spelling for numeric values where possible, so reusing a computed value does not silently truncate its internal precision.

### 6.11 Undo

Entry editing keeps a bounded undo stack (up to 100 snapshots). `Cmd+Z` / `Ctrl+Z` undoes the previous insert, delete, or input change. Redo is `Cmd+Shift+Z` / `Ctrl+Shift+Z`; on non-Mac systems `Ctrl+Y` is also accepted. Undo is for the entry line, not for deleting history, changing variables, or editing a spreadsheet. Those surfaces have their own local behaviours.

### 6.12 Interruptions and errors

While a calculation is running:

- the status line shows **Calculating… Esc cancels.**;
- starting another calculation is ignored;
- page switches, settings changes, new documents, and some menu actions stop the worker and cancel the pending request;
- **Esc** cancels the request and leaves the submitted input available in the entry line where possible.

If the engine or worker exceeds the UI timeout (3 seconds), the request is terminated and **Calculation timed out.** is shown. The underlying worker is recreated on the next calculation. This is a safety boundary, not a claim that every legitimate calculation completes quickly.

Errors appear in the status line and mark the entry `aria-invalid`. Common messages are listed in [Chapter 21](#21-limits-numerical-behaviour-and-errors). A calculation failure leaves variables unchanged, thanks to the transactional scope.

---

## 7. Menu reference

Menus are central to the student workflow. The trees below reflect `src/ui/menus.mjs` and the active dispatch in `src/ui/app.mjs`. A route marked **[unavailable]** is present so the menu shape is recognisable, but it cannot be run. A route with no key hint is activated by focus/Enter or pointer selection.

### 7.1 Calculator menu

Open with **menu**, **Cmd+M** on macOS, or **Ctrl+M** on Windows/Linux while a Calculator page is active.

```text
Calculator
1 Actions
  1 Define
  2 Delete Variable
  3 Clear History
  4 Undo Clear History
2 Number
  1 Convert to Decimal
  2 Approximate to Fraction [unavailable]
  3 Factor
  4 Least Common Multiple
  5 Greatest Common Divisor
  6 Remainder [unavailable]
  7 Fraction Tools [unavailable]
  8 Number Tools
    Round
    Floor
    Ceiling
  9 Complex Number Tools [unavailable]
3 Algebra
  1 Solve
  2 Factor
  3 Expand
  4 Zeros
  5 Complete the Square
  6 Numerical Solve
  7 Solve System of Equations
    1 Solve System
    2 Solve Linear System
  8 Polynomial Tools
    Polynomial Roots
    Polynomial Coefficients
    Polynomial Degree
    Polynomial Evaluation
    Polynomial Quotient
    Polynomial Remainder
  9 Fraction Tools [unavailable]
  A Convert Expression [unavailable]
  B Trigonometry [unavailable]
  C Complex
    Solve
    Zeros
    Polynomial Roots
  D Extract [unavailable]
4 Calculus
  1 Derivative
  2 Derivative at a Point
  3 Integral
  4 Limit
  5 Sum
  6 Product
  7 Function Minimum
  8 Function Maximum
  9 Tangent Line
  A Normal Line
  B Arc Length [unavailable]
  C Series [unavailable]
  D Differential Equation Solver [unavailable]
  E Implicit Differentiation [unavailable]
  F Numerical Calculations
    Numerical Derivative
    Numerical Integral
    Numerical Function Minimum
    Numerical Function Maximum
5 Probability
  1 Factorial
  2 Permutations
  3 Combinations
  4 Random
    Number
    Integer
    Normal
    Binomial
  5 Distributions
    1 Normal Pdf…
    2 Normal Cdf…
    3 Inverse Normal…
    4 t Pdf… [unavailable]
    5 t Cdf… [unavailable]
    6 Inverse t… [unavailable]
    7 χ² Pdf… [unavailable]
    8 χ² Cdf… [unavailable]
    9 Inverse χ²… [unavailable]
    A Binomial Pdf…
    B Binomial Cdf…
    C Inverse Binomial…
    D Inverse Binomial N…
    E F Pdf… [unavailable]
    F F Cdf… [unavailable]
    G Inverse F… [unavailable]
    H Geometric Pdf… [unavailable]
    I Geometric Cdf… [unavailable]
    J Poisson Pdf… [unavailable]
    K Poisson Cdf… [unavailable]
6 Statistics
  1 Stat Calculations [unavailable]
  2 Stat Results [unavailable]
  3 List Math
    Mean
    Median
    Sum
    Product
    Sample Standard Deviation
    Population Standard Deviation
    Sample Variance
    Population Variance
  4 List Operations [unavailable]
  5 Distributions
    (same normal, binomial, and unavailable distribution leaves as Probability → Distributions)
  6 Confidence Intervals
    1 z Interval [unavailable]
    2 t Interval [unavailable]
    3 2-Sample z Interval [unavailable]
    4 2-Sample t Interval [unavailable]
    5 1-Prop z Interval
    6 2-Prop z Interval [unavailable]
  7 Stat Tests [unavailable]
7 Matrix & Vector
  1 Create
  2 Transpose
  3 Determinant
  4 Row-Echelon Form
  5 Reduced Row-Echelon Form
  6 Simultaneous
  (additional commands) Identity, Dot Product, Cross Product, Norm, Unit Vector
8 Finance [unavailable]
9 Functions & Programs [unavailable]
```

Important details:

- The main category order is Actions, Number, Algebra, Calculus, Probability, Statistics, Matrix & Vector, Finance, Functions & Programs.
- Probability precedes Statistics. The distribution group is repeated in Statistics because both routes are useful in the Methods workflow.
- Algebra → Solve and Algebra → Zeros both insert engine commands, not separate solvers. Algebra → Numerical Solve inserts `nSolve()`.
- Calculus → Derivative and Derivative at a Point insert templates; Calculus → Integral opens the definite-integral template with `□` bounds. Leaving both bounds empty gives an antiderivative.
- Calculus → Function Minimum/Maximum use the symbolic `fMin`/`fMax` commands; Function Maximum's menu label maps to `fMax`.
- Matrix & Vector contains the most common matrix entries; it is not a complete matrix menu.
- Undo Clear History is disabled when there is no undo snapshot.

### 7.2 Graphs menu

The Graphs application has its own menu. Open it with **menu**, **Cmd+M**, or **Ctrl+M** while the Graphs page is active.

```text
Graphs
1 Actions [unavailable]
2 View [unavailable]
3 Graph Entry/Edit
  1 Function
4 Window / Zoom
  1 Window Settings…
  2 Zoom - Box [unavailable]
  3 Zoom - In
  4 Zoom - Out
  5 Zoom - Standard
  6 Zoom - Quadrant 1 [unavailable]
  7 Zoom - User [unavailable]
  8 Zoom - Trig
  9 Zoom - Data [unavailable]
  A Zoom - Fit
5 Trace
  1 Graph Trace
6 Analyze Graph
  1 Zero
  2 Minimum
  3 Maximum
  4 Intersection
  5 dy/dx
  6 Integral
  7 Bounded Area
  8 Analyze Conics [unavailable]
7 Table
  1 Split-screen Table
8 Geometry [unavailable]
9 Settings…
```

The on-page toolbar also exposes Window, Trace, Analyze, and Table. **Analyze** opens the same seven analysis tools as a menu. Settings opens the document settings dialog.

### 7.3 Document and Insert menus

**doc** or the desktop **Document** button opens:

```text
Document
New Document
Open Document…
Save Document…
Insert
  Calculator
  Graphs
  Lists & Spreadsheet
  Data & Statistics
  Python
  Problem
Document Settings…
```

The Document menu has no numeric accelerators. Insertion of a Calculator page uses the current problem; insertion of a Problem creates a new problem. The **+** tab button opens the Insert menu.

### 7.4 Template, symbol, relation, logic, and trigonometry menus

**Templates** lists the 19 template tiles described in §6.4. It is graphical; no numeric accelerators are required.

**Trigonometry** (`trig`):

```text
sin, cos, tan, arcsin, arccos, arctan, sinh, cosh, tanh
```

**Symbols** (secondary catalog key):

```text
π, e, i, ∞, !, →, |, ᵀ
```

**Relations** (= secondary key):

```text
=, ≠, <, ≤, >, ≥
```

**Logic** (and key):

```text
and, or, not
```

The logic entries insert a trailing space. In a calculation, `and`, `or`, and `not` are logical operators for Boolean values and bitwise integer operators for integer operands where applicable. They are not substitutes for Python syntax.

### 7.5 Lists & Spreadsheet menu

While a spreadsheet page is active:

```text
Lists & Spreadsheet
1 Actions
  1 Move Column [unavailable]
  2 Resize [unavailable]
  3 Select
    1 Select Row
    2 Select Column
    3 Select Range [unavailable]
  4 Go To
  5 Recalculate
  6 Sort
2 Insert
  1 Insert Cell [unavailable]
  2 Insert Row [unavailable]
  3 Insert Column [unavailable]
3 Data
  1 Generate Sequence [unavailable]
  2 Data Capture
    Automatic [unavailable]
    Manual [unavailable]
  3 Fill
  4 Clear Data
  5 Random
    Number
    Integer
    Normal
    Binomial
  6 List Math
    Mean
    Median
    Sum
    Product
    Sample Standard Deviation
    Population Standard Deviation
  7 List Operations [unavailable]
  8 Summary Plot
  9 Quick Graph
4 Statistics
  1 Stat Calculations
    1 One-Variable Statistics
    2 Two-Variable Statistics
    3 Linear Regression (mx+b)
    4 Linear Regression (a+bx)
    Median–Median Line [unavailable]
    Quadratic Regression [unavailable]
    Cubic Regression [unavailable]
    Quartic Regression [unavailable]
    Power Regression [unavailable]
    Exponential Regression [unavailable]
    Logarithmic Regression [unavailable]
    Sinusoidal Regression [unavailable]
    Logistic Regression (d=0) [unavailable]
    Logistic Regression (d≠0) [unavailable]
    Multiple Linear Regression [unavailable]
  2 Distributions
    (normal, binomial, and unavailable distribution leaves)
  3 Confidence Intervals
    z Interval [unavailable]
    t Interval [unavailable]
    2-Sample z Interval [unavailable]
    2-Sample t Interval [unavailable]
    1-Prop z Interval [unavailable here]
    2-Prop z Interval [unavailable]
    Linear Reg t Intervals [unavailable]
    Multiple Reg Intervals [unavailable]
  4 Stat Tests
    (all listed tests are unavailable)
5 Table
  Switch to Function Table [unavailable]
  Select Function [unavailable]
  Edit Function Table Settings [unavailable]
  Delete Column [unavailable]
  Edit Function Expression [unavailable]
```

The Calculator menu's 1-Prop z Interval is available. The spreadsheet menu does not provide its own confidence-interval wizard. Distribution menu entries can insert a command or open the local distribution dialog depending on the active page.

### 7.6 Data & Statistics menu

While a Data & Statistics page is active:

```text
Data & Statistics
1 Plot Type
  Automatic
  Dot Plot
  Scatter Plot
  X–Y Line Plot
  Box Plot
  Standard Box Plot
  Histogram
  Normal Probability Plot
  Dot Chart
  Bar Chart
  Pie Chart
  Residual Plot
2 Plot Properties
  Add X Variable
  Add Y Variable
  Remove X Variable
  Remove Y Variable
  Frequency List
    None
    (available named lists)
  Histogram Properties (when a histogram is active)
    Histogram Scale
      Frequency
      Percent
      Density
    Bin Settings
3 Analyze (when applicable)
  Histogram: Show/Hide Normal PDF
  Scatter/line: Regression
4 (the Analyze item is numbered 4 when present; no 3 leaf is shown)
```

The axes' variable selectors remain on the plot surface. Plot Properties menu items are convenience routes that focus or clear the same selectors. The histogram bin dialog accepts 1–40 equal-width bins. The regression toggle is available for Scatter and X–Y Line plots. A histogram's normal-PDF overlay is available when the page has a density scale and a valid mean/standard deviation.

### 7.7 Catalog and Variables palettes

**Catalog** opens a searchable list of supported command names. Most entries insert a function call; `Define`, `DelVar`, and `zInterval_1Prop` insert a statement prefix. Filtering is case-insensitive substring matching. If no entry matches, the palette reports **No matching entries**.

The Variables palette lists problem-scope names, including spreadsheet named lists and plain variables. Selecting one inserts its name into the active Calculator or Graphs editor. Variables do not have a separate editor; rename by redefining or delete with `DelVar`.

### 7.8 System and distribution dialogs

**Algebra → Solve System of Equations** opens a dialog with:

- number of equations (integer 2–12);
- variable names separated by commas (default `x,y`, extended as the count changes until the user customises the list).

The variable validator rejects:

- fewer than one or more than twelve names;
- duplicates;
- names reserved for constants/commands;
- names containing invalid characters;
- a count mismatch for `solve` (one variable per equation).

The dialog inserts a nested system skeleton:

```text
solve(system(□,□),{x,y})
```

or with `linSolve` for **Solve Linear System**. The number of `□` entries matches the equation count. Up/Down moves between equation rows. Tab advances through unfinished fields. If you enter fewer or more variables than the selected count, the dialog reports the mismatch rather than inserting ambiguous input.

Distribution dialogs collect the fields for the selected normal or binomial command. For example, **Normal Cdf…** collects lower bound, upper bound, mean (default 0), and standard deviation (default 1). Blanks are removed from the trailing end; required fields are checked by the form. Binomial Cdf's lower/upper behaviour is explained in [Chapter 14](#14-probability-and-statistics). Inverse binomial dialogs include a **Matrix form** checkbox that appends output form 1.

---

## 8. Document settings and display

### 8.1 Settings dialog

**Document → Document Settings…** or **Settings** opens the document settings dialog. The editable settings in the current interface are:

| Setting | Values | Default | Effect |
| --- | --- | --- | --- |
| Calculation mode | Auto / Exact / Approximate | Auto | Controls exactness and forced approximation |
| Angle | Radian / Degree / Gradian | Radian | Unit for circular trigonometric arguments and inverse outputs |
| Number domain | Real / Rectangular complex roots / Polar | Real | Allows or represents complex values in supported operations |
| Significant digits | integer 1–15 | 12 | Formatting precision for approximate results and history |
| Graph decimal places | integer 0–15 | 3 | Number formatting in graph labels, table, measurements, and statistics plots |

Apply re-renders the document. If a calculation is pending, applying settings cancels it before updating. Cancel or the close button leaves settings unchanged. A shortcut RAD/DEG button in the page header toggles only between radian and degree, retaining grapheme spelling in the header (`RAD`, `DEG`, `GRAD`).

### 8.2 Calculation mode

**Auto** is the default. It preserves exact integer/rational arithmetic where possible, but decimal literals become approximate values. Some solvers may choose a numerical candidate when an exact symbolic path is unavailable.

**Exact** asks the evaluator to keep exact rational and symbolic forms. This does not mean every exact-mode result simplifies: for example, an unresolved integral or an equation with no exact isolation can remain symbolic. For some equations, exact mode can return the original equation rather than inventing a numeric root.

**Approximate** converts supported values to finite binary64 floating point. Commands that require integer arguments still validate integrality; approximate does not turn `sin(x)` into a numeric value without a numeric argument.

### 8.3 Angle mode

Circular trigonometry follows the document angle setting:

```text
sin(pi/6)                 → 1/2 under radians
sin(30)                   → 1/2 under degrees
sin(30) under radians     → sin(30) (remains symbolic, not 0.5)
arcsin(1) under degrees   → 90
arcsin(1) under radians   → pi/2
```

Hyperbolic functions are not angle-mode dependent. Inverse circular functions produce angles in the selected mode. Gradian support is present; `sin(100)` in gradians corresponds to the right angle, and inverse values are returned in gradians. The RAD/DEG header button is a quick toggle and does not alter hyperbolic conventions.

### 8.4 Complex number domain

The **Number domain** setting has three values:

- **Real** — square roots and logarithms outside the real domain raise errors; real solvers return real roots or `false`/no solution as appropriate.
- **Rectangular complex roots** — supported square roots of negative values produce rectangular complex values. For example, `sqrt(-4)` yields `2*i`. Complex polynomial tools can return rectangular complex roots.
- **Polar** — a document representation mode retained in settings. It does not make every complex operation available. In the current evaluator, `sqrt(-4)` remains outside the real-domain path under `polar` unless the rectangular complex path is selected. `cSolve` and `cZeros` still return complex solutions because they are complex-specific commands.

Do not infer that `domain` or general real arithmetic becomes complex merely because the setting says Polar. Check the operation's supported path. This is an explicit current difference.

`real(z)`, `imag(z)`, `conj(z)`, `angle(z)`, and `abs(z)` operate on the complex representation the evaluator already builds from `x+y*i`. `angle` recognizes exact multiples of 90° and the 45° diagonals, returning `(1/4)*pi` for `angle(1+i)` and `(-1/2)*pi` for `angle(-i)`; other exact inputs return an approximate angle. Lists and matrices are mapped elementwise. The Number → Complex Number Tools menu entry remains disabled because that submenu's target-build layout has not been verified, so enter the functions by typing or through the Catalog.

### 8.5 Display precision

Approximate values are formatted with **Significant digits** (1–15, default 12). Graph surfaces use the separate **Graph decimal places** (0–15, default 3). Exact rational values display as fractions, not as rounded decimals, regardless of the significant-digit setting.

Examples at 12 digits:

```text
approx(1/3)       → 0.333333333333
approx(sqrt(2))   → 1.41421356237
sqrt(18)          → sqrt(18)       (not simplified to 3*sqrt(2))
round(1.2345,2)   → 1.23
```

Display precision affects presentation, not the stored binary64 value. History recall uses a higher-precision spelling for numeric results. A value can therefore look rounded on screen while still carrying more precision when recalled.

Graph decimal places affects graph labels and measurement summaries, not the calculator history. Changing it does not change the stored graph window or measurements; it reformats existing labels on the next render.

### 8.6 Additional stored settings

The document schema also knows `expFormat`, `vectorFormat`, `base`, and `unitSystem`. These are persisted fields used by value-formatting paths and document validation, but the current Settings dialog does not expose controls for them. Do not assume the UI can switch display bases or vector formatting. Literals typed as `0h…` or `0b…` retain their own base, but ordinary integer results display in decimal. Units and conversion operators are not implemented in `calculate()` even though some unit/conversion tokens can be parsed.

### 8.7 Status line and error display

The status line shows the current message, calculation progress, and **Problem n · Page m** or **Scratchpad**. An error in the entry also sets `aria-invalid="true"`. The message is the primary feedback; some pages add their own local status output (for example, graph analysis prompts and spreadsheet notes).

When changing settings, the current unsubmitted entry remains; the new settings apply on the next calculation. A pending calculation is cancelled first.

---

# Part III — Mathematical reference

## 9. Calculator language and syntax

The Calculator accepts a deliberately bounded mathematical language. It is parsed into an expression tree, then evaluated by a registry of supported operations. The input is not JavaScript, Python, or an unrestricted programming language.

### 9.1 Names, case, and implicit multiplication

Names are case-insensitive in Calculator input. For example, `A`, `a`, and `a` refer to the same lower-case variable. A name may contain letters, digits, and underscores after its first letter; accented and Greek letters are recognized in supported positions.

Multiplication may be written explicitly or by adjacency:

```text
3x          → 3*x
2π          → 2*pi
5(x+1)      → 5*(x+1)
x y         → x*y
```

The parser treats a sequence of adjacent letters as one name, not as a product of single-letter variables. Thus `xy` is a variable named `xy`. A name immediately followed by parentheses is treated as a command or function call; if it is not a registered command or a previously defined function, the result is an unknown-command error. Consequently, enter `x*(x+1)` rather than `x(x+1)` when `x` is a variable.

### 9.2 Numbers and exactness

Integer literals are exact. Fractions are formed with `/`. Decimal and scientific-notation literals are approximate in Auto mode, while Exact mode converts finite decimal spellings to rational values:

```text
1/3             → 1/3
0.5             → 0.5 in Auto; 1/2 in Exact
1.25+0.25       → 1.5 in Auto; 3/2 in Exact
1.5e3           → 1500
```

Exact integers and rational values use normalized arbitrary-precision integer pairs internally, subject to size limits. Exact powers, roots, or algebraic simplifications are not a general symbolic simplifier: for example, `sqrt(4)` becomes `2`, but `sqrt(18)` remains `sqrt(18)`. The `approx(expression)` command, the approximate-evaluation shortcut, or Approximate mode requests a numerical value.

### 9.3 Operators

The common arithmetic operators are `+`, `-`, `*`, `/`, and `^`. `×`, `·`, and `÷` are accepted aliases for multiplication and division. Exponentiation associates from the right, so `2^3^2` is evaluated as `2^(3^2)`.

Relations include `=`, `<`, `>`, `≤`, `≥`, and `≠`; the ASCII spellings `<=`, `>=`, `!=`, and `/=` are normalized. Chained inequalities such as `0≤x≤2` are interpreted as conjunctions. A postfix `|` introduces a condition or substitution. For example:

```text
x^2|x=3       → 9
solve(x^2=4,x)|0≤x≤3
```

`and` and `or` combine Boolean conditions and are used in equation-system entry. `not` is available as a unary logical/bitwise command. The parser recognizes additional logical and implication operators, but they are not all supported for ordinary Boolean evaluation; do not assume that recognition implies execution.

Factorial is postfix `!`, transpose is postfix `ᵀ`, percent is postfix `%` (a value divided by 100), and a degree measure is postfix `°`. Degrees, minutes and seconds use `1°30′0″`; trigonometric functions treat degree-marked values as degrees regardless of the angle setting. The `rad` and `grad` unit suffixes and prime derivative notation are not evaluated and raise explicit errors instead of being read as factorials. Dotted list and matrix operators are available for element-by-element operations, including `.+`, `.-`, `.*`, `./`, and `.^` in supported contexts. `&` concatenates two strings.

The visible keypad `%` key has a secondary function in the interface; it should not be confused with Python's modulo operator. In Calculator, postfix percent divides by 100, so `50%` is `1/2` and `5%` is `1/20`. The Python page uses `%` for modulo independently.

### 9.4 Grouping, lists, matrices, and strings

Parentheses group expressions and supply function arguments. Braces create lists; square brackets and semicolons create matrices:

```text
{1,2,3}
[1,2;3,4]
```

Rows are separated by semicolons, and entries in a row by commas. Matrix elements must be scalar expressions. A quoted string is a string value; `&` joins strings. Lists and matrices can be combined with supported collection commands, but the parser's subscript syntax is not equivalent to general list indexing in the evaluator.

### 9.5 Functions, assignments, and statements

Use `→` to store an expression in a variable. `:=` also assigns. `Define f(x)=expression` defines a single-expression function; `f(x):=expression` is an alternate form:

```text
3→a
a^2
Define f(x)=x^2
f(3)            → 9
```

Colon separates statements on one line, and a line break is also a statement separator. A sequence returns the result of its last statement; earlier successful assignments are retained if the whole calculation succeeds. Writes are committed transactionally: an error prevents partial variable changes from being saved.

Some programming constructs are tokenized or parsed, but Calculator does not evaluate general program bodies. `If`, `For`, and similar control constructs should not be treated as supported Calculator programs. The Python page is a separate bounded interpreter.

### 9.6 Display-oriented argument templates

The editor has templates that put a parameter in a slot before the ordinary argument list. For example:

```text
root[3](27)
log[2](8)
```

These are adapted to the engine's argument order (`root(27,3)` and `log(8,2)`). A square placeholder `□` marks an empty template field. Complete all required placeholders before calculating or plotting.

Template form is not universal command syntax. The supported direct forms and argument order are listed in Chapter 10. An entry that looks like a template but contains missing or mismatched fields may raise a syntax error rather than a numerical error.

### 9.7 Substitution and constraints

The postfix substitution operator evaluates an expression after substituting a variable value:

```text
x^2|x=3       → 9
d(x^3,x)|x=2  → 12
```

Some solver and optimization calls accept a bounded condition using a chained inequality. The feature is limited to recognized forms and must refer to the variable being solved for. For other expressions, `|condition` is evaluated as a conditional expression; a false condition yields `undef`.

### 9.8 Parsed does not mean implemented

The lexer recognizes a larger vocabulary than the evaluator supports. Examples include some program statements, storage/conversion syntax, and unit tokens. In unsupported cases, the parser can produce a valid syntax tree that then fails during evaluation. Unit conversion operators and base-conversion operators are not functional Calculator features in this release. Binary and hexadecimal integer literals do evaluate through their `0b` and `0h` prefixes. See Chapter 21 for reliable boundaries and Chapter 25 for broader scope.

## 10. Complete command reference

This chapter documents the registered Calculator command surface and the supported overload counts in the current engine. The word **complete** here means the commands registered by this build, not the much larger command inventory in the CAS reference guide. Names are case-insensitive. Unless a command below says otherwise, use parentheses and comma-separated arguments.

### 10.1 Arithmetic and elementary functions

| Command | Arguments | Behaviour |
| --- | --- | --- |
| `abs(x)` | 1 | Absolute value; a complex value returns its modulus, so `abs(3+4i)` is `5`. |
| `approx(x)` | 1 | Convert a supported exact or symbolic value to an approximation. |
| `ceiling(x)` | 1 | Least integer not below `x`. |
| `floor(x)` | 1 | Greatest integer not above `x`. |
| `round(x[,places])` | 1 or 2 | Numeric rounding; `places` is from 0 to 12. |
| `sign(x)` | 1 | `-1`, `0`, or `1` for a numeric argument. |
| `iPart(x)` | 1 | Integer part, truncated toward zero. |
| `fPart(x)` | 1 | Fractional part left after `iPart`; `fPart(-2.5)` is `-0.5`. |
| `int(x)` | 1 | Greatest integer not above `x`; `int(-2.5)` is `-3`. |
| `mod(a,b)` | 2 | Remainder with the sign of the divisor; a zero divisor is rejected. |
| `real(z)` | 1 | Real part of a supported complex value; a real expression is returned unchanged. |
| `imag(z)` | 1 | Imaginary part of a supported complex value; a real expression gives `0`. |
| `conj(z)` | 1 | Complex conjugate. |
| `angle(z)` | 1 | Argument of a supported complex value in the current angle mode. |
| `sqrt(x)` | 1 | Square root, with negative input supported only in the rectangular-complex path. |
| `root(x[,n])` | 1 or 2 | Square root when `n` is omitted; otherwise the `n`th root, with integer index 1–64. |
| `exp(x)` | 1 | Exponential function `e^x`. |
| `ln(x)` | 1 | Natural logarithm of a positive real argument. |
| `log(x[,base])` | 1 or 2 | Logarithm; base defaults to 10. |
| `gcd(a,b)` | 2 | Greatest common divisor. |
| `lcm(a,b)` | 2 | Least common multiple. |
| `nCr(n,r)` | 2 | Number of combinations; integers and calculation bounds are enforced. |
| `nPr(n,r)` | 2 | Number of permutations; same argument bounds as `nCr`. |

The engine registers circular, inverse circular, hyperbolic, and inverse hyperbolic functions with one argument:

```text
sin cos tan
csc sec cot
arcsin arccos arctan
arccsc arcsec arccot
sinh cosh tanh
csch sech coth
arcsinh arccosh arctanh
arccsch arcsech arccoth
```

The engine's trigonometric implementation and exact special-angle support depend on angle mode. Functions not numerically resolvable at a given symbolic input can remain unevaluated. Hyperbolic functions do not depend on circular angle mode.

### 10.2 Algebra and polynomials

| Command | Arguments | Behaviour and limits |
| --- | --- | --- |
| `solve(equationOrRelation,x)` | variable forms are handled specially | Solves supported polynomial, rational, elementary, and selected periodic equations or inequalities. |
| `cSolve(equation,x)` | variable forms are handled specially | Complex equation solving for supported polynomial equations. |
| `linSolve(system,variables)` | variable forms are handled specially | Exact rational linear systems; the UI system dialog supplies the system structure. |
| `nSolve(equation,x[,lo,hi])` | 2, 3, or 4 | Numerical root search. The second argument may include an initial guess, such as `x=1`. |
| `expand(expression[,x])` | 1 or 2 | Expands a polynomial expression. |
| `factor(expression[,x])` | 1 or 2 | Factors an integer or polynomial expression. Integer factorization is bounded. |
| `zeros(expression,x)` | 2 | Real roots as a list. |
| `cZeros(expression,x)` | 2 | Complex-capable polynomial roots as a list. |
| `completeSquare(expressionOrEquation,x)` | 2 | Completes the square for a quadratic. |
| `polyCoeffs(expression[,x])` | 1 or 2 | Descending polynomial coefficient list. |
| `polyDegree(expression[,x])` | 1 or 2 | Polynomial degree. |
| `polyRoots(expressionOrCoefficients[,x])` | 1 or 2 | Real polynomial roots, with the same limitations as `zeros`. |
| `cPolyRoots(expressionOrCoefficients[,x])` | 1 or 2 | Complex-capable polynomial roots. |
| `polyEval(coefficients,value)` | 2 | Evaluates a polynomial from a descending coefficient list. |
| `polyQuotient(dividend,divisor[,x])` | 2 or 3 | Polynomial quotient. |
| `polyRemainder(dividend,divisor[,x])` | 2 or 3 | Polynomial remainder. |
| `piecewise(expr,condition[,expr,condition…][,otherwise])` | variable | Selects the first true condition; unresolved conditions can remain symbolic. |

The command registry has special variable-list overloads for `solve`, `cSolve`, and `linSolve`; they accept a system representation plus one or more variable names. `solve` supports equation lists and `and`-joined systems. `linSolve` requires a unique solution when called in its list-result form. General symbolic parameter assumptions and all symbolic systems are not supported.

### 10.3 Calculus and sequences

| Command | Arguments | Behaviour |
| --- | --- | --- |
| `d(expression,x[,order])` | 2 or 3 | Symbolic derivative; order 1–10 through the general calculus path. |
| `derivative(expression,x[,order])` | 2 or 3 | Alias for the symbolic derivative path. |
| `nDerivative(expression,x=point[,order])` | 2 or 3 | Numerical derivative evaluated at a supplied point; supported orders are 1 and 2. |
| `integral(expression,x)` | 2 | Indefinite antiderivative when a supported rule resolves it; no arbitrary constant is appended. |
| `integral(expression,x,constant)` | 3 | Antiderivative with an integration constant represented by the supplied value. |
| `integral(expression,x,lower,upper)` | 4 | Definite integral; uses an antiderivative where available and checks against numerical integration, otherwise uses bounded numerical integration. |
| `nInt(expression,x,lower,upper)` | 4 | Numerical definite integration. |
| `limit(expression,x,point[,direction])` | 3 or 4 | Limit attempt with a bounded symbolic/numerical method; directional interpretation is limited. |
| `tangentLine(expression,x,point)` | 2 or 3 | Tangent line; supports an evaluation point in the variable form. |
| `normalLine(expression,x,point)` | 2 or 3 | Normal line; supports an evaluation point in the variable form. |
| `domain(expression,x)` | 2 | Selected real-domain conditions for supported rational and elementary expressions. |
| `sumseq(expression,index,lower,upper)` | 4 | Finite sum. |
| `prodseq(expression,index,lower,upper)` | 4 | Finite product. |
| `seq(expression,index,lower,upper[,step])` | 4 or 5 | List of sequence terms, limited to 512 generated items. |
| `fMin(expression,x[,lower,upper])` | 2, 3, or 4 | Candidate minimizing input, with bounded search window. |
| `fMax(expression,x[,lower,upper])` | 2, 3, or 4 | Candidate maximizing input, with bounded search window. |
| `nfMin(expression,x[,lower,upper])` | 2, 3, or 4 | Numerical minimum location. |
| `nfMax(expression,x[,lower,upper])` | 2, 3, or 4 | Numerical maximum location. |

Square-bracket sum/product notation is an editor template, not a distinct arity:

```text
sumseq(k^2,k,1,5)
prodseq(k,k,1,5)
```

The calculus implementation includes common power, product, quotient, chain, and elementary-function differentiation rules. It does not provide a general-purpose symbolic integration algorithm. Numerical integration is finite-precision and may reject singular or difficult intervals.

### 10.4 Probability and random commands

| Command | Arguments | Meaning |
| --- | --- | --- |
| `normPdf(x[,mu[,sigma]])` | 1, 2, or 3 | Normal probability density at `x`; defaults are mean 0 and standard deviation 1. |
| `normCdf(lower,upper[,mu[,sigma]])` | 2, 3, or 4 | Probability between the two bounds; defaults are standard normal parameters. |
| `invNorm(area[,mu[,sigma]])` | 1, 2, or 3 | Inverse left-tail area; `area` must be strictly between 0 and 1. |
| `binomPdf(n,p[,x])` | 2 or 3 | Binomial probability mass; omitted `x` returns a list of masses. |
| `binomCdf(n,p[,upper])` | 2 or 3 | Cumulative probability from zero through `upper`; omitted bound returns cumulative values. |
| `binomCdf(n,p,lower,upper)` | 4 | Probability over the inclusive integer range. |
| `invBinom(area,n,p[,form])` | 3 or 4 | Binomial quantile; form 1 requests a small boundary/CDF matrix. |
| `invBinomN(area,p,k[,form])` | 3 or 4 | Inverse trial-count calculation; form 1 requests a boundary/CDF matrix. |
| `rand([count])` | 0 or 1 | Uniform pseudo-random value(s) in [0,1). |
| `randInt(lower,upper[,count])` | 2 or 3 | Uniform integer sample(s), inclusive endpoints. |
| `randNorm(mu,sigma[,count])` | 2 or 3 | Normal random sample(s); sigma must be positive. |
| `randBin(n,p[,count])` | 2 or 3 | Binomial random sample(s). |

Distribution arguments can be lists, in which case the operation is applied element-by-element when list lengths agree. Random commands use the platform's random generator; there is no Calculator random-seed command in the active evaluated command set.

The one-proportion interval is a statement-style command rather than a registered function:

```text
zInterval_1Prop successes,sampleSize[,confidenceLevel]
```

It calculates a normal-approximation interval and stores result fields such as `stat.CLower`, `stat.CUpper`, `stat.p̂`, `stat.ME`, `stat.n`, and `stat.results`.

### 10.5 Lists, vectors, and matrices

The following commands are registered for collection work. Matrix row/column indices are one-based.

| Command | Arguments | Purpose |
| --- | --- | --- |
| `augment(a,b)` | 2 | Concatenate lists or append matrix columns, depending on input type. |
| `colAugment(a,b)` | 2 | Append matrix rows. |
| `dim(value)` | 1 | Dimensions/length information for supported values. |
| `rowDim(matrix)` / `colDim(matrix)` | 1 | Matrix row or column count. |
| `diag(value)` | 1 | Diagonal matrix from a list, or diagonal list from a matrix. |
| `dotP(a,b)` / `crossP(a,b)` | 2 | Dot or cross product of supported list vectors. |
| `norm(matrix)` | 1 | Matrix norm. |
| `unitV(matrix)` | 1 | Unit-vector operation on supported matrix representation. |
| `identity(n)` | 1 | Identity matrix. |
| `newList(n)` | 1 | Zero-filled list. |
| `newMat(rows,columns)` | 2 | Zero-filled matrix. |
| `list►mat(list,columns)` | 1 or 2 | Reshape a list to a matrix; the one-argument form uses the supported default. |
| `mat►list(matrix)` | 1 | Flatten matrix entries to a list. |
| `det(matrix[,tolerance])` | 1 or 2 | Determinant. |
| `ref(matrix[,tolerance])` / `rref(matrix[,tolerance])` | 1 or 2 | Row echelon or reduced row echelon form. |
| `simult(matrix,rhs[,tolerance])` | 2 or 3 | Solve a square linear system. |
| `rowAdd(matrix,row1,row2)` | 3 | Add one row to another. |
| `rowSwap(matrix,row1,row2)` | 3 | Swap rows. |
| `mRow(multiplier,matrix,row)` | 3 | Multiply a row by a scalar. |
| `mRowAdd(multiplier,matrix,source,destination)` | 4 | Add a multiple of one row to another. |
| `subMat(matrix,firstRow,firstColumn[,lastRow,lastColumn])` | 2–5 | Extract a submatrix; the shorter form selects the remaining extent. |
| `sum(value[,dimension[,start]])` | 1–3 | Sum list items or matrix values by supported dimension/range. |
| `product(value[,dimension[,start]])` | 1–3 | Product counterpart to `sum`. |
| `cumulativeSum(value)` | 1 | Cumulative sum. |

### 10.6 Descriptive statistics

| Command | Arguments | Result |
| --- | --- | --- |
| `mean(data[,frequency])` | 1 or 2 | Arithmetic or weighted mean. |
| `median(data[,frequency])` | 1 or 2 | Median, including midpoint averaging for even samples. |
| `stDevSamp(data[,frequency])` | 1 or 2 | Sample standard deviation. |
| `stDevPop(data[,frequency])` | 1 or 2 | Population standard deviation. |
| `varSamp(data[,frequency])` | 1 or 2 | Sample variance. |
| `varPop(data[,frequency])` | 1 or 2 | Population variance; requires a list. |

Frequencies must be nonnegative integers and match the data length. Zero-frequency observations are ignored. Dispersion requires at least two observations. Results may remain exact when the inputs are exact; weighted frequency calculations do not expand the input list.

### 10.7 Command families not included

The command inventory and audit files list many additional CAS-reference commands. They are not part of this registered evaluator merely because the parser accepts their spelling. Finance, general unit conversion, broad inferential statistics, program statements, geometry, 3D, and numerous symbolic operations remain outside the active Methods surface. Refer to `compatibility/cas-command-inventory.md` for the discovered reference inventory and `compatibility/known-differences.md` for explicit gaps.

## 11. Variables, functions, and scope

### 11.1 Problem variables

Variables belong to a problem. Calculator calculations and Graphs pages in that problem use the same saved variable scope. A new problem starts with its own variables. Scratchpad uses a separate temporary problem and does not edit the document's problem variables.

Assign a value with either supported form:

```text
3→a
a:=3
```

Delete through **Actions → Delete Variable**, `DelVar` where accepted by the active statement path, or by using the variable tools available in the interface. Reserved names such as mathematical constants and registered commands cannot be assigned. The calculation engine limits its active scope to 128 variables; document import validation permits up to 256 stored entries, so a document can contain more stored variables than a single calculation may safely evaluate.

### 11.2 Function definitions

Define a single-expression function:

```text
Define f(x)=x^2+1
f(3)             → 10
```

or use:

```text
f(x):=x+1
```

Definitions are stored with the problem and can be referenced by later calculations and graph expressions. Function parameters shadow same-named variables while the function is evaluated. A function can call another function already defined in the scope. Redefinition replaces the existing value under that name.

Function bodies are expressions, not general Calculator programs. A `Define f(x):=...` spelling is not accepted by the current parser; use the documented `Define f(x)=...` form or direct `f(x):=...`.

### 11.3 Assignment and expression functions

An entry may contain more than one colon-separated statement. This is useful for a short sequence of assignments and a final result:

```text
a:=2:b:=a+1:b^2     → 9
```

The final statement supplies the displayed result. Stored values and function definitions are committed only after successful calculation. If an entry fails, its partial writes are not committed.

### 11.4 `ans`, page history, and snapshots

`ans` refers to the latest result for the active Calculator page. History is page-specific and stores the original source, typed result, and approximate/exact request. A history result is a snapshot: changing a variable later does not recompute old rows.

The Graphs application has its own expressions and graph state. It can see problem variables and functions but does not append every plotted sample or trace operation to Calculator history. Spreadsheet named lists are linked into the problem-level variable view when their owning page is evaluated.

### 11.5 Names and supported data

Variable names are normalized to lower case by the parser. Names must begin with a letter; subsequent characters can include digits and underscores. Avoid reserved command names, constants, `ans`, and built-in object-property names. The document validator rejects unsafe property-like names on import.

Lists can be stored as values and used by registered collection commands. Spreadsheet list names are separate from cell addresses; list names must be unique and must not collide with Calculator commands or reserved names. See Chapter 17 for cross-page behavior.

## 12. Algebra and equation solving

### 12.1 Polynomial expressions

Polynomial tools operate on exact rational coefficients and a specified variable, or infer a single variable when the expression contains exactly one. Examples:

```text
expand((x+1)^4)
factor(x^4-1)
polyCoeffs(x^3-2x+1,x)     → {1,0,-2,1}
polyDegree(x^3-2x+1,x)     → 3
polyQuotient(x^3-1,x-1,x)  → x^2+x+1
polyRemainder(x^3-1,x-1,x) → 0
```

Polynomial degree is limited to 64 in construction paths. The engine can factor integer constants and common rational polynomial factors; it does not guarantee a complete symbolic factorization over every field. `sqrt(8)` and related radical forms may not be simplified.

`zeros` and `polyRoots` return real roots. For higher-degree polynomials, exact mode may retain unresolved factors, while Auto mode can use real-root isolation and approximations. `cZeros` and `cPolyRoots` provide complex-specific paths. Complex roots for higher-degree factors can be approximate outside exact low-degree cases.

### 12.2 Linear and elementary equations

Use `solve(equation,variable)` for supported equations:

```text
solve(2x+3=7,x)             → x=2
solve(x^2-5x+6=0,x)         → x=2 or x=3
solve(sqrt(x)=2,x)          → x=4
solve(abs(x-1)=2,x)         → x=-1 or x=3
solve(2^x=8,x)              → x=3
solve(2^x=3,x)              → x=log(3,2)
solve(abs(x)=x,x)           → x≥0
solve(abs(x)=x^2,x)         → x=-1 or x=0 or x=1
solve(abs(x)<3,x)           → x>-3 and x<3
```

Elementary inversion covers selected arithmetic transformations, logarithms, exponentials, square roots, absolute values, and trigonometric forms. Periodic trigonometric solutions use an integer parameter such as `n1`. A supported bounded inequality can reduce these branches to a finite interval. An absolute-value equation with one absolute term is squared and filtered against the sign requirement; absolute-value inequalities with a constant comparison bound are split into the corresponding interval or union. Nested absolute values and inequalities whose comparison bound contains the variable remain open and can fall back to a flagged numerical candidate.

The solver is not a general assumption-based algebra system. If coefficients contain unknown parameters, the equation may be returned unchanged. Some exact polynomial roots are returned in forms such as `sqrt(8)/2` rather than a conventional simplified radical.

### 12.3 Rational equations and restrictions

Rational polynomial solving tracks denominator restrictions and cancels roots that were excluded by an original denominator:

```text
solve((x-1)/(x+2)=0,x)       → x=1
solve((x^2-1)/(x-1)=0,x)     → x=-1
solve(x/x=1,x)               → x≠0
```

Inequalities for rational polynomial expressions are handled by sign analysis for supported exact rational roots. If a sign chart cannot resolve the expression, the original relation may remain unresolved. General transcendental inequalities are not supported.

### 12.4 Systems

For a linear system, use the Calculator menu's system wizard or a direct list/conjunction form where appropriate:

```text
linSolve(2x+y=5 and x-y=1,{x,y})    → {2,1}
```

Exact rational elimination handles supported linear systems with up to 12 equations and variables. `linSolve` expects a unique solution in its list-result form; dependent or inconsistent systems produce errors. `solve` can represent underdetermined linear relationships and also has a limited two-equation nonlinear substitution path. Nonlinear numerical systems require initial guesses and are bounded to at most eight equations/variables.

### 12.5 Numerical solving

`nSolve` and numerical fallbacks use bounded iterative methods with residual checks. Examples:

```text
nSolve(cos(x)=x,x=1)
nSolve(x^2=4,x,-1,3)
```

A numerical search returns a candidate, not proof of all roots. A start guess can affect which branch is found. Search intervals, discontinuities, repeated roots, narrow roots, and poorly scaled functions can cause a miss or a non-convergence error. For a general equation, `solve` may return one numerical candidate and state that other solutions may exist.

### 12.6 Complex solutions

Real `solve` does not report non-real roots; use `cSolve` or `cZeros` for supported complex polynomial cases:

```text
solve(x^2+1=0,x)       → false
cSolve(x^2+1=0,x)      → x=-i or x=i
```

The document's complex setting controls supported ordinary operations such as square roots. It does not transform every real command into a complex command. Use complex-specific solver names when the requested result is complex.

## 13. Calculus

### 13.1 Symbolic derivatives

The derivative command accepts an expression, variable, and optional positive order:

```text
d(x^3,x)        → 3*x^2
d(x^3,x,2)      → 6*x
d(sin(x),x)     → cos(x)
```

Common algebraic, trigonometric, inverse-trigonometric, and hyperbolic rules are implemented, including chain and product rules. Angle mode affects the derivative scale for circular functions. Unsupported derivative forms can remain as a symbolic `d(...)` expression rather than produce a numerical value.

Substitute a point with the postfix condition:

```text
d(x^3,x)|x=2   → 12
```

### 13.2 Numerical derivatives

`nDerivative(expression,x=point[,order])` returns a finite approximation at the required point:

```text
nDerivative(x^3,x=2)       → 12
```

Only first and second numerical derivative orders are accepted. If the point is missing, the expression is undefined there, or the approximation is non-finite, the calculation fails.

### 13.3 Antiderivatives and definite integrals

The engine recognizes a subset of elementary antiderivatives:

```text
integral(x^2,x)          → x^3/3
integral(x^2,x,0,2)      → 8/3
```

An indefinite integral does not append `+C`. The three-argument form supplies the constant value. A definite integral first attempts a symbolic antiderivative where available and uses bounded quadrature for numeric evaluation. `nInt` requests numerical definite integration directly:

```text
nInt(sin(x),x,0,pi)     → approximately 2
```

The adaptive quadrature path has finite depth and work limits. Improper bounds are transformed to finite intervals, but convergence is not guaranteed. Singularities inside the interval, oscillatory functions, or extreme scales can produce a non-convergence or divergence error.

### 13.4 Limits

`limit(expression,x,point[,direction])` attempts to determine a limit using symbolic simplification and numerical probes. Examples such as `limit(sin(x)/x,x,0)` can resolve. Limits at poles, jumps, oscillatory points, and expressions requiring a proof beyond the implemented patterns may remain symbolic or fail. Direction is an integer selector in the current evaluator, not an unrestricted textual `left`/`right` option.

### 13.5 Tangents, normals, extrema, and domains

`tangentLine` and `normalLine` return a line at a supplied point. Function optimization commands search a bounded interval; unbounded calls use a finite internal search window, so they cannot establish a global extremum. `fMin` and `fMax` can return `false` when a bounded extremum is not found; `nfMin` and `nfMax` return numerical positions.

`domain(expression,x)` generates conditions for supported cases such as rational denominators, square roots, logarithms, inverse circular functions, and selected trigonometric poles. It is not a complete domain theorem prover and does not calculate general ranges.

### 13.6 Sequences and finite aggregation

`seq` returns a list with an inclusive bound when reached by the step; the default step is 1. The result is capped at 512 items. `sumseq` and `prodseq` evaluate a finite sum or product, respectively:

```text
seq(k^2,k,1,5)            → {1,4,9,16,25}
sumseq(k,k,1,10)          → 55
prodseq(k,k,1,5)          → 120
```

These commands do not solve general recurrences or infinite series.

## 14. Probability and statistics

### 14.1 Normal distribution

`normPdf` evaluates a density, `normCdf` evaluates probability between lower and upper bounds, and `invNorm` returns a quantile. Defaults are standard normal:

```text
normPdf(0)            → approximately 0.398942280401
normCdf(0,1)          → approximately 0.341344746069
normCdf(-infinity,0)  → 0.5
invNorm(0.975)        → approximately 1.95996398454
```

`normCdf(0,1)` is the area between 0 and 1, not a call that supplies mean and standard deviation. To specify a nonstandard normal distribution, supply `mean` and `standard deviation` after the bounds, for example `normCdf(0,10,5,2)`.

The normal implementation uses numerical tail routines and finite binary64 arithmetic. Extremely small tail probabilities can underflow to zero.

### 14.2 Binomial distribution

The probability mass function accepts trial count, success probability, and optionally a success count. Without a success count it returns all masses. The cumulative distribution has an inclusive upper bound, or an inclusive lower/upper pair:

```text
binomPdf(10,0.5,3)       → 0.1171875
binomCdf(10,0.5,3)       → 0.171875
binomCdf(10,0.5,2,4)     → 0.3662109375
```

The engine supports trial counts through 10,000 for bounded calculations, but a full distribution list is prohibited at 512 or more trials; provide an explicit value or range instead. Probabilities must be in [0,1]. The inverse commands return a quantile or an optional boundary/CDF matrix.

### 14.3 Random values

`rand`, `randInt`, `randNorm`, and `randBin` accept optional sample counts, capped at 512. `randInt` includes both endpoints. `randNorm` requires a positive standard deviation. No fixed seed is stored in the document, so generated sequences are not promised to repeat between runs.

### 14.4 One-proportion interval

The Calculator Statistics menu includes a one-proportion z interval. Input is the number of successes, sample size, and optional confidence level. The default level is 0.95. The procedure uses a normal approximation and exposes the interval endpoints and related summary values in `stat.*` variables. It is not an exact binomial interval and does not replace the full set of statistical tests and interval procedures in a dedicated statistics system.

### 14.5 Descriptive and weighted statistics

The list commands `mean`, `median`, `stDevSamp`, `stDevPop`, `varSamp`, and `varPop` accept a list and optionally a same-length frequency list. Frequencies are nonnegative integers. `sum`, `product`, and `cumulativeSum` also operate on lists. Matrix summaries are supported for selected operations, with results organized by columns or rows according to the chosen dimension.

Quartile summaries, regression wizards, all hypothesis tests, ANOVA, and the full TI statistical result-variable catalogue are not available as a complete feature set. Spreadsheet statistics provide a separate implemented workflow described in Chapters 15 and 17.

## 15. Lists, matrices, and descriptive statistics

### 15.1 Lists

A list literal uses braces and comma-separated entries:

```text
{2,4,6,8}
```

Element-wise arithmetic supports a scalar with a list, or two same-length lists. Mismatched list lengths raise an error. List values are used by descriptive statistics, sequence generation, distributions, and spreadsheet links. Evaluation list construction is bounded by input and document size rules; the file validator accepts stored result lists up to 512 entries.

The current evaluator's parsed subscript syntax is not a general indexing feature for list literals or variables. Such expressions may fail with “Storage is only supported at the top level.” Use a spreadsheet cell or an appropriate list command rather than assuming Python-style indexing.

### 15.2 Matrix literals and arithmetic

Matrix rows use semicolons, and entries use commas:

```text
[1,2;3,4]
```

Matrix arithmetic includes scalar addition/subtraction, scalar division, matrix addition/subtraction, matrix multiplication, integer matrix powers, elementwise dotted operators, transpose, and supported comparisons. Division with a scalar on the left is not generally supported. Matrix powers require an integer exponent; the engine limits matrix dimensions to 64 and total cells to 512.

The matrix product follows row-by-column multiplication. For example:

```text
[1,2;3,4]*[5;6]       → [17;39]
[1,2;3,4]^2           → [7,10;15,22]
det([1,2;3,4])        → -2
```

### 15.3 Matrix construction and transformation

`identity(n)` creates an identity matrix. `newMat(rows,columns)` creates a zero matrix. `diag(list)` constructs a diagonal matrix, while `diag(matrix)` extracts the diagonal. `list►mat(list[,columns])` reshapes list values, and `mat►list(matrix)` flattens matrix values in row-major order. `augment` and `colAugment` have distinct append orientations; check their input and output shapes.

`ref` and `rref` perform row reduction; `simult` solves a square linear system. Row operations include `rowAdd`, `rowSwap`, `mRow`, and `mRowAdd`. `subMat` uses one-based row and column bounds. `dim` returns shape information and, for supported list/string values, a length.

The `norm` command expects a matrix representation. `dotP` and `crossP` are the vector operations that accept list vectors. `unitV` is implemented on the collection/matrix path; do not assume every list-vector spelling is accepted.

### 15.4 Collection statistics

For one-dimensional data:

```text
mean({1,2,3})                 → 2
median({1,2,3,4})             → 5/2
stDevSamp({1,2,3})            → 1
varPop({1,2,3})               → 2/3
cumulativeSum({1,2,3})        → {1,3,6}
```

Sample variance divides by `n−1`; population variance divides by `n`. If any data value is approximate, the result is approximate. Exact data can retain rational results or symbolic square roots.

### 15.5 Spreadsheet lists and calculator lists

Lists created in Calculator can be stored as problem variables. Lists named in a spreadsheet column are exposed through the shared problem variable scope when linked/evaluated. The spreadsheet's formulas and calculated statistics are read-only outputs; manually entered cells and named-column definitions are separate persisted data. See Chapter 17 for the complete page workflow.

---

# Part IV — Applications

## 16. Graphs

### 16.1 Graph page and expressions

A Graphs page stores up to eight real-valued function expressions of `x`, a viewing window, optional slider definitions, and optional scatter-list selections. Empty pages begin with an entry row. Enter or confirm an expression to plot it. Expressions are evaluated with the shared calculation engine in approximate mode, using problem variables and page sliders.

The default window is:

```text
xMin = -10     xMax = 10
yMin = -6      yMax = 6
```

Each curve is sampled at 480 intervals across the current x-window. Undefined or non-finite values create gaps. The plot is a sampled approximation, not an exact rendering of every feature. A narrow spike, close root pair, discontinuity, or rapidly oscillating curve can be missed or misrepresented at the current sampling density.

### 16.2 Entering functions and sliders

Graph expressions support the graph-compatible subset of Calculator expressions. They must be a single expression; assignments and statement forms are rejected. Up to eight expressions can be saved. Function navigation moves among rows.

When a plotted expression contains an unassigned parameter, confirmation can offer a slider. A slider stores a name, minimum, maximum, step, and current value. Up to eight sliders are allowed on a page. Slider values are supplied to the graph evaluator; they do not redefine the problem variable of the same name. Remove a selected slider or graph object with Delete/Backspace when focus is in the Graphs workspace.

The graph expression parser has special handling to support common implicit products in function notation. This does not turn every ambiguous string into multiplication. Use `*` when a name could be interpreted as a command or multi-letter variable.

### 16.3 Window, zoom, pan, and fit

**Window Settings** edits the four bounds. Bounds must be finite, ordered, and within the supported magnitude. **Zoom Standard** restores the standard window. **Zoom In** and **Zoom Out** change both axis ranges around their midpoints. **Zoom Trig** uses the current angle mode to set a two-turn horizontal window and vertical range −2 to 2. **Zoom Fit** adjusts the y-range to sampled curve and scatter values; it does not infer an ideal x-range for arbitrary functions.

Drag the plot to pan. Scroll to zoom around the pointer; horizontal wheel movement pans horizontally. Trackpad pinch has a horizontal zoom path. Zoom and pan update the page's saved window. Plot analysis overlays are session objects and are not part of the serialized graph data.

### 16.4 Trace and table

**Trace** evaluates a chosen curve at a typed x-coordinate. The arrow keys in trace mode change x by one hundredth of the visible x-span. Clicking the plot can set a point, and a snapped nearby feature may be offered by the plot's selection logic.

**Table** toggles a sampled value table for the plotted functions. Its first x value is the least integer not below `xMin`; its step is at least 1 and is selected to show approximately 20 rows across the window. Undefined evaluations display as `undef`. This is not a general table setup with user-defined start and step.

### 16.5 Analyze Graph

The active analysis tools are:

- **Zero** — find a root in a selected interval;
- **Minimum** and **Maximum** — find an extremum in a selected interval;
- **Intersection** — find where two selected functions meet;
- **dy/dx** — estimate slope at a point;
- **Integral** — numerically integrate one function over a selected interval;
- **Bounded Area** — numerically integrate the absolute difference between two functions.

For bounded tools, choose one or two curves, then enter or select bounds. Pointer selection can snap to nearby graph features; keyboard arrows move the current x-coordinate and Enter selects it. Measurements are shown with coordinates or a value label; area and integral measurements display shading. The numerical algorithms operate on function evaluations and bounded intervals. A result is not an algebraic proof and can fail near singularities or where sample-based detection is inadequate.

The Analyze Graph results can be selected and their labels repositioned. Delete removes a selected measurement. Curves and sliders can also be selected for status information and deletion.

### 16.6 Scatter overlays and sharing

The Graphs page can select one or two named spreadsheet lists as scatter x/y data. The x-list is required for points; a y-list supplies paired coordinates. Points outside the current window are not drawn. Linked lists are shared by name, but the graph page does not provide arbitrary data transformations or regression tools of its own.

### 16.7 Graph limits

Graphs supports ordinary real functions, not general relations, polar/parametric/3D plots, geometry objects, or implicit curve tracing. The Graphs menu includes unavailable reference-style entries; these are explicitly disabled. Sampling, root finding, extrema, and numerical integration all have finite limits. Refer to Chapter 21 when a graph looks incomplete or an analysis result is absent.

## 17. Lists & Spreadsheet

### 17.1 Grid and dimensions

Each spreadsheet page has 16 columns (`A` through `P`) and up to 256 rows. The page grows its visible row count as needed rather than rendering all rows at startup. Each column has:

1. a name field in the header;
2. a formula field;
3. editable cells below.

Column names are unique list names and become named list variables. Cell addresses use a letter and row number, such as `a1` or `p256`.

### 17.2 Entering cells and formulas

Type a value or Calculator expression in a cell and move away to commit it. A cell entry beginning with `=` is evaluated as a formula. A plain unquoted name that is unresolved can be treated as text; a quoted expression yields a string value.

Column formulas begin with `=` and must evaluate to a list of no more than 256 items. Formula columns and statistics-result columns are read-only at the cell level. Spreadsheet expressions may reference:

- problem variables and functions;
- named spreadsheet lists;
- cells such as `a1`;
- whole columns using the `a[]`-style reference.

Circular dependencies are detected and reported. Formula dependency depth/work is bounded. When a formula fails, the cell displays an error indicator and its title contains the error detail.

### 17.3 Named lists and linking

Set a column name, for example `time`, to expose its values as the problem variable `time`. A name must be unique across spreadsheet lists and valid as a Calculator variable. Empty cells are treated as missing/undefined in list construction; the list extends through the last populated row in that column.

When Calculator uses a linked spreadsheet list, the app supplies its current evaluated value to the calculation. A successful calculation stores the current result snapshot in history. Editing a source cell does not retroactively change a past Calculator history result.

### 17.4 Selection, navigation, and paste

Click a column heading to select it. Shift-click or Shift+arrow on headings extends a contiguous selection. The menu can select the current row or column. Enter and the vertical arrow keys move between the name, formula, and cell rows for the active column. Tab moves horizontally between columns.

Tab-separated or newline-separated clipboard text pasted into an editable cell fills a rectangular region, clipped to the grid boundary. Existing formula and computed-statistics columns are skipped. Individual cell entries are limited to 2,048 characters.

### 17.5 Spreadsheet tools

The implemented tools include:

- **Go To** — focus a cell from `A1` to `P256`;
- **Fill** — copy a source value or formula downward in the same column, adjusting recognized relative cell references by row;
- **Sort** — sort selected manually entered columns by a selected numeric key column, ascending or descending;
- **Clear** — clear manually stored content and column metadata for the selected column, including its calculated statistics where applicable;
- **Quick Graph** — create or update a graph page from one or two selected, named adjacent columns;
- **Summary Plot** — open a bar-plot workflow for two named lists;
- **Recalculate** — request a fresh evaluation.

Sort is restricted to numeric values in the chosen key column. Formula columns and calculated statistics columns cannot be sorted using this route. Fill supports the implemented relative-reference rewrite; it is not a complete spreadsheet copy/fill engine.

### 17.6 Statistical analysis wizard

The spreadsheet's **Statistics** menu can create one-variable statistics, two-variable statistics, and linear regressions in `mx+b` or `a+bx` form. The dialog selects source lists, optional frequency list, and a destination pair of adjacent columns. Result labels and values occupy the two destination columns and are calculated/read-only.

One-variable and two-variable summaries include means, sums, sums of squares, sample and population standard deviations, extrema, quartiles, median, and related fields. Regression outputs include parameters and correlation statistics. Frequencies must be nonnegative integers and all input lists must have compatible lengths. Rows with undefined input values are skipped by the analysis engine; invalid numeric inputs or frequencies raise errors.

This is a focused subset of the TI spreadsheet Statistics menu. It is not a complete catalogue of every regression, test, interval, or statistical output.

## 18. Data & Statistics

### 18.1 Data source and axis selectors

Data & Statistics reads named lists from the current problem. The page stores x and y list names, plot type, histogram configuration, frequency list, and optional display toggles. Select the x/y variables from the plot surface or use the menu's axis routes. If no usable x-variable is selected, the workspace reports that a list is required.

The automatic plot type depends on data: numeric paired lists generally produce a scatter plot; categorical data produce a categorical chart; a single numeric list can appear as a dot-style distribution.

### 18.2 Plot types

Available plot types are:

- Automatic;
- Dot Plot;
- Scatter Plot;
- X–Y Line Plot;
- Box Plot;
- Standard Box Plot;
- Histogram;
- Normal Probability Plot;
- Dot Chart;
- Bar Chart;
- Pie Chart;
- Residual Plot.

The **Box Plot** is the modified box plot, which marks outliers using the 1.5-IQR rule; **Standard Box Plot** uses the full data range for whiskers. Categories, paired observations, and numeric-only requirements vary by plot type. Missing or non-numeric values are filtered according to the model; invalid frequencies are reported.

### 18.3 Histograms

Histogram bins are equal width. **Bin Settings** accepts 1–40 bins. **Histogram Scale** selects Frequency, Percent, or Density. The page stores the selection. A normal-density overlay can be toggled in the available histogram Analyze menu when the necessary density configuration and data summary are valid.

### 18.4 Regression and residuals

Scatter and X–Y Line plots can show a linear regression of form `mx+b`. The displayed fit is computed from paired numeric observations and optional frequencies. Residual plots use a corresponding linear fit and display observed-minus-predicted residuals. A fit requires at least two distinct x-values; otherwise it is unavailable or reports an error.

The Data & Statistics regression is a display feature. It does not expose the entire regression output set or all TI regression models.

### 18.5 Menus and persistence

The page's Plot Type menu selects a chart. Plot Properties focuses or changes x/y variables, frequency list, histogram scale, and bins. Analyze conditionally exposes normal PDF overlay or regression controls, depending on the current plot type. The saved data-page configuration is part of `.studycas`; the rendered chart is regenerated from the saved lists and options.

### 18.6 Plot limitations

The application supports one saved plot configuration per Data & Statistics page. It does not provide multiple simultaneous plot definitions, split-variable layouts, free-form movable analysis objects, all axis range controls, or the full reference software's statistics menus. Categorical weighting, missing data, and plot-specific behavior are implemented by this project's data model and should not be assumed to match every reference convention.

## 19. Python

### 19.1 Two views

A Python page contains an editor and a shell view. The source is saved in the document. **Check Syntax & Save** compiles the source and reports success without executing it. **Run** compiles and executes the program, then switches to the shell. The shell supports one-line commands and expressions; expression results are printed. The menu changes depending on whether the editor or shell is active.

Keyboard shortcuts are Cmd/Ctrl+R to run and Cmd/Ctrl+B to check syntax. Enter in the editor inserts a newline and indents; Tab inserts four spaces. The supported indentation model uses spaces and requires consistently indented blocks.

### 19.2 Language subset

The interpreter is a custom bounded subset, not CPython. It supports variables, arithmetic, comparisons, Boolean operations, lists, indexing, `if`/`elif`/`else`, `while`, `for`, `break`, `continue`, `def`, `return`, and `pass`. It supports `import math` and selected `from math import ...` names.

Supported built-ins are:

```text
print, range, len, abs, int, float, str, sum
```

The `math` subset is:

```text
pi, e, sqrt, sin, cos, tan, floor, ceil, exp, log
```

`range` accepts one to three integer arguments and produces at most 2,048 values. Lists support concatenation, repetition, indexing, and bounded equality. Strings support basic operations, including concatenation and repetition. The grammar intentionally omits many Python features.

### 19.3 Runtime and persistence

Program output is shown in a console-like shell. Errors include a source line number where available. A run creates a fresh runtime for the program; the interactive shell maintains globals while the current page session remains active. Moving away from or reopening a Python page reinitializes the runtime and clears shell history/output; only source text persists.

Limits include source up to 16,000 characters, 400 nonblank lines, 20,000 execution steps, 2,048-item lists/ranges, 32,000 characters of execution output, 256 variables, and call depth 40. Additional expression, string, nesting, and value budgets apply.

### 19.4 Deliberate exclusions

There is no operating-system process access, arbitrary file access, network access, third-party package installation, graphics API, or CPython compatibility promise. Classes, decorators, generators, exceptions, comprehensions, and most standard-library modules are absent. The interpreter parses and evaluates its own AST; it does not execute source as JavaScript.

## 20. Document files and save/reopen workflows

### 20.1 Startup and explicit saves

The application starts with a blank in-memory document. It does not silently restore a previously opened document from local storage. Save explicitly through the Document menu; the browser downloads a JSON-based file named `calculator.studycas`. Open accepts `.studycas` and JSON files that satisfy the Study CAS schema. The optional native macOS wrapper uses native open/save panels.

### 20.2 What is saved

The version 1 document stores:

- document settings;
- up to 32 problems;
- up to 32 pages per problem;
- problem-scoped variables;
- page-specific Calculator history and `ans`;
- Graphs expressions, windows, sliders, and scatter-list references;
- spreadsheet cell sources, formulas, named columns, and statistics requests;
- Data & Statistics configuration;
- Python source code.

Ephemeral state is not saved as a persistent calculation result: current editor selection, open menus/dialogs, graph trace position, graph analysis markers, current graph table visibility, Python shell runtime/output, and active selections are recreated/reset.

### 20.3 Format and validation

The file is UTF-8 JSON with fields similar to:

```json
{
  "format": "study-cas",
  "version": 1,
  "settings": { "...": "..." },
  "problems": [
    {
      "variables": {},
      "pages": [
        { "history": [], "ans": null }
      ]
    }
  ]
}
```

This is an implementation description, not a promise that arbitrary hand-edited JSON will be accepted. The importer checks version, settings, value types, page structures, names, history, graph bounds, spreadsheet structure, and app-specific limits. Stored history source is reparsed to rebuild its syntax tree. Unknown versions or malformed values are rejected rather than silently interpreted.

The serializer/importer imposes an 8,000,000-character document limit. The browser file picker rejects files larger than 32,000,000 bytes before reading. A file may therefore be below the picker limit but still exceed the document-format limit.

### 20.4 Replacement safeguards

Opening a valid file while the current document has work prompts before replacement. Starting a new document also asks for confirmation when work would be discarded. Save a separate copy first if the current document is needed. A failed open leaves the current document in place and reports the reason.

### 20.5 Interoperability

`.studycas` is a Study CAS format, not a TI `.tns` document. No TI file import/export compatibility is claimed. The format is local and contains no required account, cloud synchronization, or server-calculated results.

---

# Part V — Files, engineering, and reference

## 21. Limits, numerical behaviour, and errors

### 21.1 Input and engine budgets

Important current bounds include:

| Resource | Limit or behaviour |
| --- | --- |
| Calculator entry | 2,048 characters and 1,024 parser tokens |
| Evaluator visits | 512 operation steps per calculation |
| Browser calculation time | 3 seconds before cancellation |
| Exact integer numerator/denominator | Up to 300 decimal digits |
| Exact integer exponent | −256 through 256 |
| Factorial | Integer 0 through 160 |
| General sequence | At most 512 generated values |
| List/matrix evaluator | List construction can be longer than persisted-list import; matrices at most 64×64 and 512 total cells |
| Problem variables | 128 new/evaluated scope entries in the calculation engine |
| Calculator page history | 200 rows |
| Stored result serialization | 32,768 characters per result, nesting depth 120 |
| Graph expressions/sliders | At most 8 of each per Graphs page |
| Spreadsheet | 16 columns, 256 rows, 2,048 characters per cell/formula |
| Data histogram | 1–40 equal-width bins |
| Python source | 16,000 characters and 400 lines |

Limits can differ between an evaluation path and document import validation. For example, an engine can temporarily construct a long list from a long expression, while the document validator limits a stored list value to 512 items. An entry can also be rejected by the UI's 2,048-character limit before reaching lower-level parser limits.

### 21.2 Exact and approximate numbers

Exact values are rational integers/fractions. Approximate values are finite binary64 numbers. This is not arbitrary-precision decimal arithmetic. Approximate equality and comparisons use floating-point values. A displayed decimal is rounded according to settings; it is not a certificate of exactness.

Auto mode generally preserves exactness for integer arithmetic and rational fractions but treats decimal literals as approximate. Exact mode rationalizes decimal text. Approximate mode converts numeric results to finite binary64 values. Use `approx(...)` or the approximate key when you need to explicitly request a numerical result.

### 21.3 Domain errors and undefined values

Common errors include:

- division by zero;
- zero to the zero power;
- non-finite approximate results;
- logarithm of a nonpositive real;
- even root of a negative number outside rectangular complex mode;
- inverse circular arguments outside the real domain;
- invalid factorial, distribution, matrix, or solver arguments;
- unsupported command or wrong argument count;
- incomplete template fields;
- timeouts and operation-limit failures.

Some expressions produce the special `undef` value, especially conditional expressions with a false condition or indeterminate infinity arithmetic. Undefined is distinct from an ordinary zero and may be filtered in spreadsheet/data workflows.

### 21.4 Numerical searches

Numerical root, extrema, derivative, integration, distribution, graph, and statistics algorithms are bounded. Their guarantees are local to the implemented method:

- `nSolve` samples a finite set of points and refines candidate roots; a root can be missed.
- Numerical systems use a bounded damped Newton-like method from supplied guesses.
- Numerical extrema inspect a finite window and sampled candidates; a global optimum is not proven.
- Graph analysis starts from bounded function evaluation and may fail near discontinuities.
- Numerical integrals have quadrature-depth and work limits.
- Tail probabilities use finite floating-point values and may underflow.

When a result matters, change bounds or guesses, compare with a symbolic/algebraic method, and independently verify by substitution or another method.

### 21.5 Known quirks and non-features

The following are specifically known and should not be hidden:

- `sqrt(18)` and `sqrt(8)` are not necessarily simplified to a factored radical.
- `sin(30)` remains symbolic in radian mode and is `1/2` in degree mode.
- `polyRoots(x^3-1,x)` returns the real root `{1}`; `cPolyRoots` includes the complex pair.
- `fMax(x^2,x)` without a bounded interval may return `false`.
- `integral(x^-2,x)` displays `-x^(-1)` rather than a single reciprocal fraction.
- `solve(sin(x)^2=1/4,x)` returns four half-turn families instead of collapsing them to one period, so the solution set is complete but longer than the reference form.
- `angle(1+i)` returns `(1/4)*pi`; exact angles are recognized only on the axes and 45° diagonals, while other exact inputs return an approximation.
- `dim([1,2;3,4])` returns `{2,2}`.
- General list indexing, parser-recognized units, unit-conversion operators, and display-base conversion are not reliable implemented operations. The 64-bit `0b` and `0h` integer literals evaluate and retain their written base.
- Complex setting `polar` does not provide all complex arithmetic; `sqrt(-4)` requires the rectangular complex path.
- Program control constructs recognized by the parser are not Calculator execution features.
- Nested absolute values such as `abs(abs(x))` are not resolved. Absolute inequalities whose other side contains the variable are not resolved, and equations with more than one independent absolute term can still use the numerical fallback.
- The `rad` and `grad` unit suffixes are rejected. Use the angle setting or plain radians; prime notation such as `f'(x)` is rejected in favour of `d(f(x),x)`.

The exact output spelling of these examples is an implementation observation, not a claim that the same result formatting matches another calculator.

## 22. Accessibility, offline use, and security

### 22.1 Keyboard and accessible controls

The keypad controls are real interactive controls with accessible labels and keyboard focus. The native text input remains the source of truth for Calculator editing; rendered math is a visual aid. Menus, dialogs, graph controls, spreadsheet fields, data selectors, and Python editor/shell use browser-accessible elements and status output.

The interface includes visible focus and selected states, accessible names for many controls, keyboard navigation, and ARIA state on selected elements. Full assistive-technology equivalence, comprehensive screen-reader review, and conformance certification have not been completed. Some spatial editor behaviors and dense graph interactions remain more efficient with a pointer.

### 22.2 Local and offline behaviour

The browser app is a static local application. Its service worker caches the app shell and source modules so that an already loaded/installed copy can be used offline. The first visit requires the site to be reachable for download. The optional macOS wrapper bundles local modules and uses WebKit/JavaScriptCore. Calculations occur locally in a browser worker or native JavaScriptCore context; document opening and saving are local file operations.

No mandatory login, subscription, telemetry, account, or remote calculation is required. Offline behavior depends on browser service-worker support and a successful initial cache. A static development server is required to load ES modules; opening `index.html` directly as a `file:` URL is not the supported source workflow.

### 22.3 Evaluation safety

Calculator input is parsed into a typed AST and dispatched through explicit handlers. It is not passed to JavaScript `eval`. The Python page uses its own parser and bounded interpreter rather than executing user code as JavaScript. Browser calculations run in a worker and are terminated on timeout; stale response IDs are discarded. The optional native wrapper uses a separate calculation queue.

The app has finite input, time, operation, result-size, and nesting limits. These are engineering safeguards, not a formal security certification. Do not open untrusted files in an older or modified build without reviewing its importer and runtime.

### 22.4 Licensing and third-party references

The repository declares original source code under Apache License 2.0. External manuals and screenshots in the research area remain third-party references and are not project assets licensed for redistribution. Consult `LICENSE`, `references/README.md`, and the project's legal review before redistributing external material or publishing a design that may create trademark or trade-dress concerns.

## 23. Architecture and source map

### 23.1 Application layers

The app separates user-interface state, document data, mathematical parsing/evaluation, and application-specific workspaces:

1. `index.html` defines the page shell and accessible controls.
2. `workbench.css` controls layout and original visual presentation.
3. `src/ui/app.mjs` connects actions, menus, dialogs, keyboard/keypad input, worker requests, and file operations.
4. `src/core/session.mjs` provides the state reducer for active document, problem, page, history, entry, and scratchpad.
5. `src/core/worker.mjs` receives calculation requests and returns results.
6. `src/core/parser.mjs` tokenizes and parses Calculator syntax.
7. `src/core/engine.mjs` applies explicit command dispatch and shared evaluation semantics.
8. Specialized modules implement algebra, calculus, collections, distributions, numerical methods, graphs, spreadsheet/data, and Python.
9. `src/core/documents.mjs` validates and serializes the versioned document.

### 23.2 Mathematical modules

| Module | Responsibility |
| --- | --- |
| `numbers.mjs` | Exact rational construction, approximate values, integer utilities, factorization. |
| `values.mjs` | Typed values, arithmetic combination, formatting, symbolic operations, complex helpers. |
| `parser.mjs` | Calculator tokenizer, precedence parser, statements, template-compatible syntax. |
| `engine.mjs` | Evaluation, command registry, variable writes, solver/calculus dispatch. |
| `polynomial.mjs` | Polynomial/rational polynomial analysis, roots, inequalities, coefficients and factorization. |
| `integer-polynomial.mjs` | Integer polynomial operations and real-root isolation primitives. |
| `complex-polynomial.mjs` | Approximate complex polynomial roots. |
| `elementary-solver.mjs` | Selected elementary equation inversion. |
| `linear-system.mjs` | Exact rational linear systems. |
| `numerical-solver.mjs`, `numerical-system.mjs` | Bounded single-equation and nonlinear-system solvers. |
| `calculus.mjs` | Differentiation, selected antiderivatives, limits, quadrature, extrema, sequences. |
| `collections.mjs` | Lists, matrices, vector operations, transformations, and descriptive statistics. |
| `distributions.mjs` | Normal/binomial distributions, inverse functions, and random samples. |

### 23.3 Workspace modules

| Module | Responsibility |
| --- | --- |
| `menus.mjs` | Menu tree definitions and routes. |
| `controls.mjs` | Physical-style keypad structure and semantic actions. |
| `editor.mjs`, `templates.mjs`, `math-display.mjs` | Calculator spelling, insertion, template navigation, and mathematical rendering. |
| `graph.mjs`, `graph-workspace.mjs` | Graph functions, sampling, measurements, analysis, plotting interaction. |
| `data.mjs`, `data-workspace.mjs` | Spreadsheet evaluation, Data & Statistics data model, chart and page controls. |
| `sheet-stats.mjs` | Spreadsheet descriptive summaries and regression result fields. |
| `python.mjs`, `python-workspace.mjs` | Bounded Python compiler/interpreter and page UI. |
| `documents.mjs` | File schema validation, initial settings, encode/decode. |
| `session.mjs` | Application session reducer and document/page operations. |

### 23.4 Browser and native execution

In the browser, the Calculator request is sent to a module worker. The main interface remains responsive and can terminate the worker on timeout. In the optional native macOS wrapper, AppKit supplies the window and file panels, WebKit renders the shared interface, and JavaScriptCore evaluates calculations in a background queue. Both routes use the project's JavaScript engine code; there is no server calculation service.

## 24. Testing and verification

### 24.1 Automated tests

Run the test suite from the repository root:

```sh
npm test
```

The Node test files cover Calculator syntax and arithmetic, collections, Methods workflows, solver behavior, graph/data models, Python, offline assets, and session/document persistence. Test names and fixtures are the most precise index of the tested behavior.

Other project checks include:

```sh
npm run audit
npm run build
```

The audit validates ledger records and compares command inventory items. It is not an exhaustive certification. The build generates `dist/`; do not treat generated output as source documentation.

An optional browser smoke test is available when its browser automation dependency is installed:

```sh
node scripts/browser-smoke.mjs
```

It exercises selected browser workflows, not every menu, command, device size, or assistive-technology path.

### 24.2 Mathematical verification examples

Examples used in tests and direct probes include:

```text
1/3+1/6                         → 1/2
solve(x^2-5x+6=0,x)             → x=2 or x=3
d(x^3,x)                        → 3*x^2
integral(x^2,x,0,2)             → 8/3
normCdf(0,1)                    → 0.341344746069 (approximately)
det([1,2;3,4])                  → -2
rref([1,2;3,4])                 → [1,0;0,1]
```

Each example should be understood within the feature's documented scope. An ordinary algebra test does not verify all domains, formatting, modes, edge cases, workflows, or comparison behavior.

### 24.3 Reference comparison evidence

`docs/evidence/verification.md` records the installed comparison that was performed, including the observed TI-Nspire CX CAS Student Software version, macOS version, and the inspected workflows. Screenshots and retained evidence are under `docs/evidence/`. The evidence is partial: the calculator menu/system dialog and selected graph prompts were inspected, but the entire target build has not been compared.

The baseline documentation versions in project instructions are not proof of the installed software version. The project requires separate records of device/build, OS, locale, DPI, settings, view, dimensions, and actions for visual/key-sequence captures. See `references/capture-checklist.md`.

### 24.4 Coverage is not completeness

The compatibility files are useful inventories, not declarations of full parity. `compatibility/source-coverage.json` explicitly reports that full PDF/eGuide leaf census remains outstanding and that sources are not exhaustive. `compatibility/features.jsonl` contains tested/mapped slices and blocked or discovered topics. The audit's command heading count is not the count of fully implemented commands or verified overloads.

## 25. Compatibility status and known differences

### 25.1 Active release scope

The active scope is VCE Mathematical Methods Units 1–4. The product offers a local Calculator, Graphs, Lists & Spreadsheet, Data & Statistics, and bounded Python workflow. It does not claim a complete TI-Nspire CAS operating-system or application replacement.

### 25.2 Areas with implemented workflows

Implemented and tested areas include:

- core exact/approximate arithmetic and common real functions;
- selected polynomial and rational algebra;
- real and selected complex polynomial solving;
- selected elementary equation isolation, numerical solving, and exact linear systems;
- common symbolic derivatives, selected antiderivatives, bounded numerical integration, limits, tangents, normals, extrema, and finite sequences;
- normal and binomial distributions, random sampling, descriptive list statistics, and a one-proportion interval;
- a Graphs page with function sampling, sliders, trace, table, bounded analysis, and scatter overlays;
- spreadsheet entry, named lists, formula columns, paste, selected statistics/regression summaries, sort/fill, and quick plots;
- one Data & Statistics plot configuration with the listed plot types and selected overlays;
- a bounded Python editor and shell;
- validated `.studycas` save/open and offline-capable local execution.

“Implemented” is not synonymous with complete equivalence to the reference calculator. Consult the tests and known-differences list for each workflow.

### 25.3 Known unavailable or incomplete areas

The following are absent or substantially incomplete:

- Finance, general units/conversions, geometry, 3D graphing, Notes, TI-Basic, Lua, DataQuest, handheld connectivity, and TI `.tns` interoperability;
- complete TI application menus, palettes, key mappings, menu accelerators, editor selection model, wizard details, and visual states;
- broad statistics tests, confidence intervals, regressions, and result variables;
- general symbolic integration, arbitrary parameter assumptions, arbitrary symbolic systems, general nonlinear inequalities, and all-root guarantees for numerical solving;
- generalized Graphs modes such as relations, parametric/polar graphs, 3D, complete table controls, and full graph style/label tooling;
- spreadsheet parity for all cell-reference forms, absolute references, formula operations, data acquisition, and TI-specific statistics;
- complete Data & Statistics controls, multi-plot workflows, and all reference analysis objects;
- Python standard-library and CPython compatibility.

Menu entries marked unavailable should not be used as evidence of functionality. Reference-style menu labels may be present to make the implemented subset navigable or recognizable.

### 25.4 Fidelity and legal boundaries

Study CAS is independently implemented and uses original artwork. It is unaffiliated with TI and makes no exam approval or official compatibility claim. Documentation, interface similarity, and mathematical test results are separate dimensions of coverage.

The documented target is based on public reference material and a partial installed-software inspection. No firmware, activation bypass, copied executable, or private source is used. Before publication, review the independent branding, visual design, license notices, and use of external reference materials.

## 26. Troubleshooting

### The expression remains symbolic

Check calculation mode, angle mode, and the mathematical domain. Auto mode preserves exact and symbolic forms where possible. For a numerical result, use `approx(...)` or the approximate shortcut. In radian mode, `sin(30)` is not the special 30-degree value; change to degree mode or use `sin(pi/6)`.

### “Unknown command”

Check spelling and whether the name is actually registered. User-defined functions must be defined successfully before use. A variable immediately followed by parentheses is parsed as a function call: write `x*(x+1)` rather than `x(x+1)`.

### “Complete the template”

Move through each `□` field and enter a value. Templates can insert required placeholders for integral bounds, derivative order, limit point, or function variable. A definite integral needs both bounds; leave both blank for an indefinite integral.

### A solver returns the original equation or one root only

General symbolic solving is limited. Use a polynomial method where applicable; `cSolve`/`cZeros` for complex roots; or provide `nSolve` with a meaningful initial guess or interval. Numerical searches can find one branch and may miss others. Verify candidates by substitution.

### A graph or analysis feature is missing

Confirm that the expression is a single supported real function and that it has finite values in the current window. Use **Zoom Fit** or widen/narrow the x-window. Check the graph status for compile errors or a curve outside the y-range. Sampling may miss narrow features; use a smaller interval and compare with Calculator calculations.

### A list, matrix, or spreadsheet result fails

Check dimensions, one-based matrix indices, list lengths, and whether formulas reference their own column. Formula/statistics cells are read-only. Named lists must be unique. Matrix dimensions are capped; spreadsheet rows stop at 256.

### A distribution command errors

Check argument order carefully. `normCdf` starts with lower and upper bounds; `invNorm` starts with left area. Binomial probability requires `0≤p≤1` and integer trial/success bounds. Full binomial lists are disallowed at 512 trials and above; request a specific bound.

### A file does not open

Ensure it is a version-1 Study CAS `.studycas` JSON document. The browser rejects files over 32 MB; the document format itself has an 8-million-character limit. Malformed or unsupported schemas are rejected. The app does not open `.tns` files.

### The app is offline but will not start

The service worker can cache the app after a successful first visit. Verify that the app was loaded from an HTTP(S) origin and that service-worker support is enabled. A local source checkout needs a development server; direct `file:` loading is not supported.

### Calculation times out

The browser terminates a calculation after three seconds. Simplify the expression, reduce matrix/list sizes, provide a narrower numerical interval, or use a simpler method. The timeout is intentional to preserve interface responsiveness.

## 27. Glossary

| Term | Meaning in this manual |
| --- | --- |
| **AST** | Abstract syntax tree: structured representation of parsed input. |
| **Auto mode** | Calculation mode that preserves exact arithmetic where supported and uses approximations for decimal inputs or numerical procedures. |
| **Binary64** | Finite IEEE-754 floating-point number format used for approximations. |
| **Bounded search** | A numerical method restricted to a finite interval, work budget, or iteration count. |
| **CAS** | Computer algebra system: software that manipulates mathematical expressions symbolically as well as numerically. |
| **Document** | The saved Study CAS container of settings, problems, and pages. |
| **Exact value** | An integer or rational result represented exactly, subject to size bounds. |
| **History row** | A saved Calculator input/result pair on one page. |
| **Linked list** | A named spreadsheet column exposed in the problem's variable scope. |
| **Problem** | A variable-scope boundary containing pages and associated calculations. |
| **Scratchpad** | A temporary, separate Calculator context that is not the current document problem. |
| **Symbolic value** | An unevaluated expression or function node preserved by the engine. |
| **Template field** | A placeholder slot, shown as `□`, to be filled in an expression template. |
| **Typed value** | A structured result such as exact, approximate, matrix, list, Boolean, string, or symbolic expression. |
| **Worker** | A separate browser execution context used to keep Calculator evaluation off the main UI thread. |

## 28. Appendices

### Appendix A. Frequently used entry patterns

```text
Exact fraction:            1/3+1/6
Approximate value:         approx(sqrt(2))
Define a function:         Define f(x)=x^2-5x+6
Solve a polynomial:        solve(f(x)=0,x)
Solve a system:            linSolve(2x+y=5 and x-y=1,{x,y})
Differentiate:             d(x^3,x)
Evaluate a derivative:     d(x^3,x)|x=2
Find a definite integral:  integral(x^2,x,0,2)
Find a binomial mass:      binomPdf(10,0.5,3)
Find a normal area:        normCdf(0,1)
Generate a sequence:       seq(k^2,k,1,5)
Plot a function:           enter x^2 in a Graphs expression row
Store a value:             3→a
```

### Appendix B. Useful file and project references

- `README.md` — short project overview and launch links.
- `STATUS.md` — current implementation summary.
- `plan.md` — project contract, release scope, and broader deferred roadmap.
- `docs/architecture.md` — architecture decisions.
- `docs/evidence/verification.md` — recorded reference inspection and evidence.
- `compatibility/methods.md` — Methods workflows, menu paths, tests, and gaps.
- `compatibility/known-differences.md` — known compatibility differences.
- `compatibility/features.jsonl` — feature records and mapped evidence.
- `compatibility/source-coverage.json` — generated coverage summary, explicitly non-exhaustive.
- `compatibility/cas-command-inventory.md` and related JSONL files — discovered command inventory.
- `references/README.md` — reference-source handling and project research notes.
- `references/capture-checklist.md` — evidence-capture metadata checklist.
- `tests/` — automated tests.

### Appendix C. Commands for contributors

```sh
npm test
npm run audit
npm run build
```

The exact available scripts are listed in `package.json`. The app can be served from source using the repository's start script. A production build writes to `dist/`; the source tree remains authoritative. Changes to app behavior should update tests, the relevant compatibility ledger, `STATUS.md`, known differences, and architecture notes in accordance with the repository instructions.

### Appendix D. Reading examples responsibly

The examples in this guide are original and chosen to describe current behavior. They are not all reference-device transcripts. Formatting can vary with settings, version, or the representation chosen by the engine. Approximate values may differ in their final displayed digits. Symbolic simplification can change without changing mathematical equivalence, and mathematical equivalence alone does not establish compatibility.

Before using a command in assessed work, confirm:

1. the command is listed as available in this manual;
2. the current mode and angle setting are correct;
3. the result is in the expected domain and units;
4. a numerical answer has an independent reasonableness check;
5. any feature unavailable in Study CAS is completed with the student's approved calculator or another permitted tool.

### Appendix E. Scope statement

This manual aims to document the current Study CAS implementation, not to reproduce a proprietary calculator manual. It is intentionally explicit about limitations. Feature presence, mathematical correctness, workflow coverage, documentation coverage, and visual fidelity are distinct questions. The repository's own release gates require exhaustive source-topic accounting, evidence for required features, authentic comparisons, passing tests, and honest reporting of blockers before a full-parity claim could be considered. This project has not met that threshold.

