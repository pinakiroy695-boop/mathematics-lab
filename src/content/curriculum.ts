import { CommonMistake, FormulaEntry, ModuleInfo, ModuleId } from '../types';
import { CLASS7_MODULES } from '../classes/class7/curriculum';
import { CLASS7_FORMULAS, CLASS7_MISTAKES } from '../classes/class7/reference';

export type { CommonMistake, FormulaEntry } from '../types';

export const MODULES: ModuleInfo[] = [
  {
    id: 'rational',
    index: 1,
    name: 'Rational Numbers',
    subtitle: 'Number line laboratory',
    description:
      'Every rational number has one exact place on the number line. Build that intuition by plotting, comparing and inserting fractions, then carry it into the four operations.',
    color: 'var(--vis-blue)',
    objectives: [
      'Represent positive and negative rational numbers on the number line.',
      'Write rational numbers in standard form and recognise equivalent fractions.',
      'Compare and order rational numbers using a common denominator or decimal values.',
      'Insert rational numbers between any two given rational numbers.',
      'Add, subtract, multiply and divide rational numbers accurately.',
    ],
    topics: [
      { id: 'equivalent', title: 'Equivalent rational numbers', summary: 'Recognise fractions that name the same value.', estimatedMinutes: 8 },
      { id: 'standard-form', title: 'Standard form', summary: 'Write rational numbers with a positive denominator in lowest terms.', estimatedMinutes: 9 },
      { id: 'compare', title: 'Comparing rational numbers', summary: 'Decide which of two rational numbers is greater.', estimatedMinutes: 10 },
      { id: 'order', title: 'Ordering rational numbers', summary: 'Arrange a set of rational numbers from least to greatest.', estimatedMinutes: 9 },
      { id: 'between', title: 'Rational numbers between two values', summary: 'Find values strictly inside an interval.', estimatedMinutes: 12 },
      { id: 'add-sub', title: 'Addition and subtraction', summary: 'Operate on fractions with different denominators.', estimatedMinutes: 12 },
      { id: 'mul-div', title: 'Multiplication and division', summary: 'Multiply and divide rational numbers including negatives.', estimatedMinutes: 12 },
      { id: 'simplify', title: 'Simplification', summary: 'Reduce rational numbers to their lowest terms.', estimatedMinutes: 8 },
    ],
  },
  {
    id: 'linear',
    index: 2,
    name: 'Linear Equations',
    subtitle: 'Balance laboratory',
    description:
      'An equation is a balanced scale. Every operation you perform must be performed on both sides. Watch the scale stay level as the solution appears.',
    color: 'var(--vis-orange)',
    objectives: [
      'Identify variables, constants and coefficients in a linear expression.',
      'Solve one-step and two-step equations using inverse operations.',
      'Collect variables on one side when they appear on both sides.',
      'Expand brackets and clear fractional coefficients before solving.',
      'Translate a word problem into an equation and verify the solution.',
    ],
    topics: [
      { id: 'one-step', title: 'One-step equations', summary: 'Undo a single operation.', estimatedMinutes: 8 },
      { id: 'two-step', title: 'Two-step equations', summary: 'Undo two operations in reverse order.', estimatedMinutes: 10 },
      { id: 'both-sides', title: 'Variables on both sides', summary: 'Collect the variable on one side first.', estimatedMinutes: 12 },
      { id: 'brackets', title: 'Equations with brackets', summary: 'Expand, then solve.', estimatedMinutes: 12 },
      { id: 'fractional', title: 'Fractional coefficients', summary: 'Clear denominators before solving.', estimatedMinutes: 12 },
      { id: 'negatives', title: 'Equations with negative values', summary: 'Keep the signs straight throughout.', estimatedMinutes: 10 },
      { id: 'word-problems', title: 'Word problems', summary: 'Build an equation from a situation.', estimatedMinutes: 14 },
      { id: 'verify', title: 'Verification of solutions', summary: 'Check a proposed value by substitution.', estimatedMinutes: 8 },
    ],
  },
  {
    id: 'quadrilaterals',
    index: 3,
    name: 'Understanding Quadrilaterals',
    subtitle: 'Polygon angle laboratory',
    description:
      'Geometry is relationships, not memorised numbers. Measure polygons, drag vertices, and watch the angle sums hold their ground.',
    color: 'var(--vis-green)',
    objectives: [
      'Classify polygons as convex, concave, regular or irregular.',
      'Use the interior angle sum (n − 2) × 180° and the exterior angle sum 360°.',
      'Calculate interior and exterior angles of regular polygons.',
      'Apply the properties of parallelograms, rectangles, rhombuses, squares, kites and trapeziums.',
      'Find unknown angles and side lengths in quadrilaterals.',
    ],
    topics: [
      { id: 'angle-sum', title: 'Interior angle sums', summary: 'Use (n − 2) × 180°.', estimatedMinutes: 9 },
      { id: 'exterior', title: 'Exterior angles', summary: 'Every convex polygon has exterior angles summing to 360°.', estimatedMinutes: 9 },
      { id: 'regular', title: 'Regular polygon angles', summary: 'Equal sides give equal angles.', estimatedMinutes: 10 },
      { id: 'missing-angle', title: 'Missing polygon angles', summary: 'Use the angle sum to find an unknown.', estimatedMinutes: 10 },
      { id: 'quad-properties', title: 'Quadrilateral angle properties', summary: 'Angle facts inside a quadrilateral.', estimatedMinutes: 10 },
      { id: 'parallelogram', title: 'Parallelogram problems', summary: 'Opposite and adjacent angle relationships.', estimatedMinutes: 12 },
      { id: 'special-quads', title: 'Rectangles, rhombuses and squares', summary: 'Special cases and their diagonals.', estimatedMinutes: 11 },
      { id: 'side-lengths', title: 'Unknown side lengths', summary: 'Use equal and parallel sides.', estimatedMinutes: 10 },
      { id: 'mixed', title: 'Mixed geometry problems', summary: 'Combine several properties.', estimatedMinutes: 13 },
    ],
  },
  {
    id: 'algebra',
    index: 4,
    name: 'Algebraic Expressions',
    subtitle: 'Tile studio',
    description:
      'Algebra is arithmetic with structure. Build expressions from tiles, expand identities, and see why the short multiplication formulas always work.',
    color: 'var(--vis-red)',
    objectives: [
      'Identify terms, coefficients and constants in an expression.',
      'Distinguish like terms and combine them correctly.',
      'Add, subtract and multiply algebraic expressions.',
      'Expand products of binomials and verify algebraic identities.',
      'Substitute values and factorise simple expressions.',
    ],
    topics: [
      { id: 'terms', title: 'Terms and coefficients', summary: 'Read the structure of an expression.', estimatedMinutes: 8 },
      { id: 'like-terms', title: 'Like and unlike terms', summary: 'Decide what can be combined.', estimatedMinutes: 8 },
      { id: 'add-sub', title: 'Adding and subtracting expressions', summary: 'Collect like terms across brackets.', estimatedMinutes: 11 },
      { id: 'monomial-product', title: 'Multiplying monomials', summary: 'Multiply coefficients and add exponents.', estimatedMinutes: 9 },
      { id: 'binomial-product', title: 'Multiplying binomials', summary: 'Every term meets every term.', estimatedMinutes: 12 },
      { id: 'expansion', title: 'Polynomial expansion', summary: 'Expand and simplify longer products.', estimatedMinutes: 12 },
      { id: 'identities', title: 'Algebraic identities', summary: 'Use the standard identities with confidence.', estimatedMinutes: 12 },
      { id: 'substitution', title: 'Substitution', summary: 'Evaluate an expression for given values.', estimatedMinutes: 9 },
      { id: 'factorisation', title: 'Factorisation', summary: 'Take out common factors.', estimatedMinutes: 12 },
    ],
  },
  {
    id: 'mensuration',
    index: 5,
    name: 'Mensuration',
    subtitle: 'Area and volume visualiser',
    description:
      'Surface area is the skin, volume is the space inside. Rotate the solids, change their dimensions, and watch the formulas respond.',
    color: 'var(--vis-blue-deep)',
    objectives: [
      'Distinguish lateral, curved and total surface area.',
      'Apply the surface area and volume formulas for cube, cuboid, cylinder, cone and sphere.',
      'Find a missing dimension from a given surface area or volume.',
      'Convert between compatible units before calculating.',
      'Solve real-world problems involving single and combined solids.',
    ],
    topics: [
      { id: 'cube', title: 'Cube', summary: 'Surface area and volume from one edge.', estimatedMinutes: 9 },
      { id: 'cuboid', title: 'Cuboid', summary: 'Three dimensions, six rectangular faces.', estimatedMinutes: 10 },
      { id: 'cylinder', title: 'Cylinder', summary: 'Curved surface plus two circular ends.', estimatedMinutes: 11 },
      { id: 'cone', title: 'Cone', summary: 'Slant height links radius and height.', estimatedMinutes: 12 },
      { id: 'sphere', title: 'Sphere', summary: 'Surface area and volume from the radius.', estimatedMinutes: 10 },
      { id: 'missing-dimension', title: 'Missing dimensions', summary: 'Work backwards from area or volume.', estimatedMinutes: 12 },
      { id: 'unit-conversion', title: 'Units and conversion', summary: 'Keep mm, cm and m consistent.', estimatedMinutes: 9 },
      { id: 'word-problems', title: 'Real-world problems', summary: 'Tanks, tents, tins and paint.', estimatedMinutes: 13 },
      { id: 'combined', title: 'Combined solids', summary: 'Add or subtract the parts.', estimatedMinutes: 14 },
    ],
  },
  {
    id: 'exponents',
    index: 6,
    name: 'Exponents & Comparing Quantities',
    subtitle: 'Powers and percentages laboratory',
    description:
      'Two linked chapters: the laws that govern powers, and the percentages that govern money. Both are about proportional change.',
    color: 'var(--vis-violet)',
    objectives: [
      'Use the laws of exponents with integer exponents.',
      'Interpret zero and negative exponents correctly.',
      'Convert between standard form and usual form.',
      'Calculate percentage increase, decrease, discount, profit, loss and tax.',
      'Compute compound interest and read a year-by-year schedule.',
    ],
    topics: [
      { id: 'laws', title: 'Laws of exponents', summary: 'Product, quotient and power rules.', estimatedMinutes: 9 },
      { id: 'simplification', title: 'Simplifying with exponents', summary: 'Combine several laws in one expression.', estimatedMinutes: 12 },
      { id: 'negative-exponents', title: 'Negative exponents', summary: 'Reciprocals and sign care.', estimatedMinutes: 9 },
      { id: 'standard-form', title: 'Standard form', summary: 'Write a × 10ⁿ with 1 ≤ |a| < 10.', estimatedMinutes: 10 },
      { id: 'usual-form', title: 'Usual form', summary: 'Convert standard form back to ordinary numbers.', estimatedMinutes: 9 },
      { id: 'percentage', title: 'Percentage increase and decrease', summary: 'Find the change as a percentage.', estimatedMinutes: 10 },
      { id: 'discount', title: 'Discount', summary: 'Marked price to selling price.', estimatedMinutes: 9 },
      { id: 'profit-loss', title: 'Profit and loss', summary: 'Cost price, selling price, percentage.', estimatedMinutes: 11 },
      { id: 'tax', title: 'Tax and GST', summary: 'Add a percentage charge to a price.', estimatedMinutes: 9 },
      { id: 'compound-interest', title: 'Compound interest', summary: 'Interest on interest.', estimatedMinutes: 13 },
    ],
  },
];

/** Every module from both classes, keyed by its unique module id. */
export const ALL_MODULES: ModuleInfo[] = [...MODULES, ...CLASS7_MODULES];

export const MODULE_BY_ID: Record<ModuleId, ModuleInfo> = Object.fromEntries(
  ALL_MODULES.map((m) => [m.id, m]),
) as Record<ModuleId, ModuleInfo>;

export function getModule(id: string | undefined): ModuleInfo | undefined {
  return ALL_MODULES.find((m) => m.id === id);
}

export function getTopic(moduleId: ModuleId, topicId: string) {
  return MODULE_BY_ID[moduleId]?.topics.find((t) => t.id === topicId);
}

export function topicKey(moduleId: ModuleId, topicId: string): string {
  return `${moduleId}:${topicId}`;
}

export function parseTopicKey(key: string): { moduleId: ModuleId; topicId: string } | null {
  const [moduleId, topicId] = key.split(':');
  if (!moduleId || !topicId) return null;
  if (!MODULE_BY_ID[moduleId as ModuleId]) return null;
  return { moduleId: moduleId as ModuleId, topicId };
}

/** A topic is complete after answering enough questions well. */
export const TOPIC_COMPLETION_MIN_QUESTIONS = 6;
export const TOPIC_COMPLETION_ACCURACY = 70;

export const FORMULA_LIBRARY: FormulaEntry[] = [
  { id: 'rat-std', moduleId: 'rational', title: 'Standard form of a rational number', latex: '\\frac{p}{q},\\ q > 0,\\ \\gcd(p,q)=1', note: 'Denominator positive, numerator and denominator with no common factor.', tags: ['standard form'] },
  { id: 'rat-add', moduleId: 'rational', title: 'Adding rational numbers', latex: '\\frac{a}{b} + \\frac{c}{d} = \\frac{ad + bc}{bd}', note: 'Use the LCM of the denominators for smaller numbers.', tags: ['addition'] },
  { id: 'rat-mul', moduleId: 'rational', title: 'Multiplying rational numbers', latex: '\\frac{a}{b} \\times \\frac{c}{d} = \\frac{ac}{bd}', note: 'Cancel common factors before multiplying.', tags: ['multiplication'] },
  { id: 'rat-between', moduleId: 'rational', title: 'A number between two rationals', latex: '\\frac{a}{b} < \\frac{1}{2}\\left(\\frac{a}{b}+\\frac{c}{d}\\right) < \\frac{c}{d}', note: 'The average is always strictly between the two values.', tags: ['between'] },
  { id: 'lin-transpose', moduleId: 'linear', title: 'Transposition', latex: 'a + x = b \\;\\Rightarrow\\; x = b - a', note: 'Moving a term across the equals sign reverses its sign.', tags: ['equations'] },
  { id: 'lin-solve', moduleId: 'linear', title: 'Solving ax + b = c', latex: 'x = \\frac{c - b}{a},\\ a \\neq 0', note: 'Undo the addition, then undo the multiplication.', tags: ['equations'] },
  { id: 'geo-int', moduleId: 'quadrilaterals', title: 'Interior angle sum', latex: '(n - 2) \\times 180^{\\circ}', note: 'n is the number of sides.', tags: ['angles'] },
  { id: 'geo-ext', moduleId: 'quadrilaterals', title: 'Exterior angle sum', latex: '\\sum \\text{exterior angles} = 360^{\\circ}', note: 'True for every convex polygon.', tags: ['angles'] },
  { id: 'geo-reg', moduleId: 'quadrilaterals', title: 'Regular polygon angles', latex: '\\text{interior} = \\frac{(n-2)180^{\\circ}}{n},\\quad \\text{exterior} = \\frac{360^{\\circ}}{n}', note: 'Interior + exterior = 180°.', tags: ['regular'] },
  { id: 'alg-sq1', moduleId: 'algebra', title: 'Square of a sum', latex: '(a+b)^2 = a^2 + 2ab + b^2', note: 'Both middle terms are equal.', tags: ['identities'] },
  { id: 'alg-sq2', moduleId: 'algebra', title: 'Square of a difference', latex: '(a-b)^2 = a^2 - 2ab + b^2', note: 'Only the middle sign changes.', tags: ['identities'] },
  { id: 'alg-diff', moduleId: 'algebra', title: 'Difference of squares', latex: '(a+b)(a-b) = a^2 - b^2', note: 'The cross terms cancel.', tags: ['identities'] },
  { id: 'alg-xaxb', moduleId: 'algebra', title: 'Product of two binomials', latex: '(x+a)(x+b) = x^2 + (a+b)x + ab', note: 'Sum of the constants, product of the constants.', tags: ['identities'] },
  { id: 'men-cube', moduleId: 'mensuration', title: 'Cube', latex: '\\text{LSA}=4a^2,\\quad \\text{TSA}=6a^2,\\quad V=a^3', note: 'All edges equal.', tags: ['cube'] },
  { id: 'men-cuboid', moduleId: 'mensuration', title: 'Cuboid', latex: '\\text{LSA}=2h(l+b),\\quad \\text{TSA}=2(lb+bh+hl),\\quad V=lbh', note: 'Lateral area uses four side faces.', tags: ['cuboid'] },
  { id: 'men-cyl', moduleId: 'mensuration', title: 'Cylinder', latex: '\\text{CSA}=2\\pi rh,\\quad \\text{TSA}=2\\pi r(r+h),\\quad V=\\pi r^2h', note: 'Includes the two circular ends in TSA.', tags: ['cylinder'] },
  { id: 'men-cone', moduleId: 'mensuration', title: 'Cone', latex: 'l=\\sqrt{r^2+h^2},\\quad \\text{CSA}=\\pi rl,\\quad V=\\tfrac{1}{3}\\pi r^2h', note: 'Slant height is not the height.', tags: ['cone'] },
  { id: 'men-sphere', moduleId: 'mensuration', title: 'Sphere', latex: '\\text{SA}=4\\pi r^2,\\quad V=\\tfrac{4}{3}\\pi r^3', note: 'A sphere has one curved surface.', tags: ['sphere'] },
  { id: 'exp-laws', moduleId: 'exponents', title: 'Laws of exponents', latex: 'a^m a^n = a^{m+n},\\quad \\frac{a^m}{a^n}=a^{m-n},\\quad (a^m)^n=a^{mn}', note: 'Same base, combine exponents.', tags: ['exponents'] },
  { id: 'exp-neg', moduleId: 'exponents', title: 'Zero and negative exponents', latex: 'a^0 = 1,\\quad a^{-n} = \\frac{1}{a^n}\\ (a \\neq 0)', note: '0⁰ is undefined.', tags: ['exponents'] },
  { id: 'exp-std', moduleId: 'exponents', title: 'Standard form', latex: 'a \\times 10^n,\\quad 1 \\leq |a| < 10', note: 'n is an integer.', tags: ['standard form'] },
  { id: 'cmp-ci', moduleId: 'exponents', title: 'Compound interest', latex: 'A = P\\left(1 + \\frac{r}{n}\\right)^{nt},\\quad \\text{CI} = A - P', note: 'r is the annual rate as a decimal.', tags: ['interest'] },
  { id: 'cmp-discount', moduleId: 'exponents', title: 'Discount', latex: '\\text{SP} = \\text{MP}\\left(1 - \\frac{d}{100}\\right)', note: 'd is the discount percentage.', tags: ['discount'] },
  { id: 'cmp-profit', moduleId: 'exponents', title: 'Profit percentage', latex: '\\text{Profit}\\% = \\frac{\\text{SP} - \\text{CP}}{\\text{CP}} \\times 100', note: 'Always calculated on the cost price.', tags: ['profit'] },
  ...CLASS7_FORMULAS,
];

export const COMMON_MISTAKES: CommonMistake[] = [
  { moduleId: 'rational', mistake: 'Adding numerators and denominators separately: 1/2 + 1/3 = 2/5.', correction: 'Use a common denominator: 1/2 + 1/3 = 3/6 + 2/6 = 5/6.' },
  { moduleId: 'rational', mistake: 'Writing a negative denominator, e.g. 3/−5.', correction: 'Move the sign to the numerator: 3/−5 = −3/5.' },
  { moduleId: 'rational', mistake: 'Assuming −3/4 is greater than −1/2 because 3 > 1.', correction: 'On the number line −0.75 lies to the left of −0.5, so −3/4 < −1/2.' },
  { moduleId: 'linear', mistake: 'Adding 5 to one side only.', correction: 'Every operation must be applied to both sides to preserve equality.' },
  { moduleId: 'linear', mistake: 'Forgetting to distribute a negative sign: −(x − 3) = −x − 3.', correction: 'Multiply every term inside: −(x − 3) = −x + 3.' },
  { moduleId: 'linear', mistake: 'Dividing by a fraction without flipping it.', correction: 'Dividing by 2/3 is multiplying by 3/2.' },
  { moduleId: 'quadrilaterals', mistake: 'Using 360° as the interior angle sum of every polygon.', correction: 'Interior angles sum to (n − 2) × 180°; only a quadrilateral gives 360°.' },
  { moduleId: 'quadrilaterals', mistake: 'Calling every quadrilateral with equal sides a square.', correction: 'A rhombus also has equal sides but its angles are not 90°.' },
  { moduleId: 'quadrilaterals', mistake: 'Assuming diagonals of every parallelogram are equal.', correction: 'Diagonals are equal only in rectangles and squares.' },
  { moduleId: 'algebra', mistake: 'Writing (a + b)² = a² + b².', correction: 'The middle term 2ab is missing: (a + b)² = a² + 2ab + b².' },
  { moduleId: 'algebra', mistake: 'Combining unlike terms, e.g. 3x + 4 = 7x.', correction: 'Only like terms combine: 3x + 4 cannot be simplified further.' },
  { moduleId: 'algebra', mistake: 'Multiplying coefficients but forgetting to add exponents.', correction: 'x² · x³ = x⁵, not x⁶.' },
  { moduleId: 'mensuration', mistake: 'Using slant height as the height of a cone.', correction: 'Volume uses the perpendicular height h; CSA uses the slant height l.' },
  { moduleId: 'mensuration', mistake: 'Mixing cm and m in one calculation.', correction: 'Convert all dimensions to the same unit before substituting.' },
  { moduleId: 'mensuration', mistake: 'Reporting surface area in cm³.', correction: 'Area uses square units (cm²); volume uses cubic units (cm³).' },
  { moduleId: 'exponents', mistake: 'Writing 2³ × 2⁴ = 4⁷.', correction: 'The base stays the same: 2³ × 2⁴ = 2⁷.' },
  { moduleId: 'exponents', mistake: 'Writing 2⁻³ as a negative number.', correction: '2⁻³ = 1/2³ = 1/8, which is positive.' },
  { moduleId: 'exponents', mistake: 'Calculating profit percentage on the selling price.', correction: 'Profit and loss percentages use the cost price as the base.' },
  { moduleId: 'exponents', mistake: 'Using simple interest for compound interest questions.', correction: 'Each period earns interest on the previous balance, not just the principal.' },
  ...CLASS7_MISTAKES,
];
