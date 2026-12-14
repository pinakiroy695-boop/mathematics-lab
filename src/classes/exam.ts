import { Difficulty, ModuleInfo, Question } from '../types';
import { generateForTopic, hasGenerator } from '../practice/generators';
import { curatedForTopic } from '../practice/curated';
import { validateQuestionQuality } from '../practice/quality';
import { hashSeed, Rng } from '../mathematics/random';

export interface ExamSection {
  id: string;
  label: string;
  difficulty: Difficulty;
  count: number;
  marks: number;
}

export interface BuiltExam {
  questions: Question[];
  sectionFor: Record<string, string>;
}

/**
 * Build an exam paper section by section. Every question comes from the same
 * verified engine as practice and must pass the quality gate, so a paper can
 * never contain an unanswered or mathematically inconsistent question.
 */
export function buildExamPaper(
  modules: ModuleInfo[],
  sections: ExamSection[],
  options: { topics?: string[]; seed?: number } = {},
): BuiltExam {
  const seed = options.seed ?? hashSeed(`exam-${Date.now()}-${Math.random()}`);
  const rng = new Rng(seed);
  const topics = modules
    .flatMap((module) => module.topics.map((topic) => ({ moduleId: module.id, topicId: topic.id })))
    .filter((entry) => !options.topics?.length || options.topics.includes(`${entry.moduleId}:${entry.topicId}`))
    .filter((entry) => hasGenerator(entry.moduleId, entry.topicId) || curatedForTopic(entry.moduleId, entry.topicId).length > 0);

  const questions: Question[] = [];
  const sectionFor: Record<string, string> = {};
  const seen = new Set<string>();

  if (topics.length === 0) return { questions, sectionFor };

  let cursor = 0;
  sections.forEach((section, sectionIndex) => {
    for (let i = 0; i < section.count; i++) {
      let placed = false;
      for (let attempt = 0; attempt < 30 && !placed; attempt++) {
        const entry = topics[(cursor + attempt) % topics.length];
        const topicTitle = modules
          .find((module) => module.id === entry.moduleId)
          ?.topics.find((topic) => topic.id === entry.topicId)?.title ?? '';
        const curated = curatedForTopic(entry.moduleId, entry.topicId)
          .filter((q) => q.difficulty === section.difficulty);
        let question: Question | null = null;
        if (attempt % 3 === 0 && curated.length) {
          question = rng.pick(curated);
        } else if (hasGenerator(entry.moduleId, entry.topicId)) {
          const topicRng = new Rng(hashSeed(`${seed}:${section.id}:${i}:${attempt}`));
          question = generateForTopic(entry.moduleId, entry.topicId, section.difficulty, topicRng);
        }
        if (!question) continue;
        const candidate: Question = {
          ...question,
          topicTitle,
          id: `exam-${sectionIndex}-${i}`,
          marks: section.marks,
          subtopic: section.id,
          provenance: 'exam',
        };
        if (!validateQuestionQuality(candidate).ok) continue;
        const signature = candidate.templateId ?? candidate.prompt;
        if (seen.has(signature)) continue;
        seen.add(signature);
        questions.push(candidate);
        sectionFor[candidate.id] = section.id;
        placed = true;
      }
      cursor += 1;
    }
  });

  return { questions, sectionFor };
}
