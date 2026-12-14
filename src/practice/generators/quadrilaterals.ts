import { Difficulty, Question } from '../../types';
import { Rng } from '../../mathematics/random';
import { interiorAngleSum, regularExteriorAngle, regularInteriorAngle } from '../../mathematics/geometry';
import { makeQuestion, num } from './common';

export function generateAngleSum(rng: Rng, difficulty: Difficulty): Question {
  const n = difficulty === 'easy' ? rng.int(4, 7) : difficulty === 'medium' ? rng.int(5, 10) : rng.int(7, 15);
  const sum = interiorAngleSum(n);
  if (difficulty === 'hard' && rng.bool(0.5)) {
    return makeQuestion({
      moduleId: 'quadrilaterals',
      topicId: 'angle-sum',
      difficulty,
      type: 'integer',
      prompt: `The interior angles of a polygon add up to $${sum}^{\\circ}$. How many sides does the polygon have?`,
      answer: { kind: 'numeric', value: n, tolerance: 0 },
      hints: [
        'Use the formula (n − 2) × 180°.',
        `Divide ${sum} by 180, then add 2.`,
      ],
      solution: [
        { title: 'Write the formula', latex: '(n - 2) \\times 180 = ' + sum },
        { title: 'Divide by 180', latex: `n - 2 = ${sum / 180}` },
        { title: 'Add 2', latex: `n = ${n}` },
      ],
      rule: 'Interior angle sum = (n − 2) × 180°.',
    });
  }
  return makeQuestion({
    moduleId: 'quadrilaterals',
    topicId: 'angle-sum',
    difficulty,
    type: 'angle',
    prompt: `Find the sum of the interior angles of a polygon with $${n}$ sides.`,
    answer: { kind: 'angle', value: sum, tolerance: 0 },
    hints: [
      'A polygon can be divided into (n − 2) triangles.',
      `Each triangle contributes 180°, so the sum is ${n - 2} × 180°.`,
    ],
    solution: [
      { title: 'Use the formula', latex: '(n - 2) \\times 180^{\\circ}' },
      { title: 'Substitute', latex: `(${n} - 2) \\times 180^{\\circ} = ${n - 2} \\times 180^{\\circ}` },
      { title: 'Answer', latex: `${sum}^{\\circ}` },
    ],
    rule: 'Interior angle sum = (n − 2) × 180°.',
  });
}

export function generateExterior(rng: Rng, difficulty: Difficulty): Question {
  const clean = [4, 5, 6, 8, 9, 10, 12, 15, 18];
  const n = difficulty === 'easy' ? rng.pick([4, 5, 6, 8, 9, 10]) : difficulty === 'medium' ? rng.pick([5, 6, 8, 9, 10, 12]) : rng.pick(clean);
  const each = regularExteriorAngle(n);
  if (difficulty === 'hard' && rng.bool(0.5)) {
    const sides = rng.pick(clean);
    const angle = regularExteriorAngle(sides);
    return makeQuestion({
      moduleId: 'quadrilaterals',
      topicId: 'exterior',
      difficulty,
      type: 'integer',
      prompt: `Each exterior angle of a regular polygon is $${num(angle, 2)}^{\\circ}$. How many sides does it have?`,
      answer: { kind: 'numeric', value: sides, tolerance: 0 },
      hints: ['The exterior angles of any convex polygon add up to 360°.', `Divide 360 by ${num(angle, 2)}.`],
      solution: [
        { title: 'Use the exterior angle sum', latex: `n = \\frac{360^{\\circ}}{${num(angle, 2)}^{\\circ}}` },
        { title: 'Answer', latex: `n = ${sides}` },
      ],
      rule: 'For a regular polygon, each exterior angle = 360°/n.',
    });
  }
  return makeQuestion({
    moduleId: 'quadrilaterals',
    topicId: 'exterior',
    difficulty,
    type: 'angle',
    prompt: `Find each exterior angle of a regular polygon with $${n}$ sides.`,
    answer: { kind: 'angle', value: each },
    hints: ['Exterior angles of a convex polygon always add to 360°.', 'For a regular polygon they are all equal.'],
    solution: [
      { title: 'Use the rule', latex: '\\text{each exterior angle} = \\frac{360^{\\circ}}{n}' },
      { title: 'Substitute', latex: `\\frac{360^{\\circ}}{${n}} = ${num(each)}^{\\circ}` },
    ],
    rule: 'Sum of exterior angles = 360°, always.',
  });
}

export function generateRegular(rng: Rng, difficulty: Difficulty): Question {
  const clean = [5, 6, 8, 9, 10, 12, 15, 18];
  const n = difficulty === 'easy' ? rng.pick([4, 5, 6, 8, 9, 10]) : difficulty === 'medium' ? rng.pick([5, 6, 8, 9, 10, 12]) : rng.pick(clean);
  const each = regularInteriorAngle(n);
  if (difficulty === 'hard' && rng.bool(0.45)) {
    const sides = rng.pick(clean);
    const angle = regularInteriorAngle(sides);
    return makeQuestion({
      moduleId: 'quadrilaterals',
      topicId: 'regular',
      difficulty,
      type: 'integer',
      prompt: `Each interior angle of a regular polygon measures $${num(angle, 1)}^{\\circ}$. Find the number of sides.`,
      answer: { kind: 'numeric', value: sides, tolerance: 0 },
      hints: [
        'Interior + exterior = 180°.',
        `The exterior angle is ${num(180 - angle, 1)}°. Divide 360 by it.`,
      ],
      solution: [
        { title: 'Find one exterior angle', latex: `180^{\\circ} - ${num(angle, 1)}^{\\circ} = ${num(180 - angle, 1)}^{\\circ}` },
        { title: 'Use the exterior angle sum', latex: `n = \\frac{360}{${num(180 - angle, 1)}} = ${sides}` },
      ],
      rule: 'Each interior angle of a regular n-gon = (n − 2) × 180° / n.',
    });
  }
  return makeQuestion({
    moduleId: 'quadrilaterals',
    topicId: 'regular',
    difficulty,
    type: 'angle',
    prompt: `Find each interior angle of a regular polygon with $${n}$ sides.`,
    answer: { kind: 'angle', value: each, tolerance: 0.05 },
    hints: [
      'First find the interior angle sum.',
      `The sum is ${interiorAngleSum(n)}°, shared equally between ${n} angles.`,
    ],
    solution: [
      { title: 'Interior angle sum', latex: `(${n} - 2) \\times 180^{\\circ} = ${interiorAngleSum(n)}^{\\circ}` },
      { title: 'Divide equally', latex: `\\frac{${interiorAngleSum(n)}^{\\circ}}{${n}} = ${num(each)}^{\\circ}` },
    ],
    rule: 'Regular polygons have equal angles and equal sides.',
  });
}

export function generateMissingAngle(rng: Rng, difficulty: Difficulty): Question {
  const usePentagon = difficulty === 'hard' && rng.bool(0.5);
  if (usePentagon) {
    const total = 540;
    let angles: number[] = [];
    let missing = 0;
    for (let attempt = 0; attempt < 40; attempt++) {
      angles = [rng.int(85, 125), rng.int(85, 125), rng.int(85, 125), rng.int(85, 125)];
      missing = total - angles.reduce((s, a) => s + a, 0);
      if (missing >= 70 && missing <= 150) break;
    }
    if (missing < 55 || missing > 160) {
      angles = [100, 110, 120, 90];
      missing = total - 420;
    }
    return makeQuestion({
      moduleId: 'quadrilaterals',
      topicId: 'missing-angle',
      difficulty,
      type: 'angle',
      prompt: `Four angles of a pentagon measure ${angles.map((a) => `$${a}^{\\circ}$`).join(', ')}. Find the fifth angle.`,
      answer: { kind: 'angle', value: missing, tolerance: 0.1 },
      hints: [
        'The interior angles of a pentagon add to 540°.',
        `Add the four known angles: ${angles.reduce((s, a) => s + a, 0)}°.`,
      ],
      solution: [
        { title: 'Angle sum of a pentagon', latex: '(5 - 2) \\times 180^{\\circ} = 540^{\\circ}' },
        { title: 'Add the known angles', latex: angles.join(' + ') + ` = ${angles.reduce((s, a) => s + a, 0)}` },
        { title: 'Subtract', latex: `540^{\\circ} - ${angles.reduce((s, a) => s + a, 0)}^{\\circ} = ${missing}^{\\circ}` },
      ],
      rule: 'The sum of the interior angles is fixed by the number of sides.',
    });
  }
  const total = 360;
  const a1 = rng.int(60, 130);
  const a2 = rng.int(55, 125);
  const a3 = rng.int(60, 130);
  const missing = total - a1 - a2 - a3;
  return makeQuestion({
    moduleId: 'quadrilaterals',
    topicId: 'missing-angle',
    difficulty,
    type: 'angle',
    prompt: `Three angles of a quadrilateral are $${a1}^{\\circ}$, $${a2}^{\\circ}$ and $${a3}^{\\circ}$. Find the fourth angle.`,
    answer: { kind: 'angle', value: missing, tolerance: 0.1 },
    hints: ['The four angles of a quadrilateral add to 360°.', `First add the three known angles.`],
    solution: [
      { title: 'Angle sum of a quadrilateral', latex: '360^{\\circ}' },
      { title: 'Add the known angles', latex: `${a1} + ${a2} + ${a3} = ${a1 + a2 + a3}` },
      { title: 'Subtract from 360°', latex: `360^{\\circ} - ${a1 + a2 + a3}^{\\circ} = ${missing}^{\\circ}` },
    ],
    rule: 'The interior angles of any quadrilateral add up to 360°.',
  });
}

export function generateQuadProperties(rng: Rng, difficulty: Difficulty): Question {
  const shape = rng.pick(['Parallelogram', 'Rhombus', 'Rectangle', 'Square', 'Kite', 'Trapezium']);
  const optionSets: Record<string, { correct: string; options: string[] }> = {
    Parallelogram: {
      correct: 'Both pairs of opposite sides are parallel.',
      options: [
        'Both pairs of opposite sides are parallel.',
        'All four angles are right angles.',
        'All four sides are equal.',
        'The diagonals are equal in length.',
      ],
    },
    Rhombus: {
      correct: 'All four sides are equal.',
      options: [
        'All four sides are equal.',
        'All four angles are equal.',
        'The diagonals are equal in length.',
        'Exactly one pair of sides is parallel.',
      ],
    },
    Rectangle: {
      correct: 'The diagonals are equal in length.',
      options: [
        'The diagonals are equal in length.',
        'All four sides are equal.',
        'The diagonals intersect at right angles.',
        'Exactly one pair of sides is parallel.',
      ],
    },
    Square: {
      correct: 'All four sides are equal and all four angles are right angles.',
      options: [
        'All four sides are equal and all four angles are right angles.',
        'All four sides are equal but the angles are not right angles.',
        'Opposite angles are equal but sides may differ.',
        'Exactly one pair of opposite sides is parallel.',
      ],
    },
    Kite: {
      correct: 'Two pairs of adjacent sides are equal.',
      options: [
        'Two pairs of adjacent sides are equal.',
        'Both pairs of opposite sides are parallel.',
        'All four angles are equal.',
        'The diagonals are equal in length.',
      ],
    },
    Trapezium: {
      correct: 'Exactly one pair of opposite sides is parallel.',
      options: [
        'Exactly one pair of opposite sides is parallel.',
        'Both pairs of opposite sides are parallel.',
        'All four sides are equal.',
        'All four angles are right angles.',
      ],
    },
  };
  const set = optionSets[shape];
  const shuffled = rng.shuffle(set.options);
  const index = shuffled.indexOf(set.correct);
  return makeQuestion({
    moduleId: 'quadrilaterals',
    topicId: 'quad-properties',
    difficulty,
    type: 'mcq',
    prompt: `Which statement is always true for a ${shape.toLowerCase()}?`,
    choices: shuffled,
    answer: { kind: 'choice', index },
    hints: [
      'A property of a special quadrilateral need not hold for the whole family.',
      'Think about which statement follows from the definition of the shape.',
    ],
    solution: [
      { title: 'Correct property', latex: `\\text{${shape}: } ${set.correct}` },
      {
        title: 'Why the others fail',
        detail: 'Each other option describes a different special quadrilateral or adds a condition that is not required.',
      },
    ],
    rule: 'Special quadrilaterals inherit the properties of their family and add their own.',
  });
}

export function generateParallelogram(rng: Rng, difficulty: Difficulty): Question {
  const mode = rng.int(0, 2);
  if (mode === 0) {
    const a = rng.int(45, 135);
    const adjacent = 180 - a;
    return makeQuestion({
      moduleId: 'quadrilaterals',
      topicId: 'parallelogram',
      difficulty,
      type: 'angle',
      prompt: `In parallelogram $ABCD$, $\\angle A = ${a}^{\\circ}$. Find $\\angle B$.`,
      answer: { kind: 'angle', value: adjacent, tolerance: 0.1 },
      hints: [
        'Adjacent angles in a parallelogram are co-interior angles between parallel sides.',
        'Co-interior angles add up to 180°.',
      ],
      solution: [
        { title: 'Use the adjacent angle property', latex: `\\angle A + \\angle B = 180^{\\circ}` },
        { title: 'Substitute', latex: `${a}^{\\circ} + \\angle B = 180^{\\circ}` },
        { title: 'Answer', latex: `\\angle B = ${adjacent}^{\\circ}` },
      ],
      rule: 'Adjacent angles of a parallelogram are supplementary.',
    });
  }
  if (mode === 1) {
    const ratioA = rng.int(1, 4);
    const ratioB = ratioA + rng.int(1, 3);
    const unit = 180 / (ratioA + ratioB);
    const angleB = ratioB * unit;
    return makeQuestion({
      moduleId: 'quadrilaterals',
      topicId: 'parallelogram',
      difficulty,
      type: 'angle',
      prompt: `Two adjacent angles of a parallelogram are in the ratio $${ratioA} : ${ratioB}$. Find the larger angle.`,
      answer: { kind: 'angle', value: angleB, tolerance: 0.1 },
      hints: [
        'Adjacent angles of a parallelogram add to 180°.',
        `The angles are ${ratioA}k and ${ratioB}k, so ${ratioA + ratioB}k = 180.`,
      ],
      solution: [
        { title: 'Let the angles be', latex: `${ratioA}k \\text{ and } ${ratioB}k` },
        { title: 'Adjacent angles are supplementary', latex: `${ratioA + ratioB}k = 180^{\\circ} \\Rightarrow k = ${num(unit)}^{\\circ}` },
        { title: 'Larger angle', latex: `${ratioB} \\times ${num(unit)} = ${num(angleB)}^{\\circ}` },
      ],
      rule: 'Adjacent angles of a parallelogram sum to 180°.',
    });
  }
  const a = rng.int(50, 120);
  return makeQuestion({
    moduleId: 'quadrilaterals',
    topicId: 'parallelogram',
    difficulty,
    type: 'angle',
    prompt: `In parallelogram $ABCD$, $\\angle A = ${a}^{\\circ}$. Find the sum $\\angle B + \\angle D$.`,
    answer: { kind: 'angle', value: 2 * (180 - a), tolerance: 0.1 },
    hints: [
      'Opposite angles of a parallelogram are equal.',
      `∠B = ${180 - a}° and ∠D = ∠B.`,
    ],
    solution: [
      { title: 'Adjacent angle', latex: `\\angle B = 180^{\\circ} - ${a}^{\\circ} = ${180 - a}^{\\circ}` },
      { title: 'Opposite angles are equal', latex: `\\angle D = \\angle B = ${180 - a}^{\\circ}` },
      { title: 'Add them', latex: `${180 - a}^{\\circ} + ${180 - a}^{\\circ} = ${2 * (180 - a)}^{\\circ}` },
    ],
    rule: 'Opposite angles of a parallelogram are equal.',
    marks: 2,
  });
}

export function generateSpecialQuads(rng: Rng, difficulty: Difficulty): Question {
  const statements = [
    { s: 'Every square is a rectangle.', v: true, why: 'A square has four right angles and opposite sides equal, so it satisfies the definition of a rectangle.' },
    { s: 'Every rectangle is a square.', v: false, why: 'A rectangle need not have all four sides equal.' },
    { s: 'Every rhombus is a parallelogram.', v: true, why: 'A rhombus has two pairs of parallel opposite sides because all sides are equal.' },
    { s: 'Every parallelogram is a rhombus.', v: false, why: 'A parallelogram may have adjacent sides of different lengths.' },
    { s: 'The diagonals of a rectangle are equal.', v: true, why: 'Both diagonals are hypotenuses of congruent right triangles.' },
    { s: 'The diagonals of every parallelogram bisect each other.', v: true, why: 'The diagonals of a parallelogram always bisect one another.' },
    { s: 'The diagonals of a kite are perpendicular.', v: true, why: 'The symmetry diagonal is perpendicular to the other diagonal.' },
    { s: 'A trapezium has two pairs of parallel sides.', v: false, why: 'A trapezium has exactly one pair of parallel sides.' },
  ];
  const item = rng.pick(statements);
  return makeQuestion({
    moduleId: 'quadrilaterals',
    topicId: 'special-quads',
    difficulty,
    type: 'truefalse',
    prompt: `True or false: ${item.s}`,
    answer: { kind: 'boolean', value: item.v },
    hints: [
      'Test the statement against the definition of the shape.',
      'One counterexample is enough to make a statement false.',
    ],
    solution: [{ title: 'Reasoning', detail: item.why }],
    rule: 'A statement about all shapes needs a proof; a counterexample disproves it.',
  });
}

export function generateSideLengths(rng: Rng, difficulty: Difficulty): Question {
  const mode = rng.int(0, 2);
  if (mode === 0) {
    const base = rng.int(5, 16);
    const side = rng.int(3, 14);
    return makeQuestion({
      moduleId: 'quadrilaterals',
      topicId: 'side-lengths',
      difficulty,
      type: 'numeric',
      prompt: `A parallelogram has adjacent sides $${base}\\text{ cm}$ and $${side}\\text{ cm}$. Find its perimeter in cm.`,
      answer: { kind: 'numeric', value: 2 * (base + side), tolerance: 0 },
      hints: ['Opposite sides of a parallelogram are equal.', 'Perimeter = 2 × (sum of adjacent sides).'],
      solution: [
        { title: 'Perimeter formula', latex: 'P = 2(a + b)' },
        { title: 'Substitute', latex: `P = 2(${base} + ${side}) = ${2 * (base + side)}\\text{ cm}` },
      ],
      rule: 'A parallelogram has two pairs of equal opposite sides.',
    });
  }
  if (mode === 1) {
    const perimeter = rng.int(5, 20) * 4;
    return makeQuestion({
      moduleId: 'quadrilaterals',
      topicId: 'side-lengths',
      difficulty,
      type: 'unit',
      unit: 'cm',
      prompt: `The perimeter of a rhombus is $${perimeter}\\text{ cm}$. Find the length of one side.`,
      answer: { kind: 'unit', value: perimeter / 4, unit: 'cm', tolerance: 0 },
      hints: ['All four sides of a rhombus are equal.', `Divide ${perimeter} by 4.`],
      solution: [
        { title: 'All sides are equal', latex: `4s = ${perimeter}` },
        { title: 'Divide by 4', latex: `s = ${perimeter / 4}\\text{ cm}` },
      ],
      rule: 'Perimeter of a rhombus = 4 × side.',
    });
  }
  const x = rng.int(3, 9);
  return makeQuestion({
    moduleId: 'quadrilaterals',
    topicId: 'side-lengths',
    difficulty,
    type: 'integer',
    prompt: `In parallelogram $ABCD$, $AB = 3x + 2$ and $CD = ${3 * x + 2}$. Find $x$.`,
    answer: { kind: 'numeric', value: x, tolerance: 0 },
    hints: ['AB and CD are opposite sides, so they are equal.', `Solve 3x + 2 = ${3 * x + 2}.`],
    solution: [
      { title: 'Opposite sides are equal', latex: `3x + 2 = ${3 * x + 2}` },
      { title: 'Solve', latex: `3x = ${3 * x} \\Rightarrow x = ${x}` },
    ],
    rule: 'Opposite sides of a parallelogram are equal in length.',
    marks: 2,
  });
}

export function generateMixedGeometry(rng: Rng, difficulty: Difficulty): Question {
  const total = 360;
  const equal = rng.int(70, 110);
  const remaining = total - 3 * equal;
  return makeQuestion({
    moduleId: 'quadrilaterals',
    topicId: 'mixed',
    difficulty,
    type: 'angle',
    prompt: `Three angles of a quadrilateral are equal. The fourth angle is $${remaining}^{\\circ}$. Find each of the equal angles.`,
    answer: { kind: 'angle', value: equal, tolerance: 0.1 },
    hints: [
      'The four angles add to 360°.',
      `Three equal angles plus ${remaining}° equals 360°.`,
    ],
    solution: [
      { title: 'Angle sum', latex: `3x + ${remaining} = 360` },
      { title: 'Simplify', latex: `3x = ${360 - remaining}` },
      { title: 'Solve', latex: `x = ${equal}^{\\circ}` },
    ],
    rule: 'Use the angle sum, then solve the resulting linear equation.',
    marks: 2,
  });
}

const QUAD_GENERATORS: Record<string, (rng: Rng, difficulty: Difficulty) => Question> = {
  'angle-sum': generateAngleSum,
  exterior: generateExterior,
  regular: generateRegular,
  'missing-angle': generateMissingAngle,
  'quad-properties': generateQuadProperties,
  parallelogram: generateParallelogram,
  'special-quads': generateSpecialQuads,
  'side-lengths': generateSideLengths,
  mixed: generateMixedGeometry,
};

export default QUAD_GENERATORS;
