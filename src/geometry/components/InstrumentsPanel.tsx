import { useMemo, useState } from 'react';
import { angleAt } from '../engine/angles';
import { formatAngle, formatDecimal, formatLength } from '../engine/format';
import { distance, Vec } from '../engine/vec';
import { Scene } from '../model/evaluate';
import { GeometryDocument, GeometryObject } from '../model/types';
import { Button, Badge, NumberField } from '../../components/ui';

export type InstrumentAction =
  | { kind: 'ruler-segment'; a: string; b: string }
  | { kind: 'compass-circle'; centre: string; from: string; to: string }
  | { kind: 'construct-angle'; vertex: string; through: string; degrees: number }
  | { kind: 'perpendicular'; point: string; line: string }
  | { kind: 'parallel'; point: string; line: string }
  | { kind: 'ray-angle'; vertex: string; through: string; degrees: number };

type OverlayKind = 'ruler' | 'protractor' | null;

function selectedPoints(doc: GeometryDocument, selection: string[]): GeometryObject[] {
  return selection
    .map((id) => doc.objects.find((object) => object.id === id))
    .filter((object): object is GeometryObject => Boolean(object))
    .filter((object) => object.kind === 'point');
}

function selectedLine(doc: GeometryDocument, selection: string[]): GeometryObject | undefined {
  return selection
    .map((id) => doc.objects.find((object) => object.id === id))
    .find((object) => object && (object.kind === 'line' || object.kind === 'segment' || object.kind === 'ray' || object.kind === 'vector'));
}

export function InstrumentsPanel({
  doc,
  scene,
  selection,
  overlay,
  onOverlay,
  onAction,
}: {
  doc: GeometryDocument;
  scene: Scene;
  selection: string[];
  overlay: OverlayKind;
  onOverlay: (kind: OverlayKind) => void;
  onAction: (action: InstrumentAction) => void;
}) {
  const [angleDegrees, setAngleDegrees] = useState(60);
  const points = selectedPoints(doc, selection);
  const line = selectedLine(doc, selection);
  const point = points[0];
  const coordinates: Vec[] = useMemo(
    () => points.map((entry) => scene.points.get(entry.id)).filter((entry): entry is Vec => Boolean(entry)),
    [points, scene],
  );

  const rulerLength = coordinates.length === 2 ? distance(coordinates[0], coordinates[1]) : null;
  const compassRadius = coordinates.length === 3 ? distance(coordinates[1], coordinates[2]) : null;
  const measuredAngle = coordinates.length === 3 ? angleAt(coordinates[1], coordinates[0], coordinates[2]) : null;
  const circleObject = selection
    .map((id) => doc.objects.find((object) => object.id === id))
    .find((object) => object?.kind === 'circle');
  const circle = circleObject ? scene.circles.get(circleObject.id) : undefined;

  return (
    <div className="geometry-instruments">
      <div className="geometry-panel-head">
        <h2>Instruments</h2>
        <span className="small muted">Real operations</span>
      </div>

      <div className="geometry-instrument">
        <div className="geometry-instrument__head">
          <strong>Ruler</strong>
          <Badge tone="outline">measure · draw</Badge>
        </div>
        <p className="small muted">Measures the distance between two selected points and draws the segment between them.</p>
        <div className="geometry-instrument__readout">
          {rulerLength !== null ? formatLength(rulerLength, doc.settings.precision, doc.settings.preferExact).text : 'Select two points'}
        </div>
        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
          <Button
            size="sm"
            disabled={points.length !== 2}
            onClick={() => onAction({ kind: 'ruler-segment', a: points[0].id, b: points[1].id })}
          >
            Draw segment
          </Button>
          <Button size="sm" variant="ghost" onClick={() => onOverlay(overlay === 'ruler' ? null : 'ruler')}>
            {overlay === 'ruler' ? 'Hide ruler' : 'Show ruler'}
          </Button>
        </div>
      </div>

      <div className="geometry-instrument">
        <div className="geometry-instrument__head">
          <strong>Compass</strong>
          <Badge tone="outline">transfer distance</Badge>
        </div>
        <p className="small muted">Select a centre, then two points: the circle takes the distance between them as its radius and keeps it when they move.</p>
        <div className="geometry-instrument__readout">
          {compassRadius !== null ? formatLength(compassRadius, doc.settings.precision, doc.settings.preferExact).text : 'Select three points'}
        </div>
        <Button
          size="sm"
          disabled={points.length !== 3}
          onClick={() => onAction({ kind: 'compass-circle', centre: points[0].id, from: points[1].id, to: points[2].id })}
        >
          Construct compass circle
        </Button>
      </div>

      <div className="geometry-instrument">
        <div className="geometry-instrument__head">
          <strong>Protractor</strong>
          <Badge tone="outline">measure · construct</Badge>
        </div>
        <p className="small muted">Select a point on one arm, the vertex, then a point on the other arm to read the angle. Or construct a chosen angle from a ray.</p>
        <div className="geometry-instrument__readout">
          {measuredAngle !== null ? formatAngle(measuredAngle, 'deg', doc.settings.precision, doc.settings.preferExact).text : 'Select three points'}
        </div>
        <NumberField
          label="Angle to construct"
          value={angleDegrees}
          min={1}
          max={179}
          step={1}
          unit="°"
          onChange={(value) => {
            const parsed = Number(value);
            if (Number.isFinite(parsed) && parsed > 0 && parsed < 180) setAngleDegrees(parsed);
          }}
        />
        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
          <Button
            size="sm"
            disabled={points.length < 2}
            onClick={() =>
              onAction({ kind: 'construct-angle', vertex: points[0].id, through: points[1].id, degrees: angleDegrees })
            }
          >
            Mark {formatDecimal(angleDegrees, 0)}° angle
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={points.length < 2}
            onClick={() => onAction({ kind: 'ray-angle', vertex: points[0].id, through: points[1].id, degrees: angleDegrees })}
          >
            Draw ray
          </Button>
          <Button size="sm" variant="ghost" onClick={() => onOverlay(overlay === 'protractor' ? null : 'protractor')}>
            {overlay === 'protractor' ? 'Hide protractor' : 'Show protractor'}
          </Button>
        </div>
      </div>

      <div className="geometry-instrument">
        <div className="geometry-instrument__head">
          <strong>Set square</strong>
          <Badge tone="outline">right angles</Badge>
        </div>
        <p className="small muted">Select a point and a line to construct a right angle or a parallel. Both are exact constructions, not a visual guide.</p>
        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
          <Button
            size="sm"
            disabled={!point || !line}
            onClick={() => onAction({ kind: 'perpendicular', point: point.id, line: line!.id })}
          >
            Perpendicular
          </Button>
          <Button
            size="sm"
            disabled={!point || !line}
            onClick={() => onAction({ kind: 'parallel', point: point.id, line: line!.id })}
          >
            Parallel
          </Button>
        </div>
        <p className="tiny muted">
          {circle ? `Selected circle radius: ${formatDecimal(circle.radius, doc.settings.precision)}` : 'Select a point plus a line for the set-square constructions.'}
        </p>
      </div>

      <p className="tiny muted">
        The ruler and protractor overlays are draggable on the canvas: drag either end to reposition or rotate the
        instrument. They measure in plane units, so a zoom changes their apparent size but not the reading.
      </p>
    </div>
  );
}
