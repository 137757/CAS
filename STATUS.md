# Implementation status

Study CAS runs locally with a handheld-style keypad, one document workspace, Calculator, Graphs, Lists & Spreadsheet, Data & Statistics, and Python pages, and a Methods-focused command surface.

| Coverage | Evidence |
| --- | --- |
| Documentation | The [Methods compatibility notes](compatibility/methods.md) map implemented commands to signatures, menu locations, tests, and source references. The full CAS reference, desktop, and handheld census remains open. |
| Editor and menus | Bracket pairing, command and defined symbol styling, editable spatial templates in Calculator and Graphs, held modifier feedback, menu shortcuts, and local distribution dialogs. |
| Mathematics | Exact and approximate arithmetic, real equation and inequality solving including absolute-value equations and constant-bound modulus inequalities, elementary calculus, binomial and normal distributions, list summaries, and a one-proportion interval. Percent, degree and DMS postfixes evaluate mathematically, negative rational powers use real odd roots, and 64-bit binary and hexadecimal literals evaluate through their `0b` and `0h` prefixes. Complex real and imaginary parts, conjugates, arguments and moduli evaluate for supported rectangular values, and `sign`, `iPart`, `fPart`, `int` and `mod` cover the integer helpers. [Methods tests](tests/methods.test.mjs) supplement the existing calculator and solver suites. |
| Graphing and files | Multiple function plots, table, trace, bounded analysis, and versioned local documents. Graph labels use the document's Graph decimal places setting. Tests cover viewport sizing, two- and three-curve intersections, jumps, grazing roots at the origin, extrema next to bounds, and large finite slopes and integrals. |
| Spreadsheet and plots | Named lists, cell and column formulas, tabular paste, Quick Graph, linked Graphs scatter overlays, and numeric and categorical statistical plots. The first data workflow is covered by [data tests](tests/data.test.mjs) and the browser smoke script. |
| Python | Document source editor, syntax check, and shell with a bounded subset of Python and math. [Runtime tests](tests/python.test.mjs) exercise execution and limits. |
| Visual | The shell, keypad and desktop workflow were informed by the reference pack. The installed TI-Nspire CX CAS Student Software 6.3.0 was inspected for the keypad, Calculator menu, system dialog, and graph range prompts. Complete target-build comparison remains open. [Screenshot and verification](docs/evidence/verification.md) |

[Feature ledger](compatibility/features.jsonl) · [Generated coverage](compatibility/source-coverage.json) · [Known differences](compatibility/known-differences.md)
