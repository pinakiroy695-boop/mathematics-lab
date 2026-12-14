/**
 * Developer diagnostics.
 *
 * Errors are logged to the console (and kept in a small in-memory ring buffer)
 * for local debugging. Nothing is sent to a server, and the stored entry keeps
 * only a short message — never stack traces, storage contents or user data.
 */

export interface DiagnosticEntry {
  scope: string;
  message: string;
  at: string;
}

const MAX_ENTRIES = 25;
const buffer: DiagnosticEntry[] = [];

function messageOf(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return 'Unknown error';
}

export function logDiagnostic(scope: string, error: unknown): DiagnosticEntry {
  const entry: DiagnosticEntry = {
    scope,
    message: messageOf(error).slice(0, 500),
    at: new Date().toISOString(),
  };
  buffer.push(entry);
  if (buffer.length > MAX_ENTRIES) buffer.shift();
  // Stack traces stay in the developer console, never in the interface.
  if (typeof console !== 'undefined') {
    console.error(`[Mathematics Lab] ${scope}`, error);
  }
  return entry;
}

export function recentDiagnostics(): DiagnosticEntry[] {
  return buffer.slice();
}

export function clearDiagnostics(): void {
  buffer.length = 0;
}

/** True when an error came from a failed lazy chunk or fetch rather than app logic. */
export function isNetworkFailure(error: unknown): boolean {
  const message = messageOf(error).toLowerCase();
  return (
    message.includes('failed to fetch') ||
    message.includes('networkerror') ||
    message.includes('network error') ||
    message.includes('err_internet') ||
    message.includes('load failed')
  );
}

export function isChunkLoadFailure(error: unknown): boolean {
  const message = messageOf(error).toLowerCase();
  return (
    message.includes('dynamically imported module') ||
    message.includes('loading chunk') ||
    message.includes('importing a module script failed') ||
    message.includes('loading css chunk')
  );
}
