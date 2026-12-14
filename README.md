# Mathematics Lab

Interactive mathematics for Class 7 and 8. Everything runs in the browser; there is no backend.

## What it includes

- A dependency-aware geometry board: constructions, constraints, instruments, explorers, and export.
- A graphing calculator: expressions, implicit curves, inequalities, parametric and polar plots, tables, statistics, regression, and analysis.
- 19 interactive laboratories, guided examples, exam practice, and adaptive revision.
- Progress tracking stored in the browser.

## Run it

```sh
npm install
npm run dev
```

Open http://localhost:5173.

## Build

```sh
npm run build
npm run preview
```

## Tests

```sh
npm run test        # 291 tests
npm run typecheck
```

## Project layout

```
src/        application code
tests/      vitest tests
docs/       feature documentation
public/     static assets
scripts/    build and asset scripts
```

## Notes

Saved work and share links live in the browser. There is no account sync and no server. Share links carry the whole construction, so very large boards produce long URLs.

MIT License.
" instructions">
Humanized README for the repo