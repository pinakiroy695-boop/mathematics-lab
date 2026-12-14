import { formatAngle, formatDecimal, formatLength } from '../engine/format';
import { classifyQuadrilateral, parallelSideLabels, QuadrilateralType } from '../engine/classify';
import { Scene } from '../model/evaluate';
import { GeometryDocument } from '../model/types';
import { Badge, MetricLine } from '../../components/ui';

const SHAPES: Array<{ type: QuadrilateralType; label: string; note: string }> = [
  { type: 'square', label: 'Square', note: 'Four equal sides and four right angles' },
  { type: 'rectangle', label: 'Rectangle', note: 'Right angles, opposite sides equal' },
  { type: 'rhombus', label: 'Rhombus', note: 'Four equal sides' },
  { type: 'parallelogram', label: 'Parallelogram', note: 'Two pairs of parallel sides' },
  { type: 'trapezium', label: 'Trapezium', note: 'Exactly one pair of parallel sides' },
  { type: 'kite', label: 'Kite', note: 'Two pairs of adjacent equal sides' },
];

export function QuadrilateralExplorer({
  doc,
  scene,
  selection,
  onBuild,
}: {
  doc: GeometryDocument;
  scene: Scene;
  selection: string[];
  onBuild: (type: QuadrilateralType) => void;
}) {
  const polygons = doc.objects.filter((object) => object.kind === 'polygon');
  const selected = polygons.find((object) => selection.includes(object.id));
  const quadObject = selected ?? polygons.find((object) => (scene.polygons.get(object.id)?.length ?? 0) === 4);
  const vertices = quadObject ? scene.polygons.get(quadObject.id) : undefined;
  const precision = doc.settings.precision;

  return (
    <div className="geometry-explorer">
      <div className="geometry-panel-head">
        <h2>Quadrilateral explorer</h2>
        {quadObject ? <Badge tone="outline">{quadObject.label}</Badge> : null}
      </div>

      {!vertices || vertices.length !== 4 ? (
        <p className="small muted">
          Build a quadrilateral with the Rectangle, Square or Polygon tool, then return here. The presets below create a
          shape whose defining constraints are maintained while you drag its vertices.
        </p>
      ) : (
        <QuadrilateralReadout vertices={vertices} precision={precision} preferExact={doc.settings.preferExact} />
      )}

      <h3 className="geometry-explorer__subhead">Build a shape</h3>
      <div className="geometry-shape-grid">
        {SHAPES.map((shape) => (
          <button
            key={shape.type}
            type="button"
            className="geometry-shape-button"
            onClick={() => onBuild(shape.type)}
          >
            <strong>{shape.label}</strong>
            <span className="tiny muted">{shape.note}</span>
          </button>
        ))}
      </div>
      <p className="tiny muted">
        Each preset adds a quadrilateral with the constraints that define it: a rhombus is a parallelogram with equal
        sides, a trapezium has one parallel pair, and a kite has two pairs of adjacent equal sides. Dragging a vertex
        re-solves those constraints; if the system cannot hold, the board reports the conflict.
      </p>
    </div>
  );
}

function QuadrilateralReadout({
  vertices,
  precision,
  preferExact,
}: {
  vertices: import('../engine/vec').Vec[];
  precision: 0 | 1 | 2 | 3 | 4 | 5;
  preferExact: boolean;
}) {
  const properties = classifyQuadrilateral(vertices);
  const symmetry =
    properties.type === 'square'
      ? '4 lines of symmetry, rotational symmetry of order 4'
      : properties.type === 'rectangle' || properties.type === 'rhombus'
        ? '2 lines of symmetry, rotational symmetry of order 2'
        : properties.type === 'kite'
          ? '1 line of symmetry along its axis'
          : properties.type === 'parallelogram'
            ? 'No line of symmetry; rotational symmetry of order 2'
            : 'No line of symmetry detected';

  return (
    <>
      <div className="geometry-explorer__metrics">
        <MetricLine label="Classification" value={properties.label} />
        <MetricLine label="Sides" value={properties.sides.map((side) => formatDecimal(side, precision)).join(' · ')} />
        <MetricLine label="Interior angles" value={properties.angles.map((angle) => formatAngle(angle, 'deg', precision, preferExact).text).join(' · ')} />
        <MetricLine label="Right angles" value={`${properties.rightAngleCount} of 4`} />
        <MetricLine label="Area" value={formatDecimal(properties.area, precision)} />
        <MetricLine label="Perimeter" value={formatLength(properties.sides.reduce((total, side) => total + side, 0), precision, preferExact).text} />
        <MetricLine label="Diagonals" value={`${formatDecimal(properties.diagonals.first, precision)} and ${formatDecimal(properties.diagonals.second, precision)}`} />
      </div>

      <div className="geometry-explorer__checks">
        <div className="geometry-check">
          <span>Parallel sides</span>
          <Badge tone={properties.parallelPairs.length ? 'success' : 'outline'}>
            {properties.parallelPairs.length ? parallelSideLabels(properties.parallelPairs).join(' · ') : 'none'}
          </Badge>
        </div>
        <div className="geometry-check">
          <span>Equal sides</span>
          <Badge tone={properties.allSidesEqual ? 'success' : 'outline'}>
            {properties.allSidesEqual ? 'all four' : properties.oppositeSidesEqual ? 'opposite pairs' : 'no pairs'}
          </Badge>
        </div>
        <div className="geometry-check">
          <span>Diagonals</span>
          <Badge tone="outline">
            {[
              properties.diagonals.equal ? 'equal' : null,
              properties.diagonals.perpendicular ? 'perpendicular' : null,
              properties.diagonals.bisect ? 'bisect each other' : null,
            ].filter(Boolean).join(' · ') || 'general position'}
          </Badge>
        </div>
        <div className="geometry-check">
          <span>Symmetry</span>
          <span className="small muted">{symmetry}</span>
        </div>
        {!properties.convex ? (
          <p className="form-error" role="alert">This quadrilateral is not convex, so the interior-angle properties above do not apply in the usual way.</p>
        ) : null}
      </div>
    </>
  );
}
