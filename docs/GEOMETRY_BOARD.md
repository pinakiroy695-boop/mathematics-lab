# Geometry Board

`#/geometry-board` is an interactive construction environment built into Mathematics Lab. It is reachable from the sidebar, from Interactive Lab, and from every geometry, quadrilaterals and mensuration lesson.

Unlike a drawing canvas, the board stores **definitions**. A circle records its centre and a point on its circumference; a midpoint records the two parents it lies between. The evaluator recomputes the whole scene from those definitions, so moving a parent moves everything built on it.

## Architecture

| Layer | Location | Responsibility |
| --- | --- | --- |
| Geometry engine | `src/geometry/engine/` | Pure vector, line, circle, angle, polygon, triangle-centre, classification, transformation and formatting maths. No React, no state. |
| Object model | `src/geometry/model/` | Object definitions, dependency evaluation, constraint solving, document edits, locus sampling. |
| Tools | `src/geometry/tools/` | Tool catalogue and the click state machine (`beginSession`, `applyClick`). |
| Rendering | `src/geometry/render/` | World↔screen projection, hit testing, shared scene model, Konva stage, SVG export. |
| State | `src/geometry/state/` | Undo/redo stack, local storage, share links, file/CSV/print helpers. |
| UI | `src/geometry/components/` | Workspace, stage, palette, inspector, bottom panel, instruments, transformations, guides and explorers. |

`GeometryWorkspace` owns the document, history, active tool session, selection, drags and dialogs. Everything below it is either pure or driven by props.

## Object and dependency model

Every object has a stable id, a label, visibility, lock, group and style, plus a `def` that names its parents:

- Points: free, on a line/circle/arc (parameter), midpoint, intersection (by index), triangle centre, transformed image.
- Linear objects: line, segment, ray, vector; derived perpendicular, parallel, perpendicular bisector, angle bisector, altitude, median, triangle bisector, rotated ray.
- Circles, arcs, polygons (vertices, rectangle, square, regular n-gon) and angles.
- Measures and text labels.

Evaluation memoises per object and detects cycles; an object whose parents are missing or whose construction is undefined (collinear circle, parallel lines, coincident points) is left out of the scene and its reason is reported instead of drawing a wrong figure. `sanitizeDocument` drops dangling references, so corrupt local data cannot crash the board.

## Constraints

Constraint kinds: point on line, point on circle, parallel, perpendicular, equal length, equal angle, fixed radius, fixed length, point fixed in place.

`solveConstraints` runs a damped Gauss–Newton iteration with a numeric Jacobian and Gaussian elimination, limited to the variables that belong to the objects being dragged. It reports the worst residual and a readable message when the system cannot be satisfied (for example, a fixed-length segment whose endpoints are both locked at the wrong distance), rather than silently breaking the relationship.

## Measurements and exactness

All measurements are recomputed from the scene: distance, segment length, angle, radius, diameter, circumference, area, perimeter, coordinates, slope, midpoint. Settings choose decimal precision, degrees or radians, and whether exact values are preferred.

`format.ts` recognises rational multiples of π, simple fractions and square roots of small integers, and marks everything else as approximate. A value is never presented as exact unless it is reconstructed exactly within floating-point tolerance.

## Instruments

- **Ruler** — records two points, reports the measured length, and constructs the segment.
- **Compass** — sets a radius from two picked points and draws circles or arcs with that radius around a chosen centre, including transferring a distance to a new location.
- **Protractor** — measures a three-point angle, rotates around a vertex, and constructs an angle of a requested size.
- **Set squares** — 45° and 30/60° squares that construct perpendicular or parallel lines through a picked point.

Each instrument reads and writes the same construction data as the palette tools; none is decorative.

## Guides, explorers and locus

Twelve construction guides each carry an objective, instruments, steps, hints, an expected result and an explanation. `checkGuide` inspects the document and reports whether the construction is detected — it never completes a step. Guides are marked as school-level or advanced.

The Triangle Explorer builds altitudes, medians, bisectors and the four centres as derived objects and reports classification, side lengths, angles, perimeter and area. A centre is only shown when the triangle is non-degenerate and the construction succeeded.

The Quadrilateral Explorer maintains the defining constraints of a square, rectangle, rhombus, parallelogram, trapezium or kite while vertices move, and reports side lengths, angles, diagonals, parallel/perpendicular sides, symmetry, area and perimeter.

Trace records sampled positions of a dragged or animated object and is explicitly labelled a visual trace. Locus samples a driver parameter and computes the dependent point at each step, producing a mathematical curve — the two are drawn and described differently.

## Storage and export

Working and saved constructions, folders and viewport state live in local storage under `mathematics-lab:geometry-board*`. Save, rename, duplicate, delete, folder organisation and reopen restore the editable document, not an image.

Export offers SVG (vector, selected or whole board), PNG, JSON (full dependency graph), measurements as CSV, print, and a share link that encodes the compressed document in the URL. Sharing is therefore entirely client-side — the project has no backend for hosted links.

## Verification

Automated: `npx vitest run tests/geometry-engine.test.ts tests/geometry-model.test.ts` — 71 tests covering perpendicularity, bisection, equidistance, circle-through-three-points, line/circle/circle intersections, reflection/rotation/translation/dilation invariants, square and regular-polygon properties, quadrilateral classification, all four triangle centres including a degenerate refusal, exact fraction/surd/π formatting, dependency propagation, point-on-circle dragging, cascade deletion, duplicate ids, fixed-length/equal-length/parallel constraints, an unsatisfiable system, undo/redo, share round-trip, sanitisation of corrupt data, derived transformation images, a computed circular locus, guide detection and a 300-point document.

Full suite: `npm run test` — 291 tests pass. `npm run build` succeeds (the pre-existing large-chunk warning for the main bundle remains).

Browser (Chromium, dev server on `127.0.0.1`):

- Route, sidebar item, Interactive Lab card and lesson link all resolve; no console errors.
- Point, segment and midpoint tools constructed A, B, segment s1 and midpoint C through pointer events, with snapping.
- Dragging A changed its stored coordinates; undo restored the construction.
- 390 px viewport: no horizontal overflow and the stage matches the visible canvas. 1440 px: three-column layout, stage fills its centre column.

Not verified in a browser: every individual tool and instrument, constraint dialogs, PNG/SVG/CSV downloads, print output, touch input, and very large boards. Those paths are covered only by the engine/model tests or by inspection.

## Limitations

- Share links carry the whole construction, so a very large board produces a long URL.
- Intersections are stored by index; when a configuration changes so that fewer intersections exist, the dependent point reports the missing intersection instead of guessing.
- Polygon area and perimeter assume a simple (non self-intersecting) polygon.
- Saved boards are per browser profile; there is no account sync.
