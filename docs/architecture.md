# Architecture decisions

## Dependency-free browser slice

The standalone macOS target uses AppKit for the window and file panels, an offline WebKit view for the shared interface, and a separate JavaScriptCore context on a calculation queue. Python packages the local modules and Swift compiles the executable. The browser target uses static JavaScript modules and a dedicated module Worker for Calculator requests. The existing macOS wrapper remains an optional local build.

## Typed calculation boundary

The lexer and Pratt parser create a bounded AST. The evaluator resolves only explicitly registered commands. Exact rationals are normalized pairs of decimal-encoded integers. Approximate results use finite binary64 numbers. Symbolic operation trees and lists pass through the same protocol. Requests carry monotonically increasing IDs. Context switches and timeouts terminate the worker, and the session rejects stale responses. Variable writes are committed only on successful completion of the entry.

The solver retains divisors' zero sets while building rational equations. It uses exact rational deflation, Sturm isolation for real polynomial roots, and bounded residual-checked iterations for non-rational complex roots and numerical equations. Systems use rational elimination or a bounded numerical solve with guesses. Numeric fallback for a general real equation reports a single candidate with a status message. Small result trees render in native MathML from typed data. The history recall representation remains parseable calculator syntax.

## Shared state and document format

A reducer owns one document, the active problem and page, scratch state, input selection, and history selection. The keypad and computer keyboard drive the active Calculator or Graphs page. Problem variables, per-page history and answer, and optional graph definitions and windows are persisted in versioned JSON. Imports validate the supported schema, reparse source for the stored AST, and replace the current document after a user choice when there is existing work. The active document lives in memory and opens blank. Explicit exports use the existing validated file format.

## Original presentation

The handheld shell, key surface, desktop controls and typography are original. The desktop arrangement takes its structure from the student keypad view and its physical groupings from the CAS key map. Target-build accelerator and geometry verification requires separate evidence.

Graphs parse each expression once per render and evaluate real functions through the same evaluator. Scope includes problem variables and the page’s numbered graph functions. A bounded, read-only plotting command set keeps graph evaluation focused on functions of one real variable. Plot samples, trace markers, and analysis measurements are ephemeral.

The calculator retains a native text input as the keyboard and selection model. A single active line renders recognized structures in MathML. Editable fields resolve to source ranges, and arrow navigation uses their screen geometry where it crosses rows. A small parser adapter translates slot-first notation such as `root[3](27)` to the same command AST as `root(27,3)`.

The Graphs page keeps the plot viewport and optional parameter sliders in the document state. Curves are compiled once per expression or setting change and resampled on viewport changes. Completed measurements and object selection belong to the active editing session.

The Graphs SVG uses its rendered viewport dimensions as its coordinate system. Resizing redraws the projection, so glyphs, hit areas, and label drag offsets stay in CSS pixels. Bounds remain in graph coordinates. The view model selects the only available pair for two-function analysis and keeps curve selection available when more than two functions are plotted.

Graph display rounding sits after numerical evaluation. Plot labels, measurement summaries and tables use a document-level decimal setting. Bound controls use round-trip decimal strings, and changing the display precision keeps existing measurements.
