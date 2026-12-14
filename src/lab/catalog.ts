import { ClassId, Difficulty, ModuleId } from '../types';
import { MODULE_BY_ID } from '../content/curriculum';

/** Catalogue metadata for the Interactive Laboratory. No React lives here, so
 *  the router, progress store and tests can import it safely. */

export type LabCategoryId =
  | 'number-systems'
  | 'commercial-mathematics'
  | 'algebra'
  | 'geometry'
  | 'mensuration'
  | 'data-handling'
  | 'rational-numbers'
  | 'linear-equations'
  | 'algebraic-expressions'
  | 'quadrilaterals'
  | 'exponents-comparing';

export interface LabCategoryInfo {
  id: LabCategoryId;
  label: string;
  note: string;
}

export interface LabExperiment {
  id: string;
  classId: ClassId;
  category: LabCategoryId;
  title: string;
  summary: string;
  objective: string;
  difficulty: Difficulty;
  minutes: number;
  moduleId: ModuleId;
  topicId: string;
  challenge: string;
}

export const LAB_CATEGORIES: Record<LabCategoryId, LabCategoryInfo> = {
  'number-systems': {
    id: 'number-systems',
    label: 'Number Systems',
    note: 'Integers, fractions and decimals seen as positions and parts of a whole.',
  },
  'commercial-mathematics': {
    id: 'commercial-mathematics',
    label: 'Commercial Mathematics',
    note: 'Ratio and percentage as the same idea of proportion at work.',
  },
  algebra: {
    id: 'algebra',
    label: 'Algebra',
    note: 'Equations as balanced scales rather than rules to memorise.',
  },
  geometry: {
    id: 'geometry',
    label: 'Geometry',
    note: 'Angles and triangles that respond when you move them.',
  },
  mensuration: {
    id: 'mensuration',
    label: 'Mensuration',
    note: 'Perimeter, area, surface area and volume from real dimensions.',
  },
  'data-handling': {
    id: 'data-handling',
    label: 'Data Handling and Probability',
    note: 'Organise observations, then read the averages and the graph.',
  },
  'rational-numbers': {
    id: 'rational-numbers',
    label: 'Rational Numbers',
    note: 'Every rational number has one exact home on the number line.',
  },
  'linear-equations': {
    id: 'linear-equations',
    label: 'Linear Equations',
    note: 'Apply the same operation to both sides and watch the solution appear.',
  },
  'algebraic-expressions': {
    id: 'algebraic-expressions',
    label: 'Algebraic Expressions',
    note: 'Build, expand, visualise and factorise expressions.',
  },
  quadrilaterals: {
    id: 'quadrilaterals',
    label: 'Understanding Quadrilaterals',
    note: 'Drag four vertices and see which properties survive.',
  },
  'exponents-comparing': {
    id: 'exponents-comparing',
    label: 'Exponents and Comparing Quantities',
    note: 'Powers and percentages, the two faces of proportional change.',
  },
};

export const LAB_EXPERIMENTS: LabExperiment[] = [
  /* ------------------------------- Class 7 ------------------------------- */
  {
    id: 'number-line-explorer',
    classId: '7',
    category: 'number-systems',
    title: 'Number Line Explorer',
    summary: 'Place integers on a line, compare them, and walk the exact number of steps an operation requires.',
    objective: 'Use a number line to compare integers and to see addition and subtraction as movement left or right.',
    difficulty: 'easy',
    minutes: 10,
    moduleId: 'ns',
    topicId: 'integers',
    challenge: 'Start at −4 and make the result 6. Use a single operation.',
  },
  {
    id: 'fraction-laboratory',
    classId: '7',
    category: 'number-systems',
    title: 'Fraction Laboratory',
    summary: 'Divide a bar into equal parts, shade the numerator, and compare or combine two fractions.',
    objective: 'Read a fraction as equal parts of a whole and recognise equivalent fractions by their value.',
    difficulty: 'easy',
    minutes: 12,
    moduleId: 'ns',
    topicId: 'fractions',
    challenge: 'Build two fractions written differently that have exactly the same value.',
  },
  {
    id: 'decimal-place-value',
    classId: '7',
    category: 'number-systems',
    title: 'Decimal Place Value Explorer',
    summary: 'Break a decimal into columns, shade hundredths, and shift the point by multiplying or dividing by ten.',
    objective: 'Explain the value of each digit after the decimal point and predict the effect of multiplying or dividing by 10 or 100.',
    difficulty: 'easy',
    minutes: 10,
    moduleId: 'ns',
    topicId: 'decimals',
    challenge: 'Make a number with 7 tenths and 0 hundredths.',
  },
  {
    id: 'ratio-proportion',
    classId: '7',
    category: 'commercial-mathematics',
    title: 'Ratio and Proportion Explorer',
    summary: 'Compare two quantities with blocks, simplify the ratio, and test whether two ratios form a proportion.',
    objective: 'Recognise equivalent ratios and check a proportion using cross products.',
    difficulty: 'easy',
    minutes: 11,
    moduleId: 'cm',
    topicId: 'ratio',
    challenge: 'Make a ratio equivalent to 2 : 3 with both terms greater than 10.',
  },
  {
    id: 'percentage-visualiser',
    classId: '7',
    category: 'commercial-mathematics',
    title: 'Percentage Visualiser',
    summary: 'Shade a 10 × 10 grid, convert between fraction, decimal and percent, and calculate a percentage of any total.',
    objective: 'Understand percent as “per hundred” and calculate a percentage of a quantity in one step.',
    difficulty: 'easy',
    minutes: 11,
    moduleId: 'cm',
    topicId: 'percentage',
    challenge: 'Choose a total so that 25% of it is exactly 45.',
  },
  {
    id: 'algebra-balance',
    classId: '7',
    category: 'algebra',
    title: 'Algebra Balance Laboratory',
    summary: 'Keep a scale level while you add, subtract, multiply or divide both sides of an equation.',
    objective: 'Solve a linear equation by applying the same operation to both sides and explain why the balance is preserved.',
    difficulty: 'medium',
    minutes: 14,
    moduleId: 'alg7',
    topicId: 'equations',
    challenge: 'Solve the equation shown until the variable stands alone with coefficient 1.',
  },
  {
    id: 'geometry-angles',
    classId: '7',
    category: 'geometry',
    title: 'Geometry Angle Explorer',
    summary: 'Rotate one of two intersecting lines, read all four angles, and switch to parallel lines cut by a transversal.',
    objective: 'Use vertically opposite, adjacent, linear-pair and transversal angle relationships.',
    difficulty: 'medium',
    minutes: 13,
    moduleId: 'geo7',
    topicId: 'lines-angles',
    challenge: 'Rotate the line until all four angles at the crossing are right angles.',
  },
  {
    id: 'triangle-explorer',
    classId: '7',
    category: 'geometry',
    title: 'Triangle Explorer',
    summary: 'Drag the vertices of a triangle and watch its sides, angles, angle sum and classification update.',
    objective: 'Classify triangles by sides and angles, verify the 180° angle sum, and test the triangle inequality.',
    difficulty: 'medium',
    minutes: 13,
    moduleId: 'geo7',
    topicId: 'triangles',
    challenge: 'Build an isosceles triangle with one obtuse angle.',
  },
  {
    id: 'perimeter-area',
    classId: '7',
    category: 'mensuration',
    title: 'Perimeter and Area Explorer',
    summary: 'Change length and breadth, compare the boundary with the surface, and apply the formulas to flooring and fencing.',
    objective: 'Distinguish perimeter from area and predict how each responds when one dimension changes.',
    difficulty: 'easy',
    minutes: 12,
    moduleId: 'men7',
    topicId: 'area',
    challenge: 'Build a rectangle with perimeter 24 cm and area 32 cm².',
  },
  {
    id: 'data-handling',
    classId: '7',
    category: 'data-handling',
    title: 'Data Handling Laboratory',
    summary: 'Enter a small data set, build a frequency table and bar graph, and calculate mean, median and mode.',
    objective: 'Organise data and choose an average that actually describes the observations.',
    difficulty: 'medium',
    minutes: 13,
    moduleId: 'data7',
    topicId: 'statistics',
    challenge: 'Enter a data set whose mean is 5 and whose mode is 4.',
  },

  /* ------------------------------- Class 8 ------------------------------- */
  {
    id: 'rational-number-explorer',
    classId: '8',
    category: 'rational-numbers',
    title: 'Rational Number Explorer',
    summary: 'Place positive and negative fractions on the number line, compare them, and carry out all four operations.',
    objective: 'Represent rational numbers on a number line and apply the fraction rules with signs.',
    difficulty: 'medium',
    minutes: 14,
    moduleId: 'rational',
    topicId: 'compare',
    challenge: 'Create two rational numbers written differently that are equal in value.',
  },
  {
    id: 'linear-equation-solver',
    classId: '8',
    category: 'linear-equations',
    title: 'Linear Equation Solver',
    summary: 'Apply one operation at a time to both sides of 3x + 5 = 20 and watch each intermediate equation.',
    objective: 'Solve a two-step linear equation using inverse operations and verify the result by substitution.',
    difficulty: 'medium',
    minutes: 14,
    moduleId: 'linear',
    topicId: 'two-step',
    challenge: 'Reduce the equation until x stands alone, then verify the value.',
  },
  {
    id: 'expression-builder',
    classId: '8',
    category: 'algebraic-expressions',
    title: 'Algebraic Expression Builder',
    summary: 'Build an expression from coefficient blocks, combine like terms, and substitute a value for x.',
    objective: 'Identify like terms and distinguish a simplified expression from an unsimplified one.',
    difficulty: 'easy',
    minutes: 12,
    moduleId: 'algebra',
    topicId: 'like-terms',
    challenge: 'Build an expression that simplifies to 2x + 1.',
  },
  {
    id: 'identity-visualiser',
    classId: '8',
    category: 'algebraic-expressions',
    title: 'Algebraic Identity Visualiser',
    summary: 'Adjust a and b and see the area model behind (a + b)², (a − b)² and a² − b².',
    objective: 'Connect each identity to an area diagram and verify the expansion numerically.',
    difficulty: 'medium',
    minutes: 14,
    moduleId: 'algebra',
    topicId: 'identities',
    challenge: 'In the difference-of-squares model, make a² − b² equal 21.',
  },
  {
    id: 'factorisation-laboratory',
    classId: '8',
    category: 'algebraic-expressions',
    title: 'Factorisation Laboratory',
    summary: 'Enter a two-term expression, take out the highest common factor, and expand the factors back to check.',
    objective: 'Factorise by extracting the highest common numerical and variable factor, then verify by expansion.',
    difficulty: 'medium',
    minutes: 13,
    moduleId: 'algebra',
    topicId: 'factorisation',
    challenge: 'Factorise 12x² + 18x correctly.',
  },
  {
    id: 'quadrilateral-explorer',
    classId: '8',
    category: 'quadrilaterals',
    title: 'Quadrilateral Explorer',
    summary: 'Drag four vertices and watch the sides, angles, diagonals and classification change in response.',
    objective: 'Use side, angle and parallel-side properties to identify squares, rectangles, parallelograms, rhombuses, kites and trapeziums.',
    difficulty: 'medium',
    minutes: 15,
    moduleId: 'quadrilaterals',
    topicId: 'quad-properties',
    challenge: 'Drag the vertices until the shape is a rectangle.',
  },
  {
    id: 'mensuration-visualiser',
    classId: '8',
    category: 'mensuration',
    title: 'Mensuration Visualiser',
    summary: 'Choose a cube, cuboid, cylinder, cone or sphere and change its dimensions.',
    objective: 'Apply surface area and volume formulas and see how changing one dimension affects each result.',
    difficulty: 'medium',
    minutes: 15,
    moduleId: 'mensuration',
    topicId: 'cuboid',
    challenge: 'Build a cuboid with volume 24 cm³ and total surface area 52 cm².',
  },
  {
    id: 'exponents-explorer',
    classId: '8',
    category: 'exponents-comparing',
    title: 'Exponents Explorer',
    summary: 'Change a base and exponent, expand the repeated multiplication, and test the laws of exponents.',
    objective: 'Interpret a power as repeated multiplication and apply the product, quotient and power-of-a-power laws.',
    difficulty: 'medium',
    minutes: 13,
    moduleId: 'exponents',
    topicId: 'laws',
    challenge: 'Find a base and an exponent of at least 2 that give a value of 64.',
  },
  {
    id: 'comparing-quantities',
    classId: '8',
    category: 'exponents-comparing',
    title: 'Comparing Quantities Laboratory',
    summary: 'Work through percentage change, profit and loss, discount, simple interest and compound interest.',
    objective: 'Choose the correct base for each percentage and calculate financial changes step by step.',
    difficulty: 'hard',
    minutes: 18,
    moduleId: 'exponents',
    topicId: 'compound-interest',
    challenge: 'In simple-interest mode, make 2 years of interest on a principal equal ₹500.',
  },
];

export const LAB_EXPERIMENT_BY_ID: Record<string, LabExperiment> = Object.fromEntries(
  LAB_EXPERIMENTS.map((experiment) => [experiment.id, experiment]),
);

export function getExperiment(id: string | undefined): LabExperiment | undefined {
  return id ? LAB_EXPERIMENT_BY_ID[id] : undefined;
}

export function experimentsForClass(classId: ClassId): LabExperiment[] {
  return LAB_EXPERIMENTS.filter((experiment) => experiment.classId === classId);
}

export function categoriesForClass(classId: ClassId): LabCategoryInfo[] {
  const seen: LabCategoryId[] = [];
  experimentsForClass(classId).forEach((experiment) => {
    if (!seen.includes(experiment.category)) seen.push(experiment.category);
  });
  return seen.map((id) => LAB_CATEGORIES[id]);
}

export function experimentsInCategory(classId: ClassId, category: LabCategoryId): LabExperiment[] {
  return experimentsForClass(classId).filter((experiment) => experiment.category === category);
}

/** The experiment a lesson links to, chosen by topic first and module second. */
export function experimentForTopic(moduleId: ModuleId, topicId: string): LabExperiment | undefined {
  return (
    LAB_EXPERIMENTS.find((experiment) => experiment.moduleId === moduleId && experiment.topicId === topicId) ??
    LAB_EXPERIMENTS.find((experiment) => experiment.moduleId === moduleId)
  );
}

/** A lesson link is only offered when the topic really exists in the syllabus. */
export function isValidTopic(moduleId: ModuleId, topicId: string): boolean {
  return Boolean(MODULE_BY_ID[moduleId]?.topics.some((topic) => topic.id === topicId));
}

export interface LabProgressSummary {
  opened: number;
  completed: number;
  total: number;
  percent: number;
}

export function summariseLab(
  classId: ClassId,
  lab: Record<string, { openedAt: string; completedAt?: string }>,
): LabProgressSummary {
  const experiments = experimentsForClass(classId);
  const opened = experiments.filter((experiment) => Boolean(lab[experiment.id])).length;
  const completed = experiments.filter((experiment) => Boolean(lab[experiment.id]?.completedAt)).length;
  return {
    opened,
    completed,
    total: experiments.length,
    percent: experiments.length ? Math.round((completed / experiments.length) * 100) : 0,
  };
}

export function recentlyOpened(
  classId: ClassId,
  lab: Record<string, { openedAt: string; completedAt?: string }>,
  limit = 3,
): LabExperiment[] {
  return experimentsForClass(classId)
    .filter((experiment) => Boolean(lab[experiment.id]))
    .sort((a, b) => (lab[b.id].openedAt > lab[a.id].openedAt ? 1 : -1))
    .slice(0, limit);
}
