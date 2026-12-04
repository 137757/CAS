# Known differences

[Methods compatibility](methods.md) documents the current commands, menu routes, evidence, and remaining course-specific gaps.

| Area | Difference |
| --- | --- |
| Interface | Original artwork follows the keypad groupings and desktop document structure. The left keypad has no small display. The touchpad uses buttons. Measured physical geometry and full target-build keyboard and menu comparisons remain open. |
| Editor and history | The editor highlights native text and renders a graphical palette and active template with selectable fields. Percent, degree and DMS postfixes evaluate without being confused with factorial. MathML renders compact mathematical results. Calculator and Graphs offer an app-specific spelling review with Undo for unambiguous one-edit command typos. Full spatial editing, subexpression selection, and TI's history and undo model remain open. |
| Algebra | Rational equation and inequality solving tracks denominator exclusions. A single absolute term is squared and filtered for a complete solution set, linear isolation handles nested absolute terms, absolute powers are transformed, and constant-bound absolute inequalities are split into intervals. Exact symbolic systems cover rational linear equations. Integer powers of one term are isolated with both signs, and squared circular terms return the complete set as separate half-turn families rather than one period. Auto mode can return approximate roots, and an unbounded numerical search can miss branches. Nested absolute values, variable-bound absolute inequalities, equations with more than one independent absolute term, general symbolic elimination and arbitrary parameter assumptions remain open. |
| Number and complex | `sign`, `iPart`, `fPart`, `int`, `mod`, `real`, `imag`, `conj` and `angle` evaluate for supported numeric and rectangular complex values, and `abs` returns a complex modulus. Exact `angle` recognition covers the axes and 45° diagonals only; other exact arguments give an approximation. Rectangular and polar conversions support numeric complex inputs. Menu layout and symbolic complex simplification still require target-build comparison. |
| Calculus | The supported symbolic rules cover common Methods expressions, antiderivative coefficients stay exact, and like terms are collected. Numerical definite integration and graph measurements have bounded precision and may reject difficult or singular intervals. Symbolic series and differential equations cover restricted forms. Unsupported ODE forcing reports an error. |
| Distributions and statistics | Distributions use finite binary64 arithmetic. Results may differ at the last displayed digits. Inverse Binomial N searches up to 10,000 trials. Continuous and discrete probability tools are enabled in the distribution menus. Calculator and Spreadsheet support common z, t, chi-square, F and regression inference. Two-way ANOVA requires a balanced design. One-way ANOVA summary mode and exact TI result formatting remain open. |
| Graphs | Graphs plots real-valued functions, paired lists and shaded explicit y inequalities. Analysis of functions uses finite bounds. Graph decimals are a separate setting with a range of 0–15 places and a default of 3. Searches sample in binary64 and can miss features closer than the sample spacing or numerical precision. Turning-point tools look for two-sided extrema. With exactly two curves, Intersection and Bounded Area select the pair automatically. Measurements can be selected or deleted and their labels can be moved during the session. Graph windows, levels of zoom, trace controls, and table formatting differ from the target build. |
| Files | The app opens blank. Explicit `.studycas` exports support multiple problems and pages. TI `.tns` interoperability and simultaneous document windows remain open. |
| Deferred applications | Geometry, 3D, Notes, Finance, TI-Basic, Lua, DataQuest, classroom features, and connected handheld workflows. |

## Spreadsheet and statistical plots

- The spreadsheet supports 16 columns and 256 rows. Formulas can read cell addresses, named lists and problem variables. Calculated columns are read-only. The grid grows to that limit during keyboard navigation and scrolling. Fill supports one column and relative row references. Sort supports selected manually populated columns with numeric keys. General range selection, absolute references, cell formatting, spreadsheet import/export and data capture remain open. Enter text with spaces in quotation marks.
- Data & Statistics supports one saved plot per page, numeric and categorical plot types, equal-width histogram bins, optional frequency lists and linear fits. Additional regressions, inferential wizards, arbitrary overlays, custom bin boundaries, multi-variable displays and linked point dragging remain open.
- Graphs can overlay paired lists. Scatter points do not participate in function analysis. Other graph types such as implicit relations, parametric, polar, sequence, slope fields and 3D remain open.
- The new controls and chart geometry are independent implementations. Exact menu positions, plot conventions and visual parity require comparison with the target TI build. The normal probability plot uses Blom plotting positions.

Quick Graph opens a separate plot page. The reference can place the plot beside the spreadsheet. Axis variable controls support one list per axis. Single-variable charts other than numeric dot plots currently use the x-axis.

## Python

- The editor and shell are views of one document page. Program source saves with the document. The shell state and history reset when leaving the page or reopening the document.
- The interpreter implements a bounded subset on both desktop and web. It supports assignments, arithmetic, strings, lists, indexing, functions, conditionals, loops, common built-ins and selected math functions. It uses JavaScript numeric precision. General module loading, interactive input, list mutation, exceptions, comprehensions, TI graphics/device modules, and Python/TI data exchange remain open.
- The editor supports indentation and reports syntax errors by line. Syntax highlighting and the full Python menu and shortcut inventory remain open.


Spreadsheet Statistics wizards support descriptive statistics, regression including sinusoidal and both logistic forms, confidence intervals and common hypothesis tests. Results occupy a pair of columns and recalculate from the source lists. Spreadsheet `stat.*` scope, multi-list One-Variable Statistics and saving a regression equation to a Graphs function through the wizard remain open. Shortcut numbers and results formatting still need target-build verification.

Probability now includes working Student t, chi-square, F, geometric and Poisson tools. Degrees of freedom and Poisson mean above 100000 remain outside the currently supported range. Graphs Zoom User stores a window entered through Window Settings and restores it after navigation. The first use stores the current window when no user window has been specified.

Multiple-regression commands and dialogs accept up to ten predictors. Graphs Hide/Show handles plotted curves and inequalities. Geometry objects and per-object visibility outside the graph curves remain open.

Sinusoidal and logistic regression use bounded numerical searches. Local minima, aliased frequencies and poorly determined coefficients can lead to different fits on different implementations. The logistic-with-offset fit uses at most 100 requested iterations. Without an initial period the sinusoidal fit requires ordered, equally spaced inputs.
