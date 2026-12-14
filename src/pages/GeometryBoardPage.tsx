import { useState } from 'react';
import { Link } from '../app/router';
import { GeometryWorkspace } from '../geometry/components/GeometryWorkspace';
import { decodeBoard, shareParamFromHash } from '../geometry/state/storage';
// The board reuses the calculator's page frame and its full-window presentation.
import '../calculator/calculator.css';
import '../geometry/geometry.css';

export function GeometryBoardPage() {
  // A share link encodes the whole construction in the address, so it wins over
  // the working board restored from storage. The workspace still saves locally.
  const [sharedDoc] = useState(() => {
    const encoded = shareParamFromHash(window.location.hash);
    return encoded ? decodeBoard(encoded) : null;
  });

  return (
    <div className="graphing-page">
      <header className="calc-page-head">
        <div className="calc-page-head__main">
          <div className="eyebrow">
            <span className="rule" />
            Laboratory
          </div>
          <h1>Geometry board</h1>
          <p>
            Construct points, lines, circles and polygons with the tools of a geometry set. Every object keeps its
            definition, so moving a parent point updates everything built on it, and every measurement is
            recalculated from the construction.
          </p>
        </div>
        <div className="calc-page-head__aside">
          <dl className="calc-page-facts">
            <div>
              <dt>Construction</dt>
              <dd>Dependency graph with derived objects</dd>
            </div>
            <div>
              <dt>Constraints</dt>
              <dd>Gauss–Newton solver with conflict reports</dd>
            </div>
            <div>
              <dt>Storage</dt>
              <dd>Saved in this browser; share links encode the board</dd>
            </div>
          </dl>
          <Link to="/lab" className="calc-page-back">
            Back to the laboratory
          </Link>
        </div>
      </header>

      <GeometryWorkspace initialDoc={sharedDoc} />

      <footer className="calc-page-foot">
        <p>
          Measurements mark exact values separately from decimal approximations. A guide checks what it can detect in
          your construction; it never completes a step for you.
        </p>
        <p className="tiny muted">
          Saved constructions and their folders stay on this device. Exporting as SVG keeps the construction vector, and
          exporting JSON preserves every dependency so the board can be reopened and edited.
        </p>
      </footer>
    </div>
  );
}
