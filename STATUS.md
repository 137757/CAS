# Implementation status

Study CAS runs locally with a handheld-style keypad, one document workspace, Calculator and Graphs pages, and a Methods-focused command surface.

| Coverage | Evidence |
| --- | --- |
| Documentation | The [Methods compatibility notes](compatibility/methods.md) map implemented commands to signatures, menu locations, tests, and source references. The full CAS reference, desktop, and handheld census remains open. |
| Editor and menus | Bracket pairing, command and defined symbol styling, editable spatial templates in Calculator and Graphs, held modifier feedback, menu shortcuts, and local distribution dialogs. |
| Mathematics | Exact and approximate arithmetic, real equation and inequality solving, elementary calculus, binomial and normal distributions, list summaries, and a one-proportion interval. [Methods tests](tests/methods.test.mjs) supplement the existing calculator and solver suites. |
| Graphing and files | Multiple function plots, table, trace, bounded analysis, and versioned local documents. Plots use viewport-sized coordinates to keep labels proportional. Intersection and Bounded Area go straight to selecting bounds when exactly two functions are plotted. Browser tests cover resized plots, two- and three-curve intersection flows, draggable and deletable measurement labels, pan and zoom, export/import, blank reload, and offline calculation. |
| Visual | The shell, keypad and desktop workflow were informed by the reference pack. The installed TI-Nspire CX CAS Student Software 6.3.0 was inspected for the keypad, Calculator menu, system dialog, and graph range prompts. Complete target-build comparison remains open. [Screenshot and verification](docs/evidence/verification.md) |

[Feature ledger](compatibility/features.jsonl) · [Generated coverage](compatibility/source-coverage.json) · [Known differences](compatibility/known-differences.md)
