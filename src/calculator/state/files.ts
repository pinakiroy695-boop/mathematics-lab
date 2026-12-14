import { GraphTable } from '../types';
import { tableToCsv } from '../engine/csv';

export function safeFileName(name: string, extension: string): string {
  const stem = name
    .trim()
    .replace(/[^\w\d\s-]+/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 60);
  return `${stem || 'mathematics-lab-graph'}.${extension}`;
}

export function downloadBlob(filename: string, blob: Blob): boolean {
  try {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    return true;
  } catch {
    return false;
  }
}

export function downloadText(filename: string, text: string, type = 'text/plain'): boolean {
  return downloadBlob(filename, new Blob([text], { type }));
}

export function exportCanvasPng(canvas: HTMLCanvasElement, name: string): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => {
        if (!blob) {
          resolve(false);
          return;
        }
        resolve(downloadBlob(safeFileName(name, 'png'), blob));
      }, 'image/png');
    } catch {
      resolve(false);
    }
  });
}

export function exportTablesCsv(tables: GraphTable[], name: string): boolean {
  if (tables.length === 0) return false;
  const sections = tables.map((table) => `# ${table.title}\n${tableToCsv(table)}`);
  return downloadText(safeFileName(name, 'csv'), sections.join('\n\n'), 'text/csv');
}

export function printCanvas(canvas: HTMLCanvasElement, title: string): boolean {
  try {
    const data = canvas.toDataURL('image/png');
    const win = window.open('', '_blank', 'width=1080,height=900');
    if (!win) return false;
    win.document.write(
      `<!doctype html><html><head><title>${escapeHtml(title)}</title>` +
        '<style>body{margin:24px;font-family:system-ui,sans-serif;text-align:center}' +
        'h1{font-size:16px;font-weight:500;margin:0 0 16px}img{max-width:100%;height:auto;border:1px solid #ddd}</style>' +
        '</head><body><h1>' +
        escapeHtml(title) +
        '</h1><img src="' +
        data +
        '" alt="Graph"><script>window.onload=function(){window.print()}<\/script></body></html>',
    );
    win.document.close();
    return true;
  } catch {
    return false;
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
