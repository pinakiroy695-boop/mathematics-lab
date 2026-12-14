import { useState } from 'react';
import { ParameterUsage, SliderState } from '../types';
import { formatNumber } from '../engine/format';

interface Props {
  parameters: ParameterUsage[];
  getSlider: (name: string) => SliderState;
  onValueChange: (name: string, value: number) => void;
  onTogglePlay: (name: string) => void;
  onConfigChange: (
    name: string,
    patch: Partial<Pick<SliderState, 'min' | 'max' | 'step' | 'speed'>>,
  ) => void;
  onReset: (name: string) => void;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function SlidersPanel({
  parameters,
  getSlider,
  onValueChange,
  onTogglePlay,
  onConfigChange,
  onReset,
}: Props) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  if (parameters.length === 0) {
    return (
      <p className="calc-hint">
        Add an expression with a letter such as <em>a</em> — e.g. <code>y = ax + b</code> — and
        its sliders appear here.
      </p>
    );
  }

  return (
    <div className="calc-sliders">
      {parameters.map((parameter) => {
        const slider = getSlider(parameter.name);
        const open = Boolean(expanded[parameter.name]);
        const range = slider.max - slider.min;
        const fill = range > 0 ? ((slider.value - slider.min) / range) * 100 : 0;
        return (
          <div className="calc-slider" key={parameter.name}>
            <div className="calc-slider__head">
              <div className="calc-slider__name">
                <span className="calc-slider__symbol">{parameter.name}</span>
                <span className="calc-slider__usage">
                  {parameter.constant
                    ? 'defined value'
                    : `${parameter.expressions.length} graph${parameter.expressions.length === 1 ? '' : 's'}`}
                </span>
              </div>
              <div className="calc-slider__actions">
                <button
                  type="button"
                  className="calc-iconbtn"
                  onClick={() => onTogglePlay(parameter.name)}
                  aria-label={slider.playing ? `Pause ${parameter.name}` : `Play ${parameter.name}`}
                  title={slider.playing ? 'Pause animation' : 'Animate this parameter'}
                  aria-pressed={slider.playing}
                >
                  {slider.playing ? '❚❚' : '▶'}
                </button>
                <button
                  type="button"
                  className="calc-iconbtn"
                  onClick={() => setExpanded((current) => ({ ...current, [parameter.name]: !open }))}
                  aria-expanded={open}
                  aria-label={`Settings for ${parameter.name}`}
                  title="Slider settings"
                >
                  ⚙
                </button>
              </div>
            </div>

            <div className="calc-slider__value-row">
              <button
                type="button"
                className="calc-step"
                onClick={() => onValueChange(parameter.name, clamp(slider.value - slider.step, slider.min, slider.max))}
                aria-label={`Decrease ${parameter.name}`}
              >
                −
              </button>
              <input
                className="calc-slider__number"
                type="number"
                value={Number(slider.value.toFixed(8))}
                step={slider.step}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  if (Number.isFinite(value)) onValueChange(parameter.name, clamp(value, slider.min, slider.max));
                }}
                aria-label={`${parameter.name} value`}
              />
              <button
                type="button"
                className="calc-step"
                onClick={() => onValueChange(parameter.name, clamp(slider.value + slider.step, slider.min, slider.max))}
                aria-label={`Increase ${parameter.name}`}
              >
                +
              </button>
            </div>

            <div className="calc-slider__track">
              <input
                type="range"
                min={slider.min}
                max={slider.max}
                step={slider.step}
                value={slider.value}
                style={{ ['--calc-fill' as string]: `${fill}%` }}
                onChange={(event) => onValueChange(parameter.name, Number(event.target.value))}
                aria-label={`${parameter.name} slider`}
              />
            </div>

            {open ? (
              <div className="calc-slider__settings">
                <label>
                  <span>Min</span>
                  <input
                    type="number"
                    value={Number(slider.min.toFixed(8))}
                    onChange={(event) => {
                      const value = Number(event.target.value);
                      if (Number.isFinite(value) && value < slider.max) onConfigChange(parameter.name, { min: value });
                    }}
                  />
                </label>
                <label>
                  <span>Max</span>
                  <input
                    type="number"
                    value={Number(slider.max.toFixed(8))}
                    onChange={(event) => {
                      const value = Number(event.target.value);
                      if (Number.isFinite(value) && value > slider.min) onConfigChange(parameter.name, { max: value });
                    }}
                  />
                </label>
                <label>
                  <span>Step</span>
                  <input
                    type="number"
                    min="0.000001"
                    value={slider.step}
                    onChange={(event) => {
                      const value = Number(event.target.value);
                      if (Number.isFinite(value) && value > 0) onConfigChange(parameter.name, { step: value });
                    }}
                  />
                </label>
                <label>
                  <span>Speed</span>
                  <input
                    type="number"
                    min="0.1"
                    max="5"
                    step="0.1"
                    value={slider.speed}
                    onChange={(event) => {
                      const value = Number(event.target.value);
                      if (Number.isFinite(value)) onConfigChange(parameter.name, { speed: clamp(value, 0.1, 5) });
                    }}
                  />
                </label>
                <button type="button" className="calc-textbtn" onClick={() => onReset(parameter.name)}>
                  Reset parameter
                </button>
                <span className="calc-slider__preview">
                  Current value {formatNumber(slider.value, 6)}
                </span>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
