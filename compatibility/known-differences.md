# Known differences

[Methods compatibility](methods.md) documents the current commands, menu routes, evidence, and remaining course-specific gaps.

| Area | Difference |
| --- | --- |
| Interface | Original artwork follows the keypad groupings and desktop document structure. The left keypad has no small display. The touchpad uses buttons. Measured physical geometry and full target-build keyboard and menu comparisons remain open. |
| Editor and history | The editor highlights native text and renders a graphical palette and active template with selectable fields. MathML renders compact mathematical results. Full spatial editing, subexpression selection, and TI's history and undo model remain open. |
| Algebra | Rational equation and inequality solving tracks denominator exclusions. Exact symbolic systems cover rational linear equations. Auto mode can return approximate roots, and an unbounded numerical search can miss branches. General symbolic elimination and arbitrary parameter assumptions remain open. |
| Calculus | The supported symbolic rules cover common Methods expressions. Numerical definite integration and graph measurements have bounded precision and may reject difficult or singular intervals. |
| Distributions and statistics | Distributions use finite binary64 arithmetic. Results may differ at the last displayed digits. Inverse Binomial N searches up to 10,000 trials. The t, chi-square, F, geometric, and Poisson entries retain their menu positions and are unavailable. One-proportion intervals expose a subset of TI's statistics output formatting. |
| Graphs | Graphs plots real-valued functions and uses finite bounds for analysis. Graph decimals are a separate setting with a range of 0–15 places and a default of 3. Searches sample in binary64 and can miss features closer than the sample spacing or numerical precision. Turning-point tools look for two-sided extrema. With exactly two curves, Intersection and Bounded Area select the pair automatically. Measurements can be selected or deleted and their labels can be moved during the session. Graph windows, levels of zoom, trace controls, and table formatting differ from the target build. |
| Files | The app opens blank. Explicit `.studycas` exports support multiple problems and pages. TI `.tns` interoperability and simultaneous document windows remain open. |
| Deferred applications | Geometry, 3D, Lists & Spreadsheet, Data & Statistics, Notes, Finance, TI-Basic, Python, Lua, DataQuest, classroom features, and connected handheld workflows. |

## Spreadsheet and statistical plots

- The spreadsheet supports 16 columns and 256 rows. Formulas can read cell addresses, named lists and problem variables. Calculated columns are read-only. Reference range syntax, relative and absolute fill, sorting, cell formatting, import/export and data capture remain open. Enter text with spaces in quotation marks.
- Data & Statistics supports one saved plot per page, numeric and categorical plot types, equal-width histogram bins, optional frequency lists and linear fits. Additional regressions, inferential wizards, arbitrary overlays, custom bin boundaries, multi-variable displays and linked point dragging remain open.
- Graphs can overlay paired lists. Scatter points do not participate in function analysis. Other Graphs types such as parametric, polar, sequence, relations, slope fields and 3D remain open.
- The new controls and chart geometry are independent implementations. Exact menu positions, plot conventions and visual parity require comparison with the target TI build. The normal probability plot uses Blom plotting positions.
