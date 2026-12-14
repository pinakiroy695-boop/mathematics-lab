import { Difficulty, ModuleId, PracticeConfig, Question } from '../types';
import { Rng, hashSeed } from '../mathematics/random';
import { MODULE_BY_ID, MODULES } from '../content/curriculum';
import { generateForTopic, hasGenerator } from './generators';
import { curatedForTopic } from './curated';
import { validateQuestionQuality } from './quality';
import { chooseVaried, numberVarietyPenalty, noveltyScore, structuralSignature } from './diversity';

export interface SessionBuildOptions {
  seed?: number;
  /** Previously incorrect questions, used by revision and retry modes. */
  pool?: Question[];
  /** Restrict generated questions to topics with enough history (weak topics). */
  onlyTopics?: string[];
  /**
   * Adaptive practice: a per-topic difficulty chosen from the student's real
   * accuracy. The rule is transparent: under 50% → easy, 50–79% → medium,
   * 80% or more → hard.
   */
  difficultyForTopic?: Record<string, Difficulty>;
}

export interface BuiltSession {
  questions: Question[];
  seed: number;
  /** Templates skipped because a near-identical structure was already used. */
  replaced: number;
}

export function defaultPracticeConfig(): PracticeConfig {
  return {
    mode: 'mixed',
    modules: MODULES.map((m) => m.id),
    topics: [],
    difficulties: ['easy', 'medium'],
    types: [],
    count: 10,
    timed: false,
    timeLimitSec: 600,
    feedback: 'immediate',
    allowRetry: true,
  };
}

function topicListFor(config: PracticeConfig): { moduleId: ModuleId; topicId: string }[] {
  const modules = config.modules.length ? config.modules : MODULES.map((m) => m.id);
  const out: { moduleId: ModuleId; topicId: string }[] = [];
  modules.forEach((moduleId) => {
    const info = MODULE_BY_ID[moduleId];
    if (!info) return;
    info.topics.forEach((topic) => {
      const key = `${moduleId}:${topic.id}`;
      if (config.topics.length && !config.topics.includes(key)) return;
      if (!hasGenerator(moduleId, topic.id) && curatedForTopic(moduleId, topic.id).length === 0) return;
      out.push({ moduleId, topicId: topic.id });
    });
  });
  return out;
}

function guessTemplate(question: Question): string {
  const skeleton = question.prompt
    .replace(/\d+(?:[./]\d+)?/g, '#')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
  return `${question.type}:${skeleton}`;
}

function prepare(question: Question, serial: number): Question {
  return {
    ...question,
    id: `q${serial}`,
    templateId: question.templateId ?? guessTemplate(question),
  };
}

/**
 * Build a deterministic practice session from a seed. Questions come from
 * hand-checked curated items, then procedural templates, and every candidate
 * must pass the quality gate before it can appear.
 */
export function buildPracticeSession(
  config: PracticeConfig,
  options: SessionBuildOptions = {},
): BuiltSession {
  const seed = options.seed ?? hashSeed(`${Date.now()}-${Math.random()}`);
  const rng = new Rng(seed);
  const questions: Question[] = [];
  const count = Math.max(1, Math.min(config.count, 50));
  const replaced = { value: 0 };

  if ((config.mode === 'incorrect' || config.mode === 'revision') && options.pool?.length) {
    const pool = rng.shuffle(options.pool).slice(0, count);
    pool.forEach((question, i) => {
      const candidate = prepare({ ...question, provenance: 'revision' }, i);
      if (validateQuestionQuality(candidate).ok) questions.push(candidate);
    });
    if (questions.length > 0) return { questions, seed, replaced: options.pool.length - questions.length };
  }

  let topics = topicListFor(config);
  if (options.onlyTopics?.length) {
    const filtered = topics.filter((t) => options.onlyTopics?.includes(`${t.moduleId}:${t.topicId}`));
    if (filtered.length) topics = filtered;
  }
  if (topics.length === 0) return { questions: [], seed, replaced: 0 };

  const difficulties: Difficulty[] = config.difficulties.length ? config.difficulties : ['medium'];
  // Balance across modules so a mixed session cannot be filled from one module.
  const topicsByModule = new Map<ModuleId, { moduleId: ModuleId; topicId: string }[]>();
  topics.forEach((entry) => {
    const list = topicsByModule.get(entry.moduleId) ?? [];
    list.push(entry);
    topicsByModule.set(entry.moduleId, list);
  });
  const moduleOrder = rng.shuffle([...topicsByModule.keys()]);
  const signatures = new Set<string>();
  const numbers = new Set<string>();
  const curatedUsed = new Set<string>();
  let guard = 0;

  while (questions.length < count && guard < count * 60) {
    guard++;
    const moduleId = moduleOrder[questions.length % moduleOrder.length];
    const moduleTopics = topicsByModule.get(moduleId) ?? topics;
    const topic = rng.pick(moduleTopics);
    const adaptive = config.adaptive ? options.difficultyForTopic?.[`${topic.moduleId}:${topic.topicId}`] : undefined;
    const difficulty: Difficulty = adaptive ?? difficulties[questions.length % difficulties.length];
    const topicTitle = MODULE_BY_ID[topic.moduleId]?.topics.find((t) => t.id === topic.topicId)?.title ?? '';
    const candidates: Question[] = [];

    // Curated items first: they carry structures that templates cannot produce.
    const curated = curatedForTopic(topic.moduleId, topic.topicId).filter((q) => {
      if (curatedUsed.has(q.templateId ?? q.prompt)) return false;
      if (config.types.length && !config.types.includes(q.type)) return false;
      return true;
    });
    if (curated.length) {
      const picked = rng.pick(curated);
      const candidate = prepare({ ...picked, topicTitle, difficulty }, 0);
      if (validateQuestionQuality(candidate).ok) candidates.push(candidate);
    }

    const perDifficulty = Math.max(2, Math.ceil(6 / difficulties.length));
    for (let attempt = 0; attempt < perDifficulty; attempt++) {
      const rngTopic = new Rng((seed + guard * 7919 + attempt * 104729) >>> 0);
      const question = generateForTopic(topic.moduleId, topic.topicId, difficulty, rngTopic);
      if (!question) continue;
      if (config.types.length && !config.types.includes(question.type)) continue;
      const candidate = prepare({ ...question, topicTitle }, questions.length + candidates.length);
      const report = validateQuestionQuality(candidate);
      if (!report.ok) {
        replaced.value += 1;
        continue;
      }
      candidates.push(candidate);
    }

    if (candidates.length === 0) continue;
    // Reject a structure already used in this session unless nothing else fits.
    const fresh = candidates.filter((q) => !signatures.has(structuralSignature(q)));
    const chosen = chooseVaried(fresh.length ? fresh : candidates, signatures, numbers);
    const signature = structuralSignature(chosen);
    if (signatures.has(signature)) replaced.value += 1;
    signatures.add(signature);
    const nums = (chosen.prompt.match(/-?\d+(?:\.\d+)?/g) ?? []).join('|');
    numbers.add(nums);
    if (chosen.provenance === 'curated') curatedUsed.add(chosen.templateId ?? chosen.prompt);
    questions.push({ ...chosen, id: `q${questions.length}` });
  }

  // Final defensive pass: never hand an incomplete question to a student.
  const safe = questions.filter((q) => validateQuestionQuality(q).ok);
  if (safe.length < questions.length) replaced.value += questions.length - safe.length;
  return { questions: safe, seed, replaced: replaced.value };
}

/** Shuffle MCQ options while keeping the correct index in sync. */
export function shuffleChoices(question: Question, rng: Rng): Question {
  if (question.answer.kind !== 'choice' || !question.choices) return question;
  const correct = question.choices[question.answer.index];
  const shuffled = rng.shuffle(question.choices);
  return {
    ...question,
    choices: shuffled,
    answer: { kind: 'choice', index: shuffled.indexOf(correct) },
  };
}

/** Diagnostics used by the reference/quality view and tests. */
export function questionBankSummary() {
  const topics = MODULE_BY_ID;
  const moduleIds = Object.keys(topics) as ModuleId[];
  let curated = 0;
  let generatedTopics = 0;
  moduleIds.forEach((id) => {
    topics[id].topics.forEach((topic) => {
      curated += curatedForTopic(id, topic.id).length;
      if (hasGenerator(id, topic.id)) generatedTopics += 1;
    });
  });
  return { curated, generatedTopics, modules: moduleIds.length };
}

export { noveltyScore, numberVarietyPenalty };
