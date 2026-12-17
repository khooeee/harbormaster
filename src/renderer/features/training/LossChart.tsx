import { useState, type PointerEvent } from 'react';
import { lossAt } from '../../../shared/lossAt';
import type { LossPoint } from '../../../shared/lossPoint';
import { niceTicks } from '../../../shared/niceTicks';
import { useElementWidth } from '../../useElementWidth';

const HEIGHT = 220;
const MARGIN = { top: 12, right: 16, bottom: 24, left: 40 };
const TOOLTIP_WIDTH = 190;

/** Both series over the training, with the values under the pointer. Loss and reward share the chart. */
export function LossChart({
  train, heldBack, steps, heading = 'Loss', blurb = 'How far off the model still is. Lower is better.',
  trainName = 'Training tasks', heldName = 'Held-back tasks',
}: {
  train: LossPoint[];
  heldBack: LossPoint[];
  steps: number;
  heading?: string;
  blurb?: string;
  trainName?: string;
  heldName?: string;
}) {
  const { ref, width } = useElementWidth<HTMLDivElement>();
  const [hovered, setHovered] = useState<number | null>(null);
  const series = [
    { name: trainName, className: 'series-train', points: train },
    { name: heldName, className: 'series-held-back', points: heldBack },
  ];
  const measured = [...new Set([...train, ...heldBack].map((point) => point.step))].sort((a, b) => a - b);
  const yTicks = niceTicks(Math.max(...[...train, ...heldBack].map((point) => point.loss)), 4);
  const right = Math.max(MARGIN.left + 1, width - MARGIN.right);
  const bottom = HEIGHT - MARGIN.bottom;
  const x = (step: number) => MARGIN.left + (step / steps) * (right - MARGIN.left);
  const y = (loss: number) => bottom - (loss / yTicks[yTicks.length - 1]) * (bottom - MARGIN.top);

  const hover = (event: PointerEvent<SVGSVGElement>) => {
    const pointer = event.clientX - event.currentTarget.getBoundingClientRect().left;
    setHovered(measured.reduce((best, step) => (Math.abs(x(step) - pointer) < Math.abs(x(best) - pointer) ? step : best), measured[0]));
  };

  return (
    <figure className="loss-chart">
      <figcaption>
        <strong>{heading}</strong>
        <span className="muted">{blurb}</span>
        <span className="loss-legend">
          {series.map((line) => <span key={line.name}><i className={`line-key ${line.className}`} />{line.name}</span>)}
        </span>
      </figcaption>
      <div className="loss-plot" ref={ref}>
        {width > 0 && (
          <svg width={width} height={HEIGHT} role="img" aria-label={`${heading} by training step`} onPointerMove={hover} onPointerLeave={() => setHovered(null)}>
            {yTicks.map((tick) => (
              <g key={tick}>
                <line className="grid" x1={MARGIN.left} x2={right} y1={y(tick)} y2={y(tick)} />
                <text x={MARGIN.left - 8} y={y(tick)} dy="0.32em" textAnchor="end">{tick}</text>
              </g>
            ))}
            {niceTicks(steps, 5).filter((tick) => tick <= steps).map((tick) => (
              <text key={tick} x={x(tick)} y={HEIGHT - 6} textAnchor="middle">{tick.toLocaleString()}</text>
            ))}
            {hovered != null && <line className="crosshair" x1={x(hovered)} x2={x(hovered)} y1={MARGIN.top} y2={bottom} />}
            {series.map(({ name, className, points }) => {
              const last = points.at(-1);
              return (
                <g key={name} className={className}>
                  <polyline points={points.map((point) => `${x(point.step)},${y(point.loss)}`).join(' ')} />
                  {last && <circle cx={x(last.step)} cy={y(last.loss)} r={4} />}
                </g>
              );
            })}
          </svg>
        )}
        {hovered != null && (
          <div className="loss-tooltip" style={{ width: TOOLTIP_WIDTH, left: Math.min(x(hovered) + 10, Math.max(0, width - TOOLTIP_WIDTH)) }}>
            <span className="muted">Step {hovered.toLocaleString()}</span>
            {series.map((line) => (
              <span key={line.name}><i className={`line-key ${line.className}`} /><strong>{lossAt(line.points, hovered)?.toFixed(3) ?? '—'}</strong> {line.name}</span>
            ))}
          </div>
        )}
      </div>
      <details>
        <summary>Show as a table</summary>
        <div className="loss-table">
          <table>
            <thead><tr><th>Step</th>{series.map((line) => <th key={line.name}>{line.name}</th>)}</tr></thead>
            <tbody>
              {measured.map((step) => (
                <tr key={step}>
                  <td>{step.toLocaleString()}</td>
                  {series.map((line) => <td key={line.name}>{line.points.find((point) => point.step === step)?.loss.toFixed(3) ?? ''}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
