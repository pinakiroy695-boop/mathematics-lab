import { logEvent } from '../practice/telemetry';
import { offlineTutor } from './offlineTutor';
import { TutorProvider, TutorRequest, TutorResponse, TutorSection } from './types';

function endpoint(): string | null {
  const configured = import.meta.env.VITE_TUTOR_ENDPOINT as string | undefined;
  if (!configured || !configured.trim()) return null;
  return configured.trim();
}

function isSections(value: unknown): value is TutorSection[] {
  return Array.isArray(value) && value.every(
    (section) =>
      typeof section === 'object' &&
      section !== null &&
      typeof (section as TutorSection).heading === 'string' &&
      typeof (section as TutorSection).body === 'string',
  );
}

/**
 * Optional AI provider. The browser never holds an API key: it talks to the
 * project's own /api/tutor proxy, which is configured server-side. Any network,
 * timeout or validation failure falls back to the offline tutor.
 */
export const remoteTutor: TutorProvider = {
  name: 'ai-proxy',
  available: () => Boolean(endpoint()),
  async respond(request: TutorRequest): Promise<TutorResponse> {
    const url = endpoint();
    if (!url) throw new Error('No tutor endpoint configured.');
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 12_000);
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: request.mode,
          message: request.message ?? '',
          context: {
            classId: request.context.classId,
            moduleId: request.context.moduleId,
            moduleName: request.context.moduleName,
            topicTitle: request.context.topicTitle,
            question: request.context.question
              ? {
                  prompt: request.context.question.prompt,
                  hints: request.context.question.hints,
                  solution: request.context.question.solution,
                  rule: request.context.question.rule,
                  difficulty: request.context.question.difficulty,
                  expected: request.context.question.answer,
                }
              : null,
            studentAnswer: request.context.studentAnswer,
            result: request.context.result,
          },
        }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`Tutor service returned ${response.status}.`);
      const data: unknown = await response.json();
      if (
        typeof data !== 'object' ||
        data === null ||
        typeof (data as TutorResponse).title !== 'string' ||
        !isSections((data as TutorResponse).sections)
      ) {
        throw new Error('Tutor response was not in the expected format.');
      }
      return {
        ...(data as TutorResponse),
        source: 'ai',
        followUps: Array.isArray((data as TutorResponse).followUps)
          ? (data as TutorResponse).followUps.filter((f): f is string => typeof f === 'string').slice(0, 4)
          : [],
      };
    } finally {
      window.clearTimeout(timeout);
    }
  },
};

export async function askTutor(request: TutorRequest): Promise<TutorResponse> {
  if (remoteTutor.available() && navigator.onLine) {
    try {
      return await remoteTutor.respond(request);
    } catch {
      logEvent({ event: 'tutor_error', detail: 'Falling back to the offline tutor.' });
    }
  }
  logEvent({ event: 'tutor_offline', detail: request.mode });
  return offlineTutor.respond(request);
}

export function tutorModeAvailable(): { online: boolean; label: string } {
  return remoteTutor.available()
    ? { online: true, label: 'AI tutor via secure proxy' }
    : { online: false, label: 'Offline tutor — verified explanations' };
}
