import { ClassId, Question } from '../types';

const RECENT_KEY = 'mathematics-lab:recent-questions';
const MAX_RECENT = 240;

/**
 * Structural signature: numbers are removed so that a template with different
 * values counts as the same structure. This is what prevents "20% of 500"
 * and "15% of 400" being treated as two different questions.
 */
export function structuralSignature(question: Question): string {
  if (question.templateId) return `${question.moduleId}:${question.topicId}:${question.templateId}`;
  const skeleton = question.prompt
    .replace(/\d+(?:[./]\d+)?/g, '#')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140);
  return `${question.moduleId}:${question.topicId}:${skeleton}`;
}

function numberSignature(question: Question): string {
  const numbers = question.prompt.match(/-?\d+(?:\.\d+)?/g) ?? [];
  return numbers.slice(0, 6).join('|');
}

function readRecent(classId: ClassId): string[] {
  try {
    const raw = window.localStorage.getItem(`${RECENT_KEY}:${classId}`);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

export function rememberQuestions(classId: ClassId, questions: Question[]): void {
  try {
    const current = readRecent(classId);
    const next = [...current, ...questions.map(structuralSignature)].slice(-MAX_RECENT);
    window.localStorage.setItem(`${RECENT_KEY}:${classId}`, JSON.stringify(next));
  } catch {
    /* recent history is an optimisation, never required for correctness */
  }
}

export function recentlySeen(classId: ClassId): Set<string> {
  return new Set(readRecent(classId));
}

/**
 * Score how fresh a question is relative to what has already been shown.
 * Higher is better. A repeated template is heavily penalised; new numbers on
 * an old template do not earn novelty.
 */
export function noveltyScore(
  question: Question,
  sessionSignatures: Set<string>,
  sessionNumbers: Set<string>,
): number {
  const signature = structuralSignature(question);
  let score = 1;
  if (sessionSignatures.has(signature)) score -= 0.75;
  const numbers = numberSignature(question);
  if (sessionNumbers.has(numbers)) score -= 0.15;
  // Reward genuinely different question shapes and contexts.
  if (question.type === 'mcq' || question.type === 'truefalse') score -= 0.05;
  if (question.answer.kind === 'reasoning' || question.type === 'error') score += 0.1;
  if (question.table || question.diagram) score += 0.08;
  return Math.max(0, score);
}

/** Prefer interesting, non-round numbers without making arithmetic ugly. */
export function numberVarietyPenalty(question: Question): number {
  const numbers = (question.prompt.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  if (numbers.length === 0) return 0;
  const round = numbers.filter((n) => n !== 0 && Math.abs(n) % 10 === 0).length;
  return round / numbers.length;
}

export function chooseVaried<T extends Question>(
  candidates: T[],
  sessionSignatures: Set<string>,
  sessionNumbers: Set<string>,
): T {
  if (candidates.length === 0) throw new Error('No candidates to choose from.');
  return [...candidates].sort(
    (a, b) =>
      noveltyScore(b, sessionSignatures, sessionNumbers) -
        numberVarietyPenalty(b) -
        (noveltyScore(a, sessionSignatures, sessionNumbers) - numberVarietyPenalty(a)),
  )[0];
}
