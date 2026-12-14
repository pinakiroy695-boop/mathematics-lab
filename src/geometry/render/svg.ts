/**
 * SVG export.
 *
 * The exporter consumes exactly the same SceneModel as the live canvas, so an
 * exported figure is the construction the student sees — vector, scalable and
 * with its labels — not a screenshot.
 */

import { SceneModel, ThemeColors, ViewportSize } from './view';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function number(value: number): string {
  return Number.isFinite(value) ? value.toFixed(2) : '0';
}

export function sceneToSvg(model: SceneModel, size: ViewportSize, colors: ThemeColors): string {
  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="${size.height}" viewBox="0 0 ${size.width} ${size.height}" role="img" aria-label="Geometry construction">`,
  );
  parts.push(`<rect width="${size.width}" height="${size.height}" fill="${colors.background}"/>`);

  for (const line of model.grid) {
    parts.push(
      `<line x1="${number(line.a.x)}" y1="${number(line.a.y)}" x2="${number(line.b.x)}" y2="${number(line.b.y)}" stroke="${line.major ? colors.gridMajor : colors.grid}" stroke-width="1"/>`,
    );
  }
  for (const axis of model.axes) {
    parts.push(
      `<line x1="${number(axis.a.x)}" y1="${number(axis.a.y)}" x2="${number(axis.b.x)}" y2="${number(axis.b.y)}" stroke="${colors.axes}" stroke-width="1.2"/>`,
    );
  }
  if (model.origin) {
    parts.push(`<circle cx="${number(model.origin.x)}" cy="${number(model.origin.y)}" r="2.4" fill="${colors.axes}"/>`);
  }

  for (const shape of model.shapes) {
    const dash = shape.dashed ? ' stroke-dasharray="5 4"' : '';
    if (shape.kind === 'circle') {
      const centre = shape.centre ?? { x: 0, y: 0 };
      parts.push(
        `<circle cx="${number(centre.x)}" cy="${number(centre.y)}" r="${number(shape.radius ?? 0)}" fill="${shape.fill ?? 'none'}" fill-opacity="${shape.fillOpacity ?? 0}" stroke="${shape.color}" stroke-width="${number(shape.width)}"${dash}/>`,
      );
      continue;
    }
    if (shape.points.length < 2) continue;
    const path = shape.points.map((point, index) => `${index === 0 ? 'M' : 'L'}${number(point.x)} ${number(point.y)}`).join(' ');
    const closed = shape.closed ? 'Z' : '';
    const fill = shape.fill && shape.closed ? shape.fill : 'none';
    parts.push(
      `<path d="${path}${closed}" fill="${fill}" fill-opacity="${shape.fillOpacity ?? 0}" stroke="${shape.color}" stroke-width="${number(shape.width)}" stroke-linejoin="round" stroke-linecap="round"${dash}/>`,
    );
  }

  for (const point of model.points) {
    parts.push(
      `<circle cx="${number(point.at.x)}" cy="${number(point.at.y)}" r="${number(point.radius)}" fill="${point.filled ? point.color : colors.background}" stroke="${point.color}" stroke-width="1.4"/>`,
    );
  }

  for (const label of model.labels) {
    parts.push(
      `<text x="${number(label.at.x)}" y="${number(label.at.y)}" fill="${label.color}" font-family="Instrument Sans, system-ui, sans-serif" font-size="${label.size}"${label.italic ? ' font-style="italic"' : ''}>${escapeXml(label.text)}</text>`,
    );
  }

  for (const error of model.errors) {
    parts.push(
      `<text x="${number(error.at.x)}" y="${number(error.at.y)}" fill="${colors.muted}" font-family="Instrument Sans, system-ui, sans-serif" font-size="11">${escapeXml(error.text)}</text>`,
    );
  }

  parts.push('</svg>');
  return parts.join('\n');
}

/** SVG is also the print artefact, so the print sheet is derived from it. */
export function printSvgDocument(svg: string, title: string): string {
  return (
    '<!doctype html><html><head><meta charset="utf-8"><title>' +
    escapeXml(title) +
    '</title><style>' +
    'body{margin:0;padding:28px;background:#fff;font-family:system-ui,sans-serif;text-align:center}' +
    'h1{font-size:15px;font-weight:500;margin:0 0 14px;color:#171717}' +
    'img{max-width:100%;height:auto;border:1px solid #e5e5e5}' +
    '@media print{body{padding:0}h1{margin:8px 0}}' +
    '</style></head><body><h1>' +
    escapeXml(title) +
    '</h1><img src="data:image/svg+xml;charset=utf-8,' +
    encodeURIComponent(svg) +
    '" alt="Geometry construction"><script>window.onload=function(){window.print()}<\\/script></body></html>'
  );
}
