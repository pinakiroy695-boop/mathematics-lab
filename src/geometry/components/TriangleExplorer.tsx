import { formatAngle, formatDecimal, formatLength, formatPoint } from '../engine/format';
import { classifyTriangle } from '../engine/classify';
import { CentreId, triangleGeometry } from '../engine/centers';
import { distance, midpoint } from '../engine/vec';
import { Scene } from '../model/evaluate';
import { GeometryDocument } from '../model/types';
import { Badge, Button, MetricLine } from '../../components/ui';

export type TriangleLineKind = 'altitude' | 'median' | 'angleBisector' | 'perpendicularBisector';

const CENTRE_ACTIONS: Array<{ id: CentreId; label: string }> = [
  { id: 'centroid', label: 'Centroid' },
  { id: 'circumcentre', label: 'Circumcentre' },
  { id: 'orthocentre', label: 'Orthocentre' },
  { id: 'incentre', label: 'Incentre' },
];

export function TriangleExplorer({
  doc,
  scene,
  selection,
  onBuild,
  onAddCentre,
  onAddLine,
  onAddCircumcircle,
  onAddIncircle,
}: {
  doc: GeometryDocument;
  scene: Scene;
  selection: string[];
  onBuild: () => void;
  onAddCentre: (id: CentreId) => void;
  onAddLine: (kind: TriangleLineKind) => void;
  onAddCircumcircle: () => void;
  onAddIncircle: () => void;
}) {
  const polygons = doc.objects.filter((object) => object.kind === 'polygon');
  const selectedPolygon = polygons.find((object) => selection.includes(object.id));
  const triangleObject =
    selectedPolygon ?? polygons.find((object) => (scene.polygons.get(object.id)?.length ?? 0) === 3);
  const vertices = triangleObject ? scene.polygons.get(triangleObject.id) : undefined;
  const precision = doc.settings.precision;

  if (!triangleObject || !vertices || vertices.length !== 3) {
    return (
      <div className="geometry-explorer">
        <div className="geometry-panel-head">
          <h2>Triangle explorer</h2>
        </div>
        <p className="small muted">
          Build a triangle on the board: choose the Triangle tool, click three points, then return here. The explorer
          reads the real construction, so every measurement below updates when you drag a vertex.
        </p>
        <Button variant="primary" size="sm" onClick={onBuild}>Build a triangle</Button>
      </div>
    );
  }

  const geometry = triangleGeometry(vertices[0], vertices[1], vertices[2]);
  const classification = classifyTriangle(vertices[0], vertices[1], vertices[2]);
  const centroid = geometry.centres.centroid.point;
  const medianRatio =
    centroid && geometry.valid
      ? [
          distance(vertices[0], centroid) / Math.max(1e-9, distance(centroid, midpoint(vertices[1], vertices[2]))),
          distance(vertices[1], centroid) / Math.max(1e-9, distance(centroid, midpoint(vertices[0], vertices[2]))),
        ]
      : null;
  const eulerCollinear = (() => {
    const o = geometry.centres.circumcentre.point;
    const g = centroid;
    const h = geometry.centres.orthocentre.point;
    if (!o || !g || !h) return null;
    const cross = (g.x - o.x) * (h.y - o.y) - (g.y - o.y) * (h.x - o.x);
    const scale = Math.max(1, distance(o, h) * distance(o, g));
    return Math.abs(cross) / scale <= 1e-6;
  })();

  return (
    <div className="geometry-explorer">
      <div className="geometry-panel-head">
        <h2>Triangle explorer</h2>
        <Badge tone="outline">{triangleObject.label}</Badge>
      </div>

      <p className="small muted">{classification.label}. Drag any vertex on the canvas and everything below recomputes.</p>

      <div className="geometry-explorer__metrics">
        <MetricLine label="Sides" value={`a ${formatDecimal(geometry.sides.a, precision)} · b ${formatDecimal(geometry.sides.b, precision)} · c ${formatDecimal(geometry.sides.c, precision)}`} />
        <MetricLine label="Angles" value={`${formatAngle(geometry.angles.a, 'deg', precision, false).text} · ${formatAngle(geometry.angles.b, 'deg', precision, false).text} · ${formatAngle(geometry.angles.c, 'deg', precision, false).text}`} />
        <MetricLine label="Angle sum" value={formatAngle(geometry.angles.a + geometry.angles.b + geometry.angles.c, 'deg', precision, false).text} />
        <MetricLine label="Perimeter" value={formatLength(geometry.perimeter, precision, doc.settings.preferExact).text} />
        <MetricLine label="Area" value={formatDecimal(geometry.area, precision)} />
      </div>

      {!geometry.valid ? (
        <p className="form-error" role="alert">{geometry.reason}</p>
      ) : null}

      <div className="geometry-explorer__checks">
        <div className="geometry-check">
          <span>Angle sum is 180°</span>
          <Badge tone={Math.abs(geometry.angles.a + geometry.angles.b + geometry.angles.c - Math.PI) < 1e-6 ? 'success' : 'danger'}>
            {formatAngle(geometry.angles.a + geometry.angles.b + geometry.angles.c, 'deg', 2, false).text}
          </Badge>
        </div>
        <div className="geometry-check">
          <span>Triangle inequality</span>
          <Badge
            tone={
              geometry.sides.a + geometry.sides.b > geometry.sides.c &&
              geometry.sides.b + geometry.sides.c > geometry.sides.a &&
              geometry.sides.c + geometry.sides.a > geometry.sides.b
                ? 'success'
                : 'danger'
            }
          >
            holds
          </Badge>
        </div>
        {medianRatio ? (
          <div className="geometry-check">
            <span>Centroid divides each median 2 : 1</span>
            <Badge tone={medianRatio.every((ratio) => Math.abs(ratio - 2) < 1e-3) ? 'success' : 'outline'}>
              {medianRatio.map((ratio) => ratio.toFixed(2)).join(' , ')}
            </Badge>
          </div>
        ) : null}
        {eulerCollinear !== null ? (
          <div className="geometry-check">
            <span>O, G and H are collinear (Euler line)</span>
            <Badge tone={eulerCollinear ? 'success' : 'outline'}>{eulerCollinear ? 'yes' : 'not yet'}</Badge>
          </div>
        ) : null}
      </div>

      <h3 className="geometry-explorer__subhead">Centres</h3>
      <div className="geometry-centre-list">
        {CENTRE_ACTIONS.map((action) => {
          const result = geometry.centres[action.id];
          return (
            <div className="geometry-centre-row" key={action.id}>
              <div>
                <strong>{action.label}</strong>
                {result.point ? (
                  <p className="small tabular">{formatPoint(result.point, precision)}</p>
                ) : (
                  <p className="small muted">{result.reason}</p>
                )}
              </div>
              <Button size="sm" variant="ghost" disabled={!result.point} onClick={() => onAddCentre(action.id)}>
                Place
              </Button>
            </div>
          );
        })}
      </div>

      <h3 className="geometry-explorer__subhead">Construct on the board</h3>
      <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
        <Button size="sm" onClick={() => onAddLine('altitude')}>Altitude from A</Button>
        <Button size="sm" onClick={() => onAddLine('median')}>Median from A</Button>
        <Button size="sm" onClick={() => onAddLine('angleBisector')}>Bisector of ∠A</Button>
        <Button size="sm" onClick={() => onAddLine('perpendicularBisector')}>Perp. bisector of BC</Button>
        <Button size="sm" onClick={onAddCircumcircle} disabled={!geometry.circumcircle}>Circumcircle</Button>
        <Button size="sm" onClick={onAddIncircle} disabled={!geometry.centres.incentre.circle}>Incircle</Button>
      </div>
      <p className="tiny muted">
        A centre is offered only when its construction is defined. In an obtuse triangle the circumcentre and
        orthocentre lie outside the triangle; in a right triangle the orthocentre is the right-angled vertex.
      </p>
    </div>
  );
}
