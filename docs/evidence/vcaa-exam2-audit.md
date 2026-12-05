# VCAA Mathematical Methods Exam 2 audit, 2016–2025

Reviewed the ten standard November papers and their examiner reports. The inventory records the official download URLs, SHA-256 hashes, and question and subpart identifiers. The 2016–2022 papers cover the previous study design. The 2022 paper and report redact Section B Question 4(e)(ii). [VCAA archive](https://www.vcaa.vic.edu.au/assessment/vce/examination-specifications-past-examinations-and-examination-reports/mathematical-methods) · [Source inventory](../../tests/fixtures/exam2-inventory.json)

| Year | Question and subpart identifiers | Identifiers exercised in the calculator | Calculator assertions | Notes only |
| --- | ---: | ---: | ---: | ---: |
| 2016 | 53 | 48 | 59 | 5 |
| 2017 | 55 | 49 | 56 | 6 |
| 2018 | 59 | 58 | 72 | 1 |
| 2019 | 57 | 53 | 62 | 4 |
| 2020 | 59 | 56 | 68 | 3 |
| 2021 | 57 | 56 | 67 | 1 |
| 2022 | 58 | 54 | 56 | 4 |
| 2023 | 58 | 53 | 53 | 5 |
| 2024 | 63 | 60 | 73 | 3 |
| 2025 | 55 | 51 | 67 | 4 |
| **Total** | **574** | **538** | **633** | **36** |

An identifier counts as exercised when at least one expression derived from that part runs through the same calculator engine as the workbench. Some entries check a supporting calculation, verify a numeric specialization of a symbolic result, or use a documented hand transformation. Notes also account for interpreting diagrams, explaining a result, setting up a model, and the redacted part. The fixture labels identify those cases. The full suite also exercises graph analysis, editor, and calculator commands independently of the exam fixtures. [Exam fixtures](../../tests/fixtures) · [Test runner](../../tests/vcaa-exam2.test.mjs)

Run the exam checks locally with Node.js 22 or later.

```sh
node --test tests/vcaa-exam2.test.mjs
```

## Fixed workflows

| Exam part | Workflow |
| --- | --- |
| 2016 B1(f), 2022 B5(e), 2025 A2 | Find all branches of bounded trig equations, including a same-phase sine/cosine sum and standard radical arguments. Preserve exact multiples of π. |
| 2018 B1(g), 2024 B1(a) | Factor a parameterized derivative and solve its factored equation. Also solve products of symbolic linear factors and retain the real-root condition for supported symbolic quadratics. |
| 2018 B3(e), 2019 B1 | Solve inside nested derivative expressions and recover stationary points when a common exponential factor is strictly positive. |
| 2020 B3(c), B4(e)(iii) | Numerically solve a distribution equation for an unknown parameter and an equation containing integrals with moving bounds. |
| 2020 B5(d)(ii) | Resolve a chained rational inequality with three irrational cubic endpoints in automatic mode. Keep the pole exclusions and endpoint inclusivity. |
| 2022 B4(a), 2024 A1 | Evaluate one-sided limits at real logarithmic domain boundaries, including positive and negative infinity. |
| 2023 B5(c), 2024 A5 | Find both bounded roots of an exponential curve against a line and recover an extremum near the finite edge of an unbounded search. |
| 2025 B4(g)(ii) | Integrate the absolute gap between cubic and trigonometric curves. Validate endpoint smoothing separately from the ordinary quadrature. |

## Remaining calculator gaps

| Exam part | Current route |
| --- | --- |
| 2016 B4(e)(i) | Solve parameter-dependent rational intersections by rearranging and selecting branches with the domain conditions. The regression checks a numeric specialization. |
| 2023 B4(i) | The original integral evaluates numerically. To get the requested exact form, substitute for the square-root argument and integrate by parts. |
| 2024 B2(a) | Differentiate the piecewise branches individually and check the junction. The direct symbolic derivative of the entire rule is unresolved. |
| 2025 B2(f)(ii) | Substitute a product variable, solve the resulting linear equations, and divide to recover the original parameter. General nonlinear systems can still require a substitution or initial guesses. |

Numerical searches use finite work limits and bounded sampling. The fixtures check the supplied exam regions and assumptions. The engine can still require separate intervals, an explicit domain, or a change of variables for other problems.
