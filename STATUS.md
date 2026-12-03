# Implementation status

Study CAS is an experimental Calculator slice. M0 and M1 both have outstanding acceptance requirements. The current Calculator adds higher-degree real and complex roots, exact rational equations and inequalities, numerical solving, selected elementary equation forms, simultaneous systems, matrices, and descriptive statistics.

| Coverage | Evidence |
| --- | --- |
| Documentation | CAS 6.4 chapter inventory, 421 observed headings, and 100 scoped solver and collection overload records. The complete overload census, topic-level eGuide audit, and desktop and handheld inventories remain open. |
| Implementation | Standalone macOS app with AppKit, system WebKit and a background JavaScriptCore engine. The browser build uses a local worker. Both expose shared input, dual viewports, Calculator pages, Scratchpad Calculate, scope isolation, versioned files, and autosave. |
| Mathematics | Automated tests check higher-degree real and complex roots, denominator exclusions, numerical convergence, simultaneous systems, rational matrices, weighted statistics, and the original arithmetic and calculus coverage. Full domain, formatting, and target-build comparisons remain open. |
| Workflows | Automated session and browser checks cover mixed input, approximation, history recall and cleanup, template slots, variable scope, file round trips, and view modes. Native MathML renders powers, fractions, solutions, and small matrices. |
| Visual | [Original app screenshot](docs/evidence/workbench.png) and [Chromium workflow report](docs/evidence/verification.md). Target-build geometry, key traces, and differential visual checks remain blocked. |

See the [feature records](compatibility/features.jsonl), [generated coverage](compatibility/source-coverage.json), [CAS command inventory](compatibility/cas-command-inventory.md), and [known differences](compatibility/known-differences.md). Implemented means the scoped behavior exists. No feature has a completed TI differential verification record.

The supplied local CAS photograph and PDF were inspected. A licensed target-build comparison remains pending. The [local research record](references/local-research.md) documents the photographs, PDF, and menu sources used for this slice.
