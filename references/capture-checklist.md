# Authentic reference capture checklist

Use a legitimate installation or device. Capture original screenshots, not AI reconstructions. Keep third-party captures out of the public repository unless permitted. Record actual build, OS, handheld model, locale, display size, DPI, faceplate, view, page size, zoom, boldness and document settings. For physical shots, capture straight-on with lens distortion corrected; include scale. Never mix CX II non-CAS and CX II CAS key labels.

## Required capture states
- Desktop startup, blank document, add-application menu, menu bar and all toolbar states; Documents Toolbox tabs; tabs/status bar; Computer and Handheld previews; all SmartView modes; narrow/wide panel and scale changes.
- CAS full faceplate and keypad-only; all key legends and Ctrl/Shift states, touchpad center and directional navigation; primary and secondary actions, palette buttons and physical alpha block. Trace normalized boundaries of actual keys; review each overlay against authentic imagery.
- Calculator empty, exact result, approximate result, multiline result, long history, scrolling, selected history input/result/subexpression, error/warning, expression cursor at baseline and inside nested templates; long matrix, expression overflow, empty/undefined results, ans, clear entry/history.
- Every application menu and submenu (include number, name, order, separator, disabled state); desktop menu and context menus; every wizard, catalogue tab and template/palette, default field values, validation and focus.
- Scratchpad, home, document/page sorter, split/merged pages, settings, save/open, library management.
- Graphs: all graph types, graph analysis steps, bounds prompts and results, trace, sliders, tables; geometry constructions, 3D; spreadsheet list linkage, statistics and wizards, notes math/chem boxes; programming/editor/shell; data collection and all remaining audited apps.

## Fixture record
For every captured state create metadata: fixture ID, source/build/model, platform, viewport/dpi, settings, initial document, exact input sequence (physical key IDs and computer chords), expected resulting state, screenshot filename/hash and known nondeterminism. Add trace for focus/selection/cursor and expected math result when relevant. Store permitted screenshots privately if necessary; publish original test expectations and independent fixtures. Review crops and visual diffs against source; mask only deliberate branding or dynamic metadata. Missing evidence must be recorded as unverified, not guessed.

## Initial critical traces
- Click physical keys for a fraction, move between numerator/denominator using keyboard, then press virtual Enter. Both displays must show same expression/result state.
- Type 1/3, Enter; recall, force approximate result with verified OS shortcut; inspect history and cursor; verify original behavior and formatting.
- Open Calculator menu and navigate via exact numbered paths to solve, factor, integration and normal distribution; verify both pointer and keyboard routes.
- Insert matrix template; add row with documented desktop Alt+Enter and column with Shift+Enter, verify context.
- Use documented UI to define a variable, plot linked function, change parameter, create new independent problem, save and reopen.
