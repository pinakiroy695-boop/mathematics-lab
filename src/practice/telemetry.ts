/**
 * Structured development logging for the question lifecycle. No personal
 * information is recorded; production builds keep it silent unless explicitly
 * enabled with localStorage['mathematics-lab:debug'] === '1'.
 */
export interface PracticeLogEvent {
  event:
    | 'session_started'
    | 'session_completed'
    | 'answer_submitted'
    | 'submit_failed'
    | 'storage_failed'
    | 'tutor_offline'
    | 'tutor_error';
  sessionId?: string;
  questionId?: string;
  detail?: string;
}

const MAX_EVENTS = 200;
const buffer: PracticeLogEvent[] = [];

function enabled(): boolean {
  try {
    return import.meta.env.DEV || window.localStorage.getItem('mathematics-lab:debug') === '1';
  } catch {
    return import.meta.env.DEV;
  }
}

export function logEvent(event: PracticeLogEvent): void {
  buffer.push({ ...event, at: Date.now() } as PracticeLogEvent & { at: number });
  if (buffer.length > MAX_EVENTS) buffer.shift();
  if (enabled()) {
    // eslint-disable-next-line no-console
    console.debug('[practice]', event.event, event.questionId ?? event.sessionId ?? '', event.detail ?? '');
  }
}

export function recentLog(): readonly PracticeLogEvent[] {
  return buffer;
}
