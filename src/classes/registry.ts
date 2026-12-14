import { ClassId, ModuleInfo, Topic } from '../types';
import { MODULES } from '../content/curriculum';
import { CLASS7_MODULES } from './class7/curriculum';

export interface ClassInfo {
  id: ClassId;
  /** "Class 7" */
  label: string;
  board: string;
  /** One sentence describing the year. */
  statement: string;
  modules: ModuleInfo[];
  /** Module used by the first-run call to action. */
  firstModuleId: string;
  firstTopicId: string;
  emptyTitle: string;
  emptyBody: string;
}

export const CLASSES: Record<ClassId, ClassInfo> = {
  '7': {
    id: '7',
    label: 'Class 7',
    board: 'ICSE',
    statement: 'Number system, commercial mathematics, algebra, geometry, mensuration and data handling.',
    modules: CLASS7_MODULES,
    firstModuleId: 'ns',
    firstTopicId: 'integers',
    emptyTitle: 'Your Class 7 lab is ready',
    emptyBody:
      'Begin with Integers and follow the six modules in order, or jump to any chapter. Every figure on this dashboard is calculated from answers you actually submit.',
  },
  '8': {
    id: '8',
    label: 'Class 8',
    board: 'ICSE',
    statement: 'Rational numbers, linear equations, quadrilaterals, algebraic expressions, mensuration and comparing quantities.',
    modules: MODULES,
    firstModuleId: 'rational',
    firstTopicId: 'equivalent',
    emptyTitle: 'Your lab is ready',
    emptyBody:
      'Work through a lesson, experiment in its laboratory, then answer practice questions. Your progress, accuracy and streak will appear here as soon as you submit your first answer.',
  },
};

export const DEFAULT_CLASS: ClassId = '8';

export function classInfoFor(id: ClassId | undefined): ClassInfo {
  return CLASSES[id === '7' ? '7' : '8'];
}

export function classOfModule(moduleId: string | undefined): ClassId {
  if (!moduleId) return DEFAULT_CLASS;
  return CLASSES['7'].modules.some((m) => m.id === moduleId) ? '7' : '8';
}

/** Filter out school-specific topics the curriculum configuration disabled. */
export function filterTopics(
  modules: ModuleInfo[],
  enabledOptional: string[],
): ModuleInfo[] {
  return modules.map((module) => ({
    ...module,
    topics: module.topics.filter((topic) => !topic.optional || enabledOptional.includes(`${module.id}:${topic.id}`)),
  }));
}

export function allOptionalTopicKeys(classId: ClassId): string[] {
  return CLASSES[classId].modules.flatMap((m) =>
    m.topics.filter((t) => t.optional).map((t) => `${m.id}:${t.id}`),
  );
}

export function findTopic(modules: ModuleInfo[], moduleId: string, topicId: string): Topic | undefined {
  return modules.find((m) => m.id === moduleId)?.topics.find((t) => t.id === topicId);
}
