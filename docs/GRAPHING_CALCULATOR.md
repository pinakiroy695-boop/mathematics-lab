# Mathematics Lab — Graphing Calculator

**Status:** Implemented and integrated on 24 November 2026. This document describes what ships, how it works, how it was verified, and which parts of the original brief remain deferred.

The calculator is a real evaluation and plotting environment, not a pre-drawn graph. Expressions are tokenised, parsed, compiled to closures and sampled live; no user text is executed with `eval` or `new Function`.

---

## 1. Route and integration

| Item | Value |
|---|---|
| Route | `#/graphing-calculator` |
| Page | `src/pages/GraphingCalculatorPage.tsx` |
| Sidebar link | **Graphing Calculator** (Learning group) |
| Laboratory entry | Link inside the Interactive Mathematics Lab hero aside |
| Lazy loading | The page and its engine are split into a separate Vite chunk |
| Existing features | No lesson, experiment, assessment or progress data was modified |

The app uses its own hash router. `parseRoute` maps `graphing-calculator` to `{ name: 'graphingCalculator' }`, and `routeHref` emits `#/graphing-calculator`. Query parameters are preserved for share links (`#/graphing-calculator?s=...`).

The calculator page imports `src/calculator/calculator.css`. A scoped `.content:has(.graphing-page)` rule removes the normal 1220 px content cap so the three-panel workspace can use the available width; the rest of the site keeps its original layout.

---

## 2. Architecture

```
src/pages/GraphingCalculatorPage.tsx      page frame and route entry
src/calculator/
  types.ts                                AST, parsed expressions, document types
  calculator.css                          workspace styling and responsive layout
  engine/
    tokenizer.ts                          Unicode normalisation and tokens
    parser.ts                             Pratt parser, precedence, piecewise
    compiler.ts                           AST → evaluator closures (safe)
    functions.ts                          built-in functions and constants
    classify.ts                           expression classification and workspace pass
    latex.ts                              AST → KaTeX preview
    numerics.ts                           roots, extrema, derivatives, integration, limits
    differentiate.ts                      symbolic differentiation rules
    calculus.ts                           analysis report, tangent, integral wrappers
    regression.ts                         least-squares models and residuals
    stats.ts                              summary statistics, quantiles, histogram
    csv.ts                                two-column CSV import/export
    format.ts                             display formatting
  render/
    viewport.ts                           window transforms, zoom, pan, fit
    plot.ts                               adaptive Cartesian/vertical/parametric/polar sampling
    implicit.ts                           marching-squares implicit contours
    scene.ts                              grid, axes, fills, strokes, markers, hover
  state/
    workspace.ts                          document model, palette, history reducer, limits
    storage.ts                            sanitisation, persistence, saved graphs, share codec
    files.ts                              PNG, CSV, text and print helpers
  components/
    CalculatorWorkspace.tsx               application orchestration and keyboard map
    GraphCanvas.tsx                       DPR canvas, pointer/touch interaction, hover
    ExpressionEditor.tsx                  expression rows, errors, folders, options
    MathKeypad.tsx                        on-screen mathematical keypad
    SlidersPanel.tsx                      parameter sliders and animation
    TablesPanel.tsx                       table editing, plotting, CSV exchange
    AnalysisPanel.tsx                     function analysis and calculus tools
    DataPanel.tsx                         statistics, charts, regression
    SettingsPanel.tsx                     window, grid, angle and theme settings
    CalculatorDialogs.tsx                 shortcuts, saved graphs, share dialog
tests/
  calculator-engine.test.ts               parser, evaluation, classification, numerics
  calculator-workspace.test.ts            history, storage, CSV and defaults
```

**Data flow**

1. `CalculatorWorkspace` owns a `CalculatorDoc` in a 60-step history reducer and a separate slider map.
2. `analyseWorkspace(doc.expressions)` classifies and compiles every expression, producing `parsed`, `definitions`, `constants`, `parameters` and `errorCount`. A broken expression only receives an error; other expressions still compile.
3. `buildParams` merges free slider values with named numeric constants.
4. `GraphCanvas` receives the document, analysis and current parameters, and draws the scene with Canvas 2D.
5. A debounced effect writes `{ version: 2, doc, sliders }` to `localStorage` under `mathematics-lab:graphing-calculator`.

There is no global store, no new runtime dependency and no component that performs parsing itself.

---

## 3. Parser, compiler and safety

### 3.1 Normalisation

Before tokenising, the input is normalised:

- minus variants `− – —` → `-`
- `×`, `·` → `*`; `÷` → `/`
- `≤ ≥ ≠` → `<= >= !=`
- `π τ φ θ ∞` → `pi tau phi theta infinity`
- `√` → `sqrt`, `∛` → `cbrt`
- superscript digits → `^digit`
- `log₂(x)` and `log_{2}(x)` → `logbase(2, x)`

Words are split against a reserved vocabulary, so `sinx` becomes `sin(x)`, `ax` becomes `a*x`, and `pix` becomes `pi*x` without turning arbitrary text into code.

### 3.2 Grammar and precedence

The parser is a hand-written Pratt parser.

| Level | Operators |
|---|---|
| Lowest | `or` |
| | `and`, chained comparisons (`a < b < c` becomes `a < b and b < c`) |
| | comparisons `< <= > >= = !=` |
| | `+ -` (left associative) |
| | `* / %` and implicit multiplication (left associative) |
| | unary `+ -` |
| | `^` (right associative; `2^3^2 = 512`) |
| | calls, absolute-value bars, factorials |

`-2^2` is `-(2^2) = -4`, matching standard notation. Implicit multiplication covers `2x`, `3(x+1)`, `(x+1)(x-1)`, `2 sin x`, `ax` and `xy`.

The compiler turns the AST into nested JavaScript closures. Unknown identifiers become free parameters (or named constants/definitions in the workspace pass); unknown functions produce a per-expression error. Each evaluator call catches runtime failures and returns `NaN`, so a single bad sample cannot stop the renderer.

### 3.3 Workspace compilation

`analyseWorkspace` performs multiple passes:

1. Scan function definition names so forward references work.
2. Classify each input independently.
3. Register definition stubs, then compile bodies (recursive definitions resolve through the stub).
4. Resolve numeric constants in dependency order with cycle detection.
5. Compile each expression and collect free parameters.
6. Attach a readable `ParseIssue` with a token position when possible.

### 3.4 Security

- No `eval`, `new Function`, dynamic import or shell execution.
- Only a fixed function table can be called.
- Input length, expression count, table count, row count and slider count are capped during persistence.
- Share links are data-only Base64URL payloads, decoded through the same sanitiser as local storage.

---

## 4. Supported expression syntax

### Graph-producing forms

| Input | Result |
|---|---|
| `y = 2x + 3` | Cartesian function |
| `2x + 3` | Bare expression treated as a Cartesian function |
| `f(x) = x^2 - 2x` | Named function definition, also drawn as `y = f(x)` |
| `x = y^2` | Horizontal relation `x = f(y)` |
| `x^2 + y^2 = 25` | Implicit equation (marching squares) |
| `x^2/9 + y^2/4 = 1` | Implicit ellipse |
| `y <= 2x + 1` | Inequality boundary and shaded half-plane |
| `x > 2` | Vertical inequality |
| `y > x and y < 2x` | General predicate region (block-shaded) |
| `(cos(t), sin(t))` | Parametric pair, default `t ∈ [0, 2π]` |
| `(2cos(θ), 2sin(θ))` | Parametric pair using θ |
| `r = 2 + cos(θ)` | Polar curve |
| `(2, 3)` | Point at `(2, 3)` |
| `A = (2, 3)` | Named draggable point |
| `a = 2` | Named numeric constant |
| `a_n = n^2` | Explicit sequence at integer n |
| `y = {x < 0: -x, x >= 0: x}` | Piecewise function |

`≠` is accepted but an inequality with `!=` intentionally has no boundary line.

### Arithmetic and algebra

- `+ - * / % ^`, parentheses, nested parentheses, unary signs
- fractions and decimals, factorised and expanded polynomials
- absolute value with `|x - 3|` or `abs(...)`
- square root `sqrt(...)`, cube root `cbrt(...)`, nth root `nthroot(n, x)`
- factorial `5!` or `fact(5)`, including non-integer gamma values
- `floor ceil round trunc sign mod min max pow hypot gcd lcm ncr npr gamma exp`
- comparison operators and Boolean `and` / `or`

### Trigonometry and hyperbolic functions

`sin cos tan cot sec csc asin acos atan acot asec acsc sinh cosh tanh coth sech csch asinh acosh atanh`, plus aliases `arcsin arccos arctan arccot arcsec arccsc` and `sgn` for `sign`.

Angle mode is applied at evaluation time. Radians is the default; Degrees is available in Settings and from the `RAD/DEG` badge on the canvas. Inverse functions return values in the active mode.

### Exponential and logarithmic functions

- `e^x`, `exp(x)`, `a^x`
- `ln(x)`, `log(x)` (base 10), `log2(x)`, `log10(x)`
- `log(b, x)` or `logbase(b, x)` for a custom base
- `log_2(x)` / `log₂(x)` notation

Domains return `NaN` rather than throwing: `ln(0)`, `sqrt(-1)`, `1/0`, `logbase(1, x)`, negative factorial.

### Constants

`pi`/`π`, `tau`/`τ`, `e`, `phi`/`φ`, `infinity`/`∞`/`inf`. The calculator is real-valued; `i` is reserved but complex arithmetic is not implemented.

### Tables, points and parameters

- Table rows accept decimal text; only finite numeric pairs are plotted.
- A free letter such as `a` in `y = ax + b` creates a slider automatically.
- Named constants (`a = 2`) are substituted instead of creating sliders.
- Point labels can be set in expression options; dragging rewrites the point expression.

---

## 5. Rendering and interaction

### 5.1 Renderer

Canvas 2D with device-pixel-ratio scaling capped at 2. A ResizeObserver keeps the backing store and CSS size in sync. A second transparent canvas draws the hover crosshair so pointer movement does not redraw every curve.

Curve colours are stored as semantic tokens (`ink`, `slate`, `rust`, `olive`, `plum`, `ochre`) and resolved for the active light/dark theme. These are the only chromatic accents in the interface; the surrounding UI remains monochrome.

### 5.2 Adaptive sampling

- Cartesian: baseline sample count based on canvas width, clamped to 180–4000, then four refinement passes. The first pass refines screen gaps above 12 px; later passes above 2.4 px. Refinement stops at 120,000 points.
- `x = f(y)`: baseline samples follow canvas height, with three refinement passes at 10 px and 2.5 px.
- Parametric and polar sampling use parameter-aware sampling with segment splitting where values are non-finite.
- A path is split when a sample is undefined, when the screen jump exceeds 1.5 canvas widths with a sign change, when both endpoints are outside the window, or when the jump exceeds eight canvas heights. This keeps asymptotes and removable discontinuities from being joined by misleading lines.
- Implicit equations use marching squares on a grid with 3–8 px cells (cell size derived from the larger canvas dimension), including a centre-sign rule for saddle cells.
- Inequalities with a simple boundary receive a half-plane fill and a solid/dashed boundary; general predicates are sampled in 3 px blocks.

### 5.3 Navigation

- wheel/trackpad zoom anchored at the pointer
- drag to pan
- two-pointer pinch zoom with pan
- zoom in/out, reset window, fit all visible graphs
- custom window limits in Settings
- drag points to update their coordinates
- hover crosshair with coordinates
- click a curve or point to select it
- keyboard pan/zoom when the canvas has focus

The viewport is nice-tick aware. Zoom is multiplicative and clamped to avoid zero or infinite spans.

---

## 6. Analysis and numerical methods

All analysis is performed on the selected Cartesian function (`y = f(x)` or a definition), inside the current visible x-window unless stated otherwise. Results are labelled **symbolic** only when produced by the differentiation rules; roots, extrema, intersections, limits, slopes and integrals are labelled **numerical**.

| Result | Method |
|---|---|
| y-intercept | Direct evaluation at x = 0 |
| roots / x-intercepts | 900 samples; sign changes refined by 80-step bisection; tangential roots found by golden-section minimisation of `|f|`; deduplicated relative to window span |
| local extrema | Sign changes of a central finite-difference derivative (step `∛ε · max(1,|x|)`), bisection, then curvature test with `h = 1e-4 · max(1,|x|)`; stationary touching points also checked |
| derivative | Symbolic differentiation of `+ - * / ^`, calls, unary minus, factorial where representable; first and second derivatives displayed when available |
| tangent | Evaluated y, central-difference slope, point-slope equation; drawn as an overlay line |
| definite integral | Adaptive Simpson with tolerance `1e-8`, depth 18 and a 20,000-evaluation guard; interval shading; returns unavailable if a sample is non-finite |
| limit | Two-sided sequence of offsets from `1e-2` down to `1e-5`; reports a value only if both sides settle and agree |
| intersections | Roots of `f(x) − g(x)` against every other visible Cartesian/definition graph; markers and coordinates capped at 8 per graph |
| observed range | 1,200 samples across the visible window; explicitly not a symbolic range proof |
| symmetry | Sampled `f(−x)` comparison over a fixed radius; reported as even/odd/neither or undetermined |
| discontinuities | 1,200 samples; transitions between finite and non-finite samples, or extreme jumps; reported as approximate x positions |

The interfaces use phrases such as "no roots detected in the current window" rather than claiming that none exist. The analysis panel never invents domain, range or asymptote results.

---

## 7. Tables, statistics and regression

### Tables

Multiple tables can be created, renamed, recoloured, hidden, connected or disconnected, and exported. Rows can be added, edited and deleted. A table can be filled from the selected `y = f(x)` expression at each numeric x; rows without a finite value are left unchanged and reported. CSV import accepts comma, semicolon or tab separation, quoted fields, an optional header, and reports every invalid line instead of silently discarding it. Paste replaces a table after confirmation. Copy produces standard `x,y` CSV.

### Statistics

The Data tab uses the selected table and column:

- count, mean, median, mode(s), minimum, maximum, range
- population variance and standard deviation (divisor n)
- quartiles using linear interpolation, interquartile range
- frequency table (top repeated values)
- histogram with `ceil(log2(n) + 1)` bins, capped at 24
- box plot drawn from the quartiles and extremes
- scatter plotting through the table's plotted points

### Regression

Least-squares models: linear, quadratic, cubic, exponential (`a·e^(bx)`), logarithmic (`a·ln(x) + b`) and power (`a·x^b`). The panel shows the equation, R², residual sum of squares and a residual table. Exponential and power fits require positive y; logarithmic and power fits require positive x. "Plot fitted curve" adds the fitted equation as a new expression, using the same parser as manual input.

---

## 8. Workspace, persistence, sharing and export

### Undo and history

- 60-step undo/redo for document edits.
- Consecutive edits to the same field are folded into one undo step for 800 ms, so typing or dragging a point does not create one history entry per keystroke.
- Viewport, grid settings and angle mode are transient and are not placed in undo history.
- Sliders have their own current values and controls; undo does not roll slider values back.

### Automatic saving

The document and slider values are saved after 600 ms of inactivity, and once more when the calculator unmounts.

Keys:

- `mathematics-lab:graphing-calculator` — current workspace envelope
- `mathematics-lab:graphing-calculator-saved` — up to 40 named saved graphs

If storage is full or unavailable, the UI reports that the graph was not saved. Invalid stored data is sanitised: duplicate IDs are dropped, unknown colours become palette tokens, invalid viewports revert to the default, unknown folder references are cleared, and slider ranges are validated.

### Saved graphs

Save, open, rename, duplicate and delete from the Saved graphs dialog. Each saved graph stores a versioned workspace envelope. Corrupt entries are skipped on load. A saved graph opened into the workspace becomes the current autosaved document; the named saved copy remains.

### Share links

`#/graphing-calculator?s=<Base64URL>` encodes the full version-2 workspace in the address. There is no server and no account. The payload is limited to 90,000 encoded characters; larger workspaces report that they must be saved or exported instead. The link contains exactly the expressions, tables, window, settings and sliders; users are warned not to put private information into expressions or tables.

### Export and print

- PNG of the current graph canvas
- CSV of all tables, with section headings
- plain-text expression list
- print view containing the current canvas image

Exports use downloaded blobs; print opens a print window and reports if the browser blocks pop-ups.

---

## 9. Interface, themes, responsive layout and accessibility

- The visual system stays with Mathematics Lab: Newsreader/Instrument Sans, hairline rules, restrained surfaces and monochrome controls.
- Light, dark and system themes reuse the site's existing preference (`useProgress().updatePreferences`), so the choice applies across the site.
- Three-panel layout on wide screens; each side panel can be collapsed independently. At 1480 px and below the analysis panel starts collapsed to protect graph space; below 1040 px both panels become overlay drawers and cannot be open above one another; below 720 px the calculator starts graph-first.
- The calculator enters an in-app maximized view on page entry, covering the page chrome and using the full viewport. `Esc` minimizes it back into the page; `F11` restores the maximized view. The toolbar's minimize/maximize button provides the same control for touch and keyboards where the browser reserves `F11`; covered navigation is made inert while maximized.
- The toolbar contains expression, table and group creation, undo/redo, examples, export, share, save, zoom/reset/origin/fit, maximize, settings, shortcuts and panel toggles. **Go to origin** recenters the current window on `(0, 0)` without changing the zoom; **Reset window** restores the default center and zoom.
- The graph canvas is keyboard focusable: arrow keys pan, `+`/`-` zoom, `0` resets the window and `F` fits.
- Panels use labelled regions, tabs, pressed states and live status messages. Errors are announced with `role="alert"`; the canvas has a descriptive label. The canvas itself has no non-visual graph equivalent, so text-based analysis is the accessible route to values.

### Keyboard shortcuts

| Keys | Action |
|---|---|
| `Ctrl/⌘ + Z` | Undo outside a text field |
| `Ctrl/⌘ + Shift + Z`, `Ctrl + Y` | Redo outside a text field |
| `Ctrl/⌘ + Enter` | Add an expression |
| `Delete` / `Backspace` | Delete the selected expression when not typing |
| `+` / `-` (canvas focused) | Zoom in/out |
| Arrow keys (canvas focused) | Pan |
| `0` (canvas focused) | Reset window |
| `F` (canvas focused) | Fit visible graphs |
| `F11` | Maximize the calculator |
| `Esc` | Close a dialog, or minimize the calculator |
| `[` / `]` | Toggle expressions / analysis panel |
| `?` | Shortcut reference |

The global map deliberately does not intercept undo/redo while an input is focused, preserving native text undo. `Ctrl/⌘ + Enter` and `Esc` still work.

---

## 10. Dependencies

No new runtime dependencies were added.

Existing packages used by this feature:

- `react` / `react-dom` — UI
- `katex` via the existing `MathText` component — expression previews and formula output
- `vite`, `typescript` — build and type checking
- `vitest`, `jsdom` — automated tests

No `math.js`, `nerdamer`, `numeric.js`, `mathlive`, WebGL renderer or charting library was added. The parser, compiler, numerical routines, statistics, regression, sampling and Canvas renderer are implemented in this repository.

---

## 11. Verification

Commands run on 24 November 2026:

| Command | Result |
|---|---|
| `npx tsc -b --pretty false` | exit 0 |
| `npm run build` | exit 0; calculator split into `GraphingCalculatorPage-*.js` (~155 kB) and its CSS (~32.4 kB) |
| `npm run test` | **17 test files passed, 220 tests passed, 0 failed** |

Calculator-specific tests:

- `tests/calculator-engine.test.ts` — 26 tests covering precedence, implicit multiplication, Unicode, piecewise, domains, all tested expression types, the reference values in the brief (`2x+3` at 2, `x²` roots, `sin(π/2)`, `1/x` at 0, circle radius 5, intersection `(2,5)`, derivative `2x`, integral 9), origin recentering, calculus reports, regression and statistics.
- `tests/calculator-workspace.test.ts` — 18 tests covering undo/redo, coalescing, transient viewports, folders, sanitisation, slider validation, saved graph validation, share round-trips, colour allocation, default immutability and CSV validation/escaping.

The build reports the existing main bundle above Vite's 900 kB warning threshold; the calculator itself is lazy-loaded into a separate chunk.

### Browser smoke checks performed

Using the running Vite app at `http://localhost:5187/#/graphing-calculator`:

- route, sidebar link and page render without console errors or failed requests;
- initial parabola draws and analysis reports roots −2 and 2, minimum near 0, even symmetry, y-intercept −4;
- adding expressions updates the analysis and status;
- `y = a x + b` creates both sliders;
- keypad insertion at the caret produces `y = a x + b^2` and restores focus;
- tangent (slope 1 at `(1,2)`), integral (`∫ x+1 dx` on `[−2,2] = 4`) and limit (1) results are correct;
- a table with rows `(1,2), (2,4), (3,6)` plots 3/3 points; Data reports mean 2, median 2, population σ ≈ 0.8165 and regression `y = 0 + 2x`; the fitted curve can be added;
- save dialog persists a named graph; share dialog produces a 1,190-character data link;
- responsive checks at 1440×900 and 390×844 show no horizontal overflow and mutually exclusive mobile drawers.

No automated browser end-to-end tests, screen-reader audit, or exhaustive cross-browser matrix were run. Those remain manual verification items.

---

## 12. Limits and deferred scope

The following parts of the master brief are **not implemented** and are not represented as complete:

- **Geometry tools** (segments, rays, circles, arcs, angles, polygons, perpendicular/parallel constructions, reflections, rotations, dilations, constrained dragging and geometry measurements).
- **Step-by-step explanation mode**, guided exploration, challenge mode and graph comparison mode.
- **Transformation explorer** and demonstration sequences.
- **Periodicity detection**, exact symbolic domain/range, exact asymptote classification and removable-discontinuity classification. Discontinuities and observed range are numerical only.
- **Symbolic indefinite integrals**, normal lines, area between two curves, and a user choice of higher derivative orders beyond the displayed first and second derivatives.
- **Recursive sequences.** Explicit formulas in `n` are supported; recursion through prior sequence terms is not.
- **Complex arithmetic (`i`) and matrices.**
- **Freehand vectors/segments as first-class objects.** Points and connected table data exist; a dedicated geometry layer does not.
- **Bar charts and line plots.** Histogram, box plot, frequency table and scatter data are present.
- **Custom grid spacing.** Tick spacing is automatic and "nice"; minor grid lines follow the major step.
- **Add note** and nested folders for expressions. Expressions can be grouped in one level of folders; tables are not exposed in the folder UI.
- **Recent expressions/recent graphs and viewport history.** Undo/redo covers document edits only; the viewport is intentionally transient.
- **Saved graph folders and versions.** Named saved graphs are a flat list capped at 40.
- **Web Worker offloading.** Parsing and plotting run on the main thread; adaptive caps and debouncing keep interaction responsive, but very large workspaces can still cost frame time.
- **Backend sharing/accounts.** Share links are self-contained and local saved graphs live only in this browser.
- **A screen-reader graph model.** Numeric analysis is exposed as text; the canvas itself is not a navigable data table.

Other practical limits:

- persistence/share sanitisation keeps at most 160 expressions, 40 tables, 500 rows per table, 60 groups and 80 sliders;
- persistence/share truncates each expression input to 6,000 characters (live typing itself is not truncated);
- analysis root and extrema scans are window-local and can miss roots closer than roughly window span ÷ 900;
- implicit curves use screen-space resolution, so very fine features can disappear when zoomed far out;
- graph evaluation is real-valued, so domain violations return `NaN`;
- export images exclude the hover overlay (analysis markers, tangent and integral shading are drawn in the main scene and are included);
- clipboard copy/paste for tables requires browser permission.

---

## 13. Extending the calculator

### Add a built-in function

1. Add a `FunctionSpec` entry to `BUILTIN_FUNCTIONS` in `src/calculator/engine/functions.ts` (arity and implementation).
2. If it has a special token form, add normalisation in `tokenizer.ts`.
3. If symbolic differentiation applies, extend `differentiate.ts`; otherwise the derivative correctly reports as unavailable.
4. Add evaluation and domain tests to `tests/calculator-engine.test.ts`.
5. Optionally add a keypad button in `MathKeypad.tsx` and a LaTeX mapping in `latex.ts`.

### Add a graph kind

1. Extend `Structure` and the classifier branch in `classify.ts`.
2. Add a member to `ParsedExpression` in `types.ts`.
3. Emit the parsed form in the workspace pass (including parameters and LaTeX).
4. Extend `SceneExpression`/`drawScene` and sampling in `render/`, and update `GraphCanvas.fitGraphs` so the view can fit the new geometry.
5. Add a row label in `ExpressionEditor.tsx`, an analysis branch in `AnalysisPanel.tsx`, and tests.

### Add an analysis tool

1. Implement a bounded numerical routine in `engine/numerics.ts`; return `null` rather than a guess when the result is not finite or stable.
2. Expose a wrapper in `engine/calculus.ts`.
3. Add UI controls/results to `AnalysisPanel.tsx`; label the result as numerical or symbolic.
4. Add known-value tests and a discontinuity/undefined-input test.

### Add persisted state

1. Extend `CalculatorDoc` in `types.ts`.
2. Update `createInitialDoc`, the reducer, and `sanitizeDoc` with validation and migration-safe defaults.
3. Add a public action if it belongs in undo history; keep transient interactions out of `HistoryState`.
4. Extend the workspace tests for malformed stored values.

### Add an export format

Add a helper to `state/files.ts`, wire it into the Export menu in `CalculatorWorkspace.tsx`, and keep filenames through `safeFileName`. Large data should not be placed in share links; encode only the workspace.

---

## 14. Acceptance summary

The shipped calculator supports multiple simultaneous Cartesian, implicit, inequality, parametric, polar, piecewise, point and explicit sequence graphs; an expression editor with a keypad, errors and KaTeX previews; automatic sliders with animation; tables and CSV exchange; adaptive Canvas rendering with discontinuity handling; roots, extrema, symbolic derivatives, tangents, definite integrals, numerical limits and intersections; statistics and six regression models; custom windows and themes; save/open/rename/duplicate/delete, share links, PNG/CSV/text/print export; a full-viewport mode with Escape/F11 controls and an origin-recenter action; and a responsive, keyboard-aware interface. The engine and workspace behaviour are covered by 44 calculator tests inside a 220-test passing suite.

The deferred items in section 12 are the remaining gap between this delivery and the full master brief.
