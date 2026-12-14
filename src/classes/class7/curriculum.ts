import { ModuleInfo, ModuleId } from '../../types';

/**
 * Class 7 ICSE curriculum.
 *
 * Optional topics are school-specific extensions. They ship enabled but are
 * clearly labelled, and can be switched off from Settings -> Curriculum.
 */
export const CLASS7_MODULES: ModuleInfo[] = [
  {
    id: 'ns',
    classId: '7',
    index: 1,
    name: 'Number System',
    subtitle: 'Integers to sets',
    color: 'var(--vis-blue)',
    description:
      'Numbers are not a list to memorise but a structure to explore. Plot them, split them, and watch how each operation moves along the number line.',
    objectives: [
      'Order integers, fractions and decimals and place them on a number line.',
      'Convert between fractions, decimals and percentages with confidence.',
      'Use the four operations on integers and rational numbers, signs included.',
      'Apply the laws of exponents to numerical expressions.',
      'Describe sets in roster form and use cardinality and Venn diagrams.',
    ],
    topics: [
      { id: 'integers', title: 'Integers', summary: 'Signs, order and the four operations on the number line.', estimatedMinutes: 12 },
      { id: 'fractions', title: 'Fractions', summary: 'Equivalent fractions, comparison and all four operations.', estimatedMinutes: 14 },
      { id: 'decimals', title: 'Decimals', summary: 'Place value, conversion and decimal arithmetic.', estimatedMinutes: 12 },
      { id: 'rationals', title: 'Rational Numbers', summary: 'Positive and negative fractions on the number line.', estimatedMinutes: 13 },
      { id: 'powers', title: 'Exponents and Powers', summary: 'Bases, exponents and the laws that combine them.', estimatedMinutes: 12 },
      { id: 'sets', title: 'Sets', summary: 'Notation, roster form, cardinality and Venn diagrams.', estimatedMinutes: 11 },
    ],
  },
  {
    id: 'cm',
    classId: '7',
    index: 2,
    name: 'Commercial Mathematics',
    subtitle: 'Money, time and proportion',
    color: 'var(--vis-orange)',
    description:
      'Everyday arithmetic is proportion at work. Ratios, percentages and interest are the same idea seen from different directions.',
    objectives: [
      'Simplify ratios, share quantities and test proportions.',
      'Use the unitary method for direct and inverse variation.',
      'Convert between fractions, decimals and percentages.',
      'Calculate profit, loss, discount and their percentages.',
      'Compute simple interest and solve speed, distance and time problems.',
    ],
    topics: [
      { id: 'ratio', title: 'Ratio and Proportion', summary: 'Compare quantities and divide them in a given ratio.', estimatedMinutes: 12 },
      { id: 'unitary', title: 'Unitary Method', summary: 'Find one unit, then any number of units.', estimatedMinutes: 11 },
      { id: 'percentage', title: 'Percentage', summary: 'A fraction with denominator 100.', estimatedMinutes: 12 },
      { id: 'profit-loss', title: 'Profit, Loss and Discount', summary: 'Cost price, marked price and selling price.', estimatedMinutes: 14 },
      { id: 'simple-interest', title: 'Simple Interest', summary: 'Interest on the original principal only.', estimatedMinutes: 12 },
      { id: 'speed-time', title: 'Speed, Distance and Time', summary: 'One relationship, three rearrangements.', estimatedMinutes: 13 },
    ],
  },
  {
    id: 'alg7',
    classId: '7',
    index: 3,
    name: 'Algebra',
    subtitle: 'Expressions, equations, inequalities',
    color: 'var(--vis-red)',
    description:
      'Algebra is arithmetic with names for numbers you do not know yet. Build expressions, balance equations, and reason about ranges instead of single values.',
    objectives: [
      'Identify terms, coefficients and like terms in an expression.',
      'Add, subtract and substitute into algebraic expressions.',
      'Solve one-step and two-step linear equations and verify the solution.',
      'Solve simple inequalities and show the solution on a number line.',
    ],
    topics: [
      { id: 'expressions', title: 'Algebraic Expressions', summary: 'Terms, like terms and substitution.', estimatedMinutes: 14 },
      { id: 'equations', title: 'Linear Equations', summary: 'Keep both sides balanced until the variable stands alone.', estimatedMinutes: 14 },
      { id: 'inequalities', title: 'Linear Inequalities', summary: 'Solution sets, open and closed circles.', estimatedMinutes: 12 },
    ],
  },
  {
    id: 'geo7',
    classId: '7',
    index: 4,
    name: 'Geometry',
    subtitle: 'Angles, triangles and constructions',
    color: 'var(--vis-green)',
    description:
      'Geometry rewards careful measurement. Drag a vertex, rotate a transversal, and see which relationships never change.',
    objectives: [
      'Classify angles and use complementary, supplementary and linear-pair relationships.',
      'Apply angle sums, exterior angles and triangle inequality.',
      'Verify the Pythagoras relationship and use it for a missing side.',
      'Recognise congruent triangles using SSS, SAS, ASA and RHS.',
      'Carry out ruler-and-compass constructions and describe reflections and rotations.',
    ],
    topics: [
      { id: 'lines-angles', title: 'Lines and Angles', summary: 'Angle pairs, transversals and parallel lines.', estimatedMinutes: 14 },
      { id: 'triangles', title: 'Triangles and their Properties', summary: 'Classification, angle sum and exterior angles.', estimatedMinutes: 14 },
      { id: 'pythagoras', title: 'Pythagoras Theorem', summary: 'Squares on the sides of a right triangle.', estimatedMinutes: 12 },
      { id: 'congruence', title: 'Congruence of Triangles', summary: 'SSS, SAS, ASA and RHS.', estimatedMinutes: 13 },
      { id: 'construction', title: 'Practical Geometry', summary: 'Compass and straightedge constructions.', estimatedMinutes: 16 },
      { id: 'symmetry', title: 'Symmetry and Reflection', summary: 'Mirror lines, rotational symmetry and order.', estimatedMinutes: 12 },
      { id: 'solids-views', title: '3D Shapes in 2D', summary: 'Faces, edges, vertices, nets and views.', estimatedMinutes: 12 },
      { id: 'polygons', title: 'Polygons', summary: 'Regular and irregular polygons and their angles.', estimatedMinutes: 10, optional: true },
      { id: 'circles', title: 'Circles', summary: 'Centre, radius, diameter and circumference.', estimatedMinutes: 10, optional: true },
    ],
  },
  {
    id: 'men7',
    classId: '7',
    index: 5,
    name: 'Mensuration',
    subtitle: 'Perimeter and area',
    color: 'var(--vis-blue-deep)',
    description:
      'Perimeter measures the boundary, area measures the surface. Change a dimension and watch which quantity responds and how.',
    objectives: [
      'Find the perimeter of squares, rectangles, triangles and regular polygons.',
      'Use C = 2πr and C = πd for circles.',
      'Apply area formulas for squares, rectangles, triangles, parallelograms and circles.',
      'Split composite figures and convert square units correctly.',
    ],
    topics: [
      { id: 'perimeter', title: 'Perimeter and Circumference', summary: 'The distance around a figure.', estimatedMinutes: 12 },
      { id: 'area', title: 'Area of Plane Figures', summary: 'Squares, rectangles, triangles and circles.', estimatedMinutes: 14 },
      { id: 'volume-surface', title: 'Volume and Surface Area', summary: 'Cubes and cuboids in three dimensions.', estimatedMinutes: 12, optional: true },
    ],
  },
  {
    id: 'data7',
    classId: '7',
    index: 6,
    name: 'Data Handling and Probability',
    subtitle: 'Statistics and chance',
    color: 'var(--vis-violet)',
    description:
      'Data becomes information when you organise it. Probability measures how often an outcome is expected, then checks that against what actually happens.',
    objectives: [
      'Build frequency tables with tallies and read bar graphs.',
      'Calculate mean, median and mode for a data set.',
      'List the outcomes of a simple random experiment.',
      'Distinguish experimental frequency from theoretical probability.',
    ],
    topics: [
      { id: 'statistics', title: 'Data Handling', summary: 'Frequency tables, graphs, mean, median and mode.', estimatedMinutes: 14 },
      { id: 'probability', title: 'Probability and Chance', summary: 'Outcomes, events and relative frequency.', estimatedMinutes: 13 },
    ],
  },
];

export const CLASS7_MODULE_BY_ID = Object.fromEntries(
  CLASS7_MODULES.map((m) => [m.id, m]),
) as Record<string, ModuleInfo>;

/** Topics a school may leave out of its Class 7 examination. */
export const CLASS7_OPTIONAL_TOPIC_KEYS: string[] = CLASS7_MODULES.flatMap((m) =>
  m.topics.filter((t) => t.optional).map((t) => `${m.id}:${t.id}`),
);

export const CLASS7_CORE_TOPIC_COUNT = CLASS7_MODULES.reduce(
  (sum, m) => sum + m.topics.filter((t) => !t.optional).length,
  0,
);

export const CLASS7_ALL_TOPIC_COUNT = CLASS7_MODULES.reduce((sum, m) => sum + m.topics.length, 0);

export function isClass7Module(id: string): boolean {
  return CLASS7_MODULES.some((m) => m.id === id);
}

export function isOptionalTopic(moduleId: ModuleId, topicId: string): boolean {
  return CLASS7_OPTIONAL_TOPIC_KEYS.includes(`${moduleId}:${topicId}`);
}

export function class7TopicTitle(moduleId: ModuleId, topicId: string): string {
  return CLASS7_MODULE_BY_ID[moduleId]?.topics.find((t) => t.id === topicId)?.title ?? topicId;
}
