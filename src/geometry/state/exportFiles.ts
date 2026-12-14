/**
 * File download helpers for the geometry board.
 *
 * Every export goes through a Blob and an object URL, and every failure returns
 * false so the interface can tell the student the file was not written instead
 * of pretending it succeeded.
 */

export function safeFileName(name: string, extension: string): string {
  const stem = name
    .trim()
    .replace(/[^\w\d\s-]+/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 60);
  return `${stem || 'geometry-construction'}.${extension}`;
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

export function downloadDataUrl(filename: string, dataUrl: string): boolean {
  try {
    const [header, data] = dataUrl.split(',');
    const mime = /:(.*?);/.exec(header)?.[1] ?? 'image/png';
    const binary = atob(data);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return downloadBlob(filename, new Blob([bytes], { type: mime }));
  } catch {
    return false;
  }
}

export function measurementsCsv(
  rows: Array<{ label: string; text: string; exact: boolean }>,
): string {
  const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
  const lines = ['measurement,value,type'];
  for (const row of rows) {
    lines.push(`${escape(row.label)},${escape(row.text.replace(/−/g, '-'))},${row.exact ? 'exact' : 'approximate'}`);
  }
  return lines.join('\n');
}

export function boardJson(doc: unknown): string {
  return JSON.stringify({ format: 'mathematics-lab-geometry', version: 3, doc }, null, 2);
}

export function openPrintWindow(html: string): boolean {
  try {
    const win = window.open('', '_blank', 'width=1080,height=900');
    if (!win) return false;
    win.document.write(html);
    win.document.close();
    return true;
  } catch {
    return false;
  }
}

export function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      return navigator.clipboard.writeText(text).then(() => true).catch(() => false);
    }
  } catch {
    /* fall through to the textarea path */
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return Promise.resolve(ok);
  } catch {
    return Promise.resolve(false);
  }
}
