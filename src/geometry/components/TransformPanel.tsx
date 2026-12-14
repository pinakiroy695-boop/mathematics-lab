import { useState } from 'react';
import { formatDecimal } from '../engine/format';
import { Badge, Button, NumberField, SelectField, SliderField } from '../../components/ui';

export interface TransformRequest {
  kind: 'translate' | 'rotate' | 'reflect' | 'dilate';
  dx: number;
  dy: number;
  angleDegrees: number;
  factor: number;
  reflect: 'x' | 'y' | 'selected';
}

export function TransformPanel({
  selectionCount,
  hasReflectionLine,
  onApply,
  message,
}: {
  selectionCount: number;
  hasReflectionLine: boolean;
  onApply: (request: TransformRequest) => void;
  message?: string;
}) {
  const [kind, setKind] = useState<TransformRequest['kind']>('translate');
  const [dx, setDx] = useState(2);
  const [dy, setDy] = useState(1);
  const [angle, setAngle] = useState(90);
  const [factor, setFactor] = useState(1.5);
  const [reflect, setReflect] = useState<TransformRequest['reflect']>('x');

  return (
    <div className="geometry-transforms">
      <div className="geometry-panel-head">
        <h2>Transformations</h2>
        <Badge tone="outline">{selectionCount} selected</Badge>
      </div>
      <p className="small muted">
        The image is linked to the original: move the original and its image moves with it, exactly. Congruent images
        keep every distance; a dilation scales them by the factor.
      </p>

      <SelectField
        label="Transformation"
        value={kind}
        onChange={(value) => setKind(value as TransformRequest['kind'])}
        options={[
          { value: 'translate', label: 'Translation' },
          { value: 'rotate', label: 'Rotation' },
          { value: 'reflect', label: 'Reflection' },
          { value: 'dilate', label: 'Dilation' },
        ]}
      />

      {kind === 'translate' ? (
        <div className="geometry-coord-row">
          <NumberField label="Horizontal (x)" value={dx} step={0.5} onChange={(value) => setDx(Number(value) || 0)} />
          <NumberField label="Vertical (y)" value={dy} step={0.5} onChange={(value) => setDy(Number(value) || 0)} />
        </div>
      ) : null}

      {kind === 'rotate' ? (
        <>
          <SliderField label="Angle" value={angle} min={-360} max={360} step={5} display={`${formatDecimal(angle, 0)}°`} onChange={setAngle} />
          <p className="tiny muted">Rotates anticlockwise about the first selected point, or the origin if no point is selected.</p>
        </>
      ) : null}

      {kind === 'reflect' ? (
        <SelectField
          label="Mirror"
          value={reflect}
          onChange={(value) => setReflect(value as TransformRequest['reflect'])}
          options={[
            { value: 'x', label: 'x-axis' },
            { value: 'y', label: 'y-axis' },
            { value: 'selected', label: hasReflectionLine ? 'Selected line' : 'Selected line (select a line)' },
          ]}
        />
      ) : null}

      {kind === 'dilate' ? (
        <>
          <SliderField label="Scale factor" value={factor} min={0.1} max={4} step={0.1} display={`${factor.toFixed(1)} ×`} onChange={setFactor} />
          <p className="tiny muted">Enlarges about the first selected point, or the origin. A factor below 1 reduces.</p>
        </>
      ) : null}

      <Button
        variant="primary"
        size="sm"
        disabled={selectionCount === 0}
        onClick={() => onApply({ kind, dx, dy, angleDegrees: angle, factor, reflect })}
      >
        Apply to selection
      </Button>
      {message ? <p className="small muted" role="status">{message}</p> : null}
      <p className="tiny muted">
        Selecting a polygon transforms the polygon; selecting its vertices transforms the points. Either way the image
        is a derived object with its own name, so both figures can be compared together.
      </p>
    </div>
  );
}
