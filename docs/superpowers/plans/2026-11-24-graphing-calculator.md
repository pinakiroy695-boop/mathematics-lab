# Graphing Calculator Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (inline). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a mathematically accurate, Desmos-class graphing environment to Mathematics Lab at `/graphing-calculator` without disturbing existing lessons, progress or styling.

**Architecture:** A dependency-free mathematical core (tokenizer → Pratt parser → closure compiler → numerical analysis) feeds a Canvas 2D renderer (adaptive Cartesian sampling, marching-squares implicit curves, region shading, adaptive parametric/polar curves). A pure reducer owns expressions, tables, folders and viewport, with localStorage persistence and undo/redo. React components form a three-panel workspace (expressions/tables · graph · analysis/data/settings) inside the existing AppShell.

**Tech Stack:** React 18, TypeScript 5.6, Vite 5, Canvas 2D, KaTeX (already installed), Vitest. No new dependencies.

**Spec:** This plan implements the user's master prompt "MATHEMATICS LAB GRAPHING CALCULATOR", phased as allowed by its closing instruction.

## Global Constraints

- Preserve the existing monochrome editorial design system (`--ink`, `--surface`, Newsreader/Instrument Sans); functional curve colours are the only chromatic accents.
- No `eval`, `new Function`, or arbitrary code execution. Parser and compiler only.
- Existing routes, lessons, experiments, assessments and progress storage must remain untouched.
- Hash routing only (`#/graphing-calculator`).
- Every geogebra-style claim must be backed by a numerical method and labelled numerical where exactness is unavailable.
- Tests must be executed; unfinished features must be documented as such.

## Task 1: Mathematical core

**Files:** `src/calculator/types.ts`, `src/calculator/engine/{functions,tokenizer,parser,compiler}.ts`

- [ ] Implement AST types, function registry, tokenizer with implicit multiplication, Pratt parser, closure compiler.
- [ ] Test precedence, implicit multiplication, trig angle modes, factorial, error positions.

## Task 2: Classification and workspace analysis

**Files:** `src/calculator/engine/{classify,latex}.ts`

- [ ] Detect Cartesian, x=f(y), implicit, inequalities, parametric, polar, points, constants, function definitions, sequences.
- [ ] Detect free parameters, resolve definitions/constants, produce per-expression errors without failing others.
- [ ] Test all required reference cases (2x+3, x², sin π/2, 1/x, circle radius 5, inequality, parametric, polar, piecewise).

## Task 3: Numerical analysis

**Files:** `src/calculator/engine/{numerics,calculus,differentiate,regression,stats}.ts`

- [ ] Bisection/Newton root finder with tangential-root handling, extrema, intersections, adaptive Simpson integration, numerical derivatives, limits, regression fits, descriptive statistics.
- [ ] Symbolic differentiation for the supported function set with simplification; latex rendering.
- [ ] Test derivative 2x, integral x² 0→3 = 9, intersection (2,5), regression R².

## Task 4: Renderer

**Files:** `src/calculator/render/{viewport,plot,implicit,scene}.ts`

- [ ] Nice-number grid, coordinate transform, zoom-at-cursor, adaptive Cartesian sampling with discontinuity breaks, parametric/polar subdivision, marching squares, inequality shading, points/tables, overlays.
- [ ] Theme-aware drawing using existing colour tokens.

## Task 5: State, persistence and routing

**Files:** `src/calculator/state/{workspace,storage}.ts`, router/App/AppShell edits

- [ ] Reducer with undo/redo, sanitised localStorage, saved graphs, share-link codec.
- [ ] Add `#/graphing-calculator` route, lazy page, sidebar link, laboratory entry point.

## Task 6: Workspace UI

**Files:** `src/calculator/components/*`, `src/calculator/calculator.css`

- [ ] Expression list/editor/keypad, graph canvas/toolbar, parameter sliders, tables, analysis/statistics/settings panels, save/open/share/export, keyboard shortcuts.
- [ ] Responsive three-panel desktop layout and mobile stacking; light/dark themes.

## Task 7: Verification and documentation

- [ ] `npm run typecheck`, `npm run test`, `npm run build`.
- [ ] Write `docs/GRAPHING_CALCULATOR.md` documenting architecture, syntax, methods, limits, shortcuts and supported dependencies; list unimplemented features honestly.

## Review Focus

- Non-finite values and discontinuities must never generate connecting lines or crash rendering (1/x, tan(x), sqrt(x)).
- Free parameters must not be misread as typos; function names must never become sliders.
- Analysis results outside reliable numerical conditions must be reported as unavailable, not invented.
- Corrupted localStorage/share payloads must fall back safely, never blank the app.
- Existing routes and progress must keep working (run the pre-existing test suite).
