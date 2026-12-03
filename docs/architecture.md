# Architecture decisions

## Dependency-free browser slice

The standalone macOS target uses AppKit for the window and file panels, an offline WebKit view for the shared interface, and a separate JavaScriptCore context on a calculation queue. Python packages the local modules and Swift compiles the executable. Native document autosave writes atomically. The optional browser target uses static JavaScript modules and a dedicated module Worker.

## Typed calculation boundary

The lexer and Pratt parser create a bounded AST. The evaluator resolves only explicitly registered commands. Exact rationals are normalized pairs of decimal-encoded integers. Approximate results use finite binary64 numbers. Symbolic operation trees and lists pass through the same protocol. Requests carry monotonically increasing IDs. Context switches and timeouts terminate the worker, and the session rejects stale responses. Variable writes are committed only on successful completion of the entry.

The solver retains divisors' zero sets while building rational equations. It uses exact rational deflation, Sturm isolation for real polynomial roots, and bounded residual-checked iterations for non-rational complex roots and numerical equations. Systems use rational elimination or a bounded numerical solve with guesses. Numeric fallback for a general real equation reports a single candidate with a status message. Small result trees render in native MathML from typed data. The history recall representation remains parseable calculator syntax.

## Shared state and document format

A reducer owns one document, the active problem and page, scratch state, input selection, history selection, and view. Two independent DOM viewports render the same result data. Problem variables and per-page history and answer are persisted in versioned JSON. Imports validate the supported schema, reparse source for the stored AST, and replace the current document after a user choice when there is existing work. Local browser storage holds the latest successfully serialized document.

## Original presentation

The handheld shell, key surface, desktop controls and typography are original. The desktop arrangement and preview behaviors follow the documented separation between the teacher handheld view and student keypad view. Target reproduction, exact menu paths and physical key geometry require separate evidence.
