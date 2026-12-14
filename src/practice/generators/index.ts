import { Difficulty, ModuleId, Question } from '../../types';
import { Rng } from '../../mathematics/random';
import rational from './rational';
import linear from './linear';
import quadrilaterals from './quadrilaterals';
import algebra from './algebra';
import mensuration from './mensuration';
import exponents from './exponents';
import { MODULE_BY_ID } from '../../content/curriculum';
import { CLASS7_GENERATORS } from '../../classes/class7/questions';

export type Generator = (rng: Rng, difficulty: Difficulty) => Question;

const REGISTRY: Record<ModuleId, Record<string, Generator>> = {
  rational,
  linear,
  quadrilaterals,
  algebra,
  mensuration,
  exponents,
  ...CLASS7_GENERATORS,
} as Record<ModuleId, Record<string, Generator>>;

export function getGenerator(moduleId: ModuleId, topicId: string): Generator | null {
  return REGISTRY[moduleId]?.[topicId] ?? null;
}

export function hasGenerator(moduleId: ModuleId, topicId: string): boolean {
  return Boolean(REGISTRY[moduleId]?.[topicId]);
}

/**
 * Generate a question for a topic, retrying when a generator throws so a
 * single edge case can never break a practice session.
 */
export function generateForTopic(
  moduleId: ModuleId,
  topicId: string,
  difficulty: Difficulty,
  rng: Rng,
): Question | null {
  const generator = getGenerator(moduleId, topicId);
  if (!generator) return null;
  for (let attempt = 0; attempt < 12; attempt++) {
    try {
      const question = generator(rng, difficulty);
      const topic = MODULE_BY_ID[moduleId]?.topics.find((t) => t.id === topicId);
      return {
        ...question,
        moduleId,
        topicId,
        topicTitle: topic?.title ?? question.topicTitle,
      };
    } catch {
      /* try again with a fresh parameter draw */
    }
  }
  return null;
}

export { REGISTRY };
