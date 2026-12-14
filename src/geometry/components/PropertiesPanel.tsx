import { useEffect, useState } from 'react';
import { ANGLE_TYPE_LABEL, classifyAngle } from '../engine/angles';
import { circleArea, circumference } from '../engine/circles';
import { formatAngle, formatArea, formatDecimal, formatLength, formatSlope, formatPoint } from '../engine/format';
import { lineEquation, slope as lineSlope } from '../engine/lines';
import { area, centroid, interiorAngleList, perimeter, sideLengths } from '../engine/polygon-helpers';
import { Scene } from '../model/evaluate';
import {
  BoardSettings,
  ConstraintDraft,
  GeometryDocument,
  GeometryObject,
  PaletteId,
} from '../model/types';
import { Badge, Button, NumberField, SelectField, SliderField, Toggle, MetricLine } from '../../components/ui';
import { describeConstraint } from '../model/constraints';

const PALETTE_OPTIONS = [
  { value: 'ink', label: 'Ink' },
  { value: 'graphite', label: 'Graphite' },
  { value: 'slate', label: 'Slate' },
  { value: 'steel', label: 'Steel' },
  { value: 'accent', label: 'Accent' },
  { value: 'muted', label: 'Muted' },
];

function LabelEditor({ object, onRename }: { object: GeometryObject; onRename: (label: string) => { error?: string } }) {
  const [value, setValue] = useState(object.label);
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    setValue(object.label);
    setError(undefined);
  }, [object.id, object.label]);

  const commit = () => {
    if (value.trim() === object.label) {
      setError(undefined);
      return;
    }
    const result = onRename(value);
    if (result.error) setError(result.error);
    else setError(undefined);
  };

  return (
    <div className="field">
      <label htmlFor="geometry-label-input">Name</label>
      <input
        id="geometry-label-input"
        className={`input ${error ? 'invalid' : ''}`.trim()}
        value={value}
        maxLength={12}
        onChange={(event) => setValue(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            commit();
          }
        }}
        aria-invalid={Boolean(error)}
      />
      {error ? <span className="form-error" role="alert">{error}</span> : null}
    </div>
  );
}

function Section({ title, children, open = true }: { title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details className="geometry-section" open={open}>
      <summary>{title}</summary>
      <div className="geometry-section__body">{children}</div>
    </details>
  );
}

export interface PropertiesPanelProps {
  doc: GeometryDocument;
  scene: Scene;
  selection: string[];
  onRename: (id: string, label: string) => { error?: string };
  onUpdate: (id: string, changes: Partial<Pick<GeometryObject, 'visible' | 'locked' | 'style' | 'groupId'>>) => void;
  onMovePoint: (id: string, x: number, y: number) => void;
  onSetRadius: (id: string, radius: number) => void;
  onSetFixed: (id: string, fixed: boolean) => void;
  onAddConstraint: (constraint: ConstraintDraft) => void;
  onRemoveConstraint: (id: string) => void;
  onSettings: (changes: Partial<BoardSettings>) => void;
  onMeasure: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onGroup: () => void;
  onClearSelection: () => void;
}

export function PropertiesPanel({
  doc,
  scene,
  selection,
  onRename,
  onUpdate,
  onMovePoint,
  onSetRadius,
  onSetFixed,
  onAddConstraint,
  onRemoveConstraint,
  onSettings,
  onMeasure,
  onDuplicate,
  onDelete,
  onGroup,
  onClearSelection,
}: PropertiesPanelProps) {
  const { settings } = doc;
  const objects = selection
    .map((id) => doc.objects.find((object) => object.id === id))
    .filter((object): object is GeometryObject => Boolean(object));
  const single = objects.length === 1 ? objects[0] : null;
  const selectedSegments = objects.filter((object) => object.kind === 'segment');
  const selectedLinear = objects.filter(
    (object) => object.kind === 'line' || object.kind === 'segment' || object.kind === 'ray' || object.kind === 'vector',
  );
  const selectedCircles = objects.filter((object) => object.kind === 'circle');
  const selectedPoints = objects.filter((object) => object.kind === 'point');
  const selectedAngles = objects.filter((object) => object.kind === 'angle');

  const constraintOptions: Array<{ label: string; apply: () => void }> = [];
  if (single?.kind === 'segment') {
    const extent = scene.linear.get(single.id);
    if (extent) {
      const length = Math.hypot(extent.b.x - extent.a.x, extent.b.y - extent.a.y);
      constraintOptions.push({
        label: `Fix length at ${formatDecimal(length, 2)}`,
        apply: () => onAddConstraint({ kind: 'fixedLength', segment: single.id, length }),
      });
    }
  }
  if (selectedLinear.length === 2) {
    constraintOptions.push({
      label: 'Make parallel',
      apply: () => onAddConstraint({ kind: 'parallel', first: selectedLinear[0].id, second: selectedLinear[1].id }),
    });
    constraintOptions.push({
      label: 'Make perpendicular',
      apply: () => onAddConstraint({ kind: 'perpendicular', first: selectedLinear[0].id, second: selectedLinear[1].id }),
    });
  }
  if (selectedSegments.length === 2) {
    constraintOptions.push({
      label: 'Make the two lengths equal',
      apply: () => onAddConstraint({ kind: 'equalLength', first: selectedSegments[0].id, second: selectedSegments[1].id }),
    });
  }
  if (selectedAngles.length === 2) {
    constraintOptions.push({
      label: 'Make the two angles equal',
      apply: () => onAddConstraint({ kind: 'equalAngle', first: selectedAngles[0].id, second: selectedAngles[1].id }),
    });
  }
  if (selectedCircles.length === 1) {
    const circle = scene.circles.get(selectedCircles[0].id);
    if (circle) {
      constraintOptions.push({
        label: `Fix radius at ${formatDecimal(circle.radius, 2)}`,
        apply: () => onAddConstraint({ kind: 'fixedRadius', circle: selectedCircles[0].id, radius: circle.radius }),
      });
    }
  }
  if (selectedPoints.length === 1 && objects.length === 1) {
    constraintOptions.push({
      label: 'Fix this point in place',
      apply: () => onAddConstraint({ kind: 'fixedPoint', point: selectedPoints[0].id }),
    });
  }
  if (selectedPoints.length === 1 && objects.length === 2) {
    const host = objects.find((object) => object.id !== selectedPoints[0].id);
    if (host) {
      constraintOptions.push({
        label: `Keep the point on ${host.label}`,
        apply: () => onAddConstraint({ kind: 'pointOn', point: selectedPoints[0].id, object: host.id }),
      });
    }
  }

  return (
    <aside className="geometry-properties" aria-label="Properties">
      <div className="geometry-panel-head">
        <h2>Properties</h2>
        {selection.length ? (
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClearSelection}>
            Clear
          </button>
        ) : null}
      </div>

      {!selection.length ? (
        <p className="small muted geometry-empty-note">
          Select a point, line, circle or polygon to inspect it. Every measurement below is recomputed from the
          construction, not stored as a number.
        </p>
      ) : null}

      {objects.length > 1 ? (
        <div className="geometry-selection-summary">
          <Badge tone="outline">{objects.length} selected</Badge>
          <div className="row" style={{ gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
            <Button size="sm" onClick={onDuplicate}>Duplicate</Button>
            <Button size="sm" onClick={onGroup}>Group</Button>
            <Button size="sm" onClick={onMeasure}>Measure</Button>
            <Button size="sm" variant="danger" onClick={onDelete}>Delete</Button>
          </div>
        </div>
      ) : null}

      {single ? (
        <>
          <div className="geometry-object-head">
            <div>
              <div className="eyebrow">{single.kind}</div>
              <strong className="geometry-object-label">{single.label}</strong>
            </div>
            <Badge tone={single.visible ? 'outline' : 'danger'}>{single.visible ? 'Visible' : 'Hidden'}</Badge>
          </div>

          <LabelEditor object={single} onRename={(label) => onRename(single.id, label)} />

          <div className="geometry-toggle-row">
            <Toggle
              label="Visible"
              checked={single.visible}
              onChange={(visible) => onUpdate(single.id, { visible })}
            />
            <Toggle
              label="Locked"
              checked={single.locked}
              onChange={(locked) => onUpdate(single.id, { locked })}
            />
            <Toggle
              label="Show label"
              checked={single.style.showLabel}
              onChange={(showLabel) => onUpdate(single.id, { style: { ...single.style, showLabel } })}
            />
          </div>

          <div className="geometry-style-row">
            <SelectField
              label="Colour"
              value={single.style.color}
              onChange={(value) => onUpdate(single.id, { style: { ...single.style, color: value as PaletteId } })}
              options={PALETTE_OPTIONS}
            />
            <SliderField
              label="Line weight"
              value={single.style.lineWidth}
              min={0.8}
              max={4}
              step={0.2}
              display={`${single.style.lineWidth.toFixed(1)} px`}
              onChange={(lineWidth) => onUpdate(single.id, { style: { ...single.style, lineWidth } })}
            />
            <Toggle
              label="Dashed"
              checked={single.style.dashed}
              onChange={(dashed) => onUpdate(single.id, { style: { ...single.style, dashed } })}
            />
            {single.kind === 'polygon' || single.kind === 'angle' || single.kind === 'circle' ? (
              <SliderField
                label="Fill"
                value={Math.round(single.style.fill * 100)}
                min={0}
                max={60}
                step={2}
                display={`${Math.round(single.style.fill * 100)}%`}
                onChange={(value) => onUpdate(single.id, { style: { ...single.style, fill: value / 100 } })}
              />
            ) : null}
          </div>

          <ObjectDetails
            doc={doc}
            scene={scene}
            object={single}
            onMovePoint={onMovePoint}
            onSetRadius={onSetRadius}
            onSetFixed={onSetFixed}
          />
        </>
      ) : null}

      {constraintOptions.length ? (
        <Section title="Constrain">
          <p className="small muted">A constraint is preserved when you drag a point. If it cannot be satisfied, the board says so instead of breaking it.</p>
          <div className="geometry-constraint-actions">
            {constraintOptions.map((option) => (
              <Button key={option.label} size="sm" onClick={option.apply}>{option.label}</Button>
            ))}
          </div>
        </Section>
      ) : null}

      <Section title={`Constraints (${doc.constraints.length})`} open={doc.constraints.length > 0}>
        {doc.constraints.length === 0 ? (
          <p className="small muted">No constraints yet.</p>
        ) : (
          <ul className="geometry-constraint-list">
            {doc.constraints.map((constraint) => (
              <li key={constraint.id}>
                <span className="small">{describeConstraint(constraint, { doc, history: [], labelCounters: {} }, (value) => formatDecimal(value, settings.precision))}</span>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Remove constraint"
                  onClick={() => onRemoveConstraint(constraint.id)}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Board">
        <Toggle label="Grid" checked={settings.showGrid} onChange={(showGrid) => onSettings({ showGrid })} />
        <Toggle label="Axes" checked={settings.showAxes} onChange={(showAxes) => onSettings({ showAxes })} />
        <Toggle label="Origin marker" checked={settings.showOrigin} onChange={(showOrigin) => onSettings({ showOrigin })} />
        <Toggle label="Snap to grid" checked={settings.snapToGrid} onChange={(snapToGrid) => onSettings({ snapToGrid })} />
        <Toggle label="Snap to points and objects" checked={settings.snapToPoints} onChange={(snapToPoints) => onSettings({ snapToPoints })} />
        <Toggle label="Labels" checked={settings.showLabels} onChange={(showLabels) => onSettings({ showLabels })} />
        <NumberField
          label="Grid spacing"
          value={settings.gridSize}
          min={0.05}
          max={50}
          step={0.5}
          onChange={(value) => {
            const parsed = Number(value);
            if (Number.isFinite(parsed) && parsed > 0) onSettings({ gridSize: parsed });
          }}
          unit="units"
        />
        <SelectField
          label="Precision"
          value={String(settings.precision)}
          onChange={(value) => onSettings({ precision: Number(value) as BoardSettings['precision'] })}
          options={[0, 1, 2, 3, 4, 5].map((value) => ({ value: String(value), label: `${value} decimal places` }))}
        />
        <SelectField
          label="Angle display"
          value={settings.angleMode}
          onChange={(value) => onSettings({ angleMode: value === 'rad' ? 'rad' : 'deg' })}
          options={[{ value: 'deg', label: 'Degrees' }, { value: 'rad', label: 'Radians' }]}
        />
        <Toggle
          label="Prefer exact values"
          description="Show fractions and surds when they are exact, and mark decimals as approximate."
          checked={settings.preferExact}
          onChange={(preferExact) => onSettings({ preferExact })}
        />
      </Section>
    </aside>
  );
}

function ObjectDetails({
  doc,
  scene,
  object,
  onMovePoint,
  onSetRadius,
  onSetFixed,
}: {
  doc: GeometryDocument;
  scene: Scene;
  object: GeometryObject;
  onMovePoint: (id: string, x: number, y: number) => void;
  onSetRadius: (id: string, radius: number) => void;
  onSetFixed: (id: string, fixed: boolean) => void;
}) {
  const { settings } = doc;
  const precision = settings.precision;

  if (object.kind === 'point') {
    const point = scene.points.get(object.id);
    const error = scene.errors.get(object.id);
    return (
      <Section title="Point">
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        {point ? (
          <>
            <MetricLine label="Position" value={formatPoint(point, precision)} />
            <MetricLine label="Type" value={object.def.type === 'free' ? 'Free point' : object.def.type === 'on' ? 'Point on object' : object.def.type === 'midpoint' ? 'Midpoint' : object.def.type === 'intersection' ? 'Intersection' : object.def.type === 'image' ? 'Transformed image' : 'Centre'} />
            {object.def.type === 'free' ? (
              <div className="geometry-coord-row">
                <NumberField
                  label="x"
                  value={Number(formatDecimal(point.x, 4).replace('−', '-'))}
                  step={0.1}
                  onChange={(value) => {
                    const parsed = Number(value);
                    if (Number.isFinite(parsed)) onMovePoint(object.id, parsed, point.y);
                  }}
                />
                <NumberField
                  label="y"
                  value={Number(formatDecimal(point.y, 4).replace('−', '-'))}
                  step={0.1}
                  onChange={(value) => {
                    const parsed = Number(value);
                    if (Number.isFinite(parsed)) onMovePoint(object.id, point.x, parsed);
                  }}
                />
              </div>
            ) : null}
            {object.def.type === 'free' ? (
              <Toggle label="Fix in place" checked={object.fixed} onChange={(fixed) => onSetFixed(object.id, fixed)} />
            ) : null}
          </>
        ) : null}
      </Section>
    );
  }

  if (object.kind === 'line' || object.kind === 'segment' || object.kind === 'ray' || object.kind === 'vector') {
    const line = scene.lines.get(object.id);
    const extent = scene.linear.get(object.id);
    const finite = object.kind !== 'line' && extent;
    return (
      <Section title="Line">
        {line ? (
          <>
            {finite ? (
              <MetricLine
                label="Length"
                value={formatLength(Math.hypot(extent.b.x - extent.a.x, extent.b.y - extent.a.y), precision, settings.preferExact).text}
              />
            ) : (
              <MetricLine label="Length" value="infinite" />
            )}
            <MetricLine label="Slope" value={formatSlope(lineSlope(line), precision)} />
            <MetricLine label="Equation" value={lineEquation(line, (value) => formatDecimal(value, Math.min(3, precision) as 0 | 1 | 2 | 3))} />
          </>
        ) : (
          <p className="small muted">This line cannot be constructed from its current parents.</p>
        )}
      </Section>
    );
  }

  if (object.kind === 'circle') {
    const circle = scene.circles.get(object.id);
    if (!circle) return <Section title="Circle"><p className="small muted">This circle cannot be constructed: {scene.errors.get(object.id) ?? 'its parents are missing'}.</p></Section>;
    return (
      <Section title="Circle">
        <MetricLine label="Centre" value={formatPoint(circle.centre, precision)} />
        <MetricLine label="Radius" value={formatLength(circle.radius, precision, settings.preferExact).text} />
        <MetricLine label="Diameter" value={`2 × radius = ${formatLength(circle.radius * 2, precision, settings.preferExact).text}`} />
        <MetricLine label="Circumference" value={`${formatDecimal(circumference(circle.radius), precision)} (2πr)`} />
        <MetricLine label="Area" value={`${formatDecimal(circleArea(circle.radius), precision)} (πr²)`} />
        {object.def.type === 'centreRadius' ? (
          <NumberField
            label="Set radius"
            value={circle.radius}
            min={0.01}
            step={0.1}
            onChange={(value) => {
              const parsed = Number(value);
              if (Number.isFinite(parsed) && parsed > 0) onSetRadius(object.id, parsed);
            }}
          />
        ) : null}
      </Section>
    );
  }

  if (object.kind === 'angle') {
    const angle = scene.angles.get(object.id);
    if (!angle) return <Section title="Angle"><p className="small muted">The rays do not determine an angle.</p></Section>;
    return (
      <Section title="Angle">
        <MetricLine label="Degrees" value={formatAngle(angle.value, 'deg', precision, settings.preferExact).text} />
        <MetricLine label="Radians" value={formatAngle(angle.value, 'rad', precision, settings.preferExact).text} />
        <MetricLine label="Decimal degrees" value={`${formatDecimal((angle.value * 180) / Math.PI, precision)}°`} />
        <MetricLine label="Type" value={ANGLE_TYPE_LABEL[classifyAngle(angle.value)]} />
        <MetricLine label="Vertex" value={formatPoint(angle.vertex, precision)} />
      </Section>
    );
  }

  if (object.kind === 'polygon') {
    const vertices = scene.polygons.get(object.id);
    if (!vertices) return <Section title="Polygon"><p className="small muted">This polygon cannot be constructed.</p></Section>;
    const sides = sideLengths(vertices);
    const angles = interiorAngleList(vertices);
    const centre = centroid(vertices);
    const radius = vertices[0] ? Math.hypot(vertices[0].x - centre.x, vertices[0].y - centre.y) : 0;
    void radius;
    return (
      <Section title="Polygon">
        <MetricLine label="Vertices" value={vertices.length} />
        <MetricLine label="Perimeter" value={formatLength(perimeter(vertices), precision, settings.preferExact).text} />
        <MetricLine label="Area" value={formatArea(area(vertices), precision, settings.preferExact).text} />
        <MetricLine label="Centroid" value={formatPoint(centre, precision)} />
        <div className="geometry-table">
          <div className="geometry-table__head">
            <span>Side</span><span>Length</span><span>Interior angle</span>
          </div>
          {vertices.map((_, index) => (
            <div key={index} className="geometry-table__row">
              <span>{index + 1}</span>
              <span>{formatDecimal(sides[index] ?? 0, precision)}</span>
              <span>{formatAngle(angles[index] ?? 0, 'deg', precision, false).text}</span>
            </div>
          ))}
        </div>
      </Section>
    );
  }

  if (object.kind === 'arc') {
    const arc = scene.arcs.get(object.id);
    if (!arc) return <Section title="Arc"><p className="small muted">This arc cannot be constructed.</p></Section>;
    return (
      <Section title="Arc">
        <MetricLine label="Radius" value={formatLength(arc.radius, precision, settings.preferExact).text} />
        <MetricLine label="Central angle" value={formatAngle(Math.abs(arc.sweep), 'deg', precision, settings.preferExact).text} />
        <MetricLine label="Arc length" value={formatDecimal(Math.abs(arc.sweep) * arc.radius, precision)} />
        <MetricLine label="Centre" value={formatPoint(arc.centre, precision)} />
      </Section>
    );
  }

  if (object.kind === 'measure') {
    const display = scene.measures.get(object.id);
    return (
      <Section title="Measurement">
        {display ? (
          <>
            <MetricLine label="Value" value={`${display.text}${display.exact ? '' : ' (approximate)'}`} />
            <MetricLine label="Kind" value={object.def.type} />
          </>
        ) : (
          <p className="small muted">This measurement cannot be computed.</p>
        )}
      </Section>
    );
  }

  return (
    <Section title="Object">
      <MetricLine label="Kind" value={object.kind} />
    </Section>
  );
}
