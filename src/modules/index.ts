import { ModuleId } from '../types';
import { ModuleLesson } from './types';
import rational from './rational-numbers';
import linear from './linear-equations';
import quadrilaterals from './quadrilaterals';
import algebra from './algebraic-expressions';
import mensuration from './mensuration';
import exponents from './exponents-comparing';
import { CLASS7_LESSONS } from '../classes/class7/lessons';

const BASE: Record<'rational' | 'linear' | 'quadrilaterals' | 'algebra' | 'mensuration' | 'exponents', ModuleLesson> = {
  rational,
  linear,
  quadrilaterals,
  algebra,
  mensuration,
  exponents,
};

/** Both classes share one lesson registry; module ids never collide. */
export const MODULE_LESSONS: Record<ModuleId, ModuleLesson> = {
  ...BASE,
  ...(CLASS7_LESSONS as Record<ModuleId, ModuleLesson>),
};

export type { ModuleLesson };
