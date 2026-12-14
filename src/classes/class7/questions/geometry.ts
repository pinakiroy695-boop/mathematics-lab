import { Difficulty, Question } from '../../../types';
import { Rng } from '../../../mathematics/random';
import { makeQuestion, num } from './common';

type Gen = (rng: Rng, difficulty: Difficulty) => Question;

const linesAngles: Gen = (rng, difficulty) => {
  if (difficulty === 'easy') {
    const a = rng.int(15, 80);
    const complement = rng.bool();
    return makeQuestion({
      difficulty, type: 'angle',
      prompt: complement ? `Find the complement of $${a}^{\\circ}$.` : `Find the supplement of $${a}^{\\circ}$.`,
      answer: num(complement ? 90 - a : 180 - a, 0.01),
      unit: undefined,
      hints: [complement ? 'Complementary angles add to 90°.' : 'Supplementary angles add to 180°.'],
      solution: [
        { title: complement ? 'Use 90°' : 'Use 180°', latex: `${complement ? 90 : 180}^{\\circ} - ${a}^{\\circ}` },
        { title: 'Answer', latex: `= ${complement ? 90 - a : 180 - a}^{\\circ}` },
      ],
      rule: complement ? 'Complementary angles sum to 90°.' : 'Supplementary angles sum to 180°.',
    });
  }
  if (difficulty === 'medium') {
    const a = rng.int(30, 150);
    if (rng.bool()) {
      return makeQuestion({
        difficulty, type: 'angle',
        prompt: `Two angles form a linear pair. One of them is $${a}^{\\circ}$. Find the other angle.`,
        answer: num(180 - a, 0.01),
        hints: ['A linear pair forms a straight angle.', 'The two angles add to 180°.'],
        solution: [
          { title: 'Straight angle', latex: `180^{\\circ} - ${a}^{\\circ}` },
          { title: 'Answer', latex: `= ${180 - a}^{\\circ}` },
        ],
        rule: 'Angles in a linear pair are supplementary.',
      });
    }
    return makeQuestion({
      difficulty, type: 'angle',
      prompt: `Two straight lines intersect. One of the vertically opposite angles is $${a}^{\\circ}$. Find the other.`,
      answer: num(a, 0.01),
      hints: ['Vertically opposite angles are equal.', 'They are formed by the same two lines.'],
      solution: [
        { title: 'Vertically opposite angles', detail: 'They are equal.' },
        { title: 'Answer', latex: `${a}^{\\circ}` },
      ],
      rule: 'Vertically opposite angles are equal.',
    });
  }
  const a = rng.int(50, 130);
  const kind = rng.pick(['corresponding', 'alternate', 'co-interior'] as const);
  const answer = kind === 'co-interior' ? 180 - a : a;
  return makeQuestion({
    difficulty, type: 'angle',
    prompt: `Two parallel lines are cut by a transversal. One angle is $${a}^{\\circ}$. Find the ${kind === 'co-interior' ? 'co-interior' : kind} angle.`,
    answer: num(answer, 0.01),
    hints: [kind === 'co-interior' ? 'Co-interior angles add to 180°.' : `${kind === 'corresponding' ? 'Corresponding' : 'Alternate interior'} angles are equal for parallel lines.`],
    solution: [
      { title: 'Identify the relationship', detail: kind === 'co-interior' ? 'Co-interior angles are supplementary.' : 'The angles are equal.' },
      { title: kind === 'co-interior' ? 'Subtract from 180°' : 'Same value', latex: kind === 'co-interior' ? `180^{\\circ} - ${a}^{\\circ} = ${answer}^{\\circ}` : `${answer}^{\\circ}` },
    ],
    rule: 'Parallel lines make corresponding and alternate angles equal, and co-interior angles supplementary.',
  });
};

const triangles: Gen = (rng, difficulty) => {
  if (difficulty === 'easy') {
    const a = rng.int(30, 80);
    const b = rng.int(30, 80);
    const answer = 180 - a - b;
    return makeQuestion({
      difficulty, type: 'angle',
      prompt: `Two angles of a triangle are $${a}^{\\circ}$ and $${b}^{\\circ}$. Find the third angle.`,
      answer: num(answer, 0.01),
      hints: ['The three angles add to 180°.', 'Add the two given angles, then subtract from 180°.'],
      solution: [
        { title: 'Sum of the known angles', latex: `${a}^{\\circ} + ${b}^{\\circ} = ${a + b}^{\\circ}` },
        { title: 'Third angle', latex: `180^{\\circ} - ${a + b}^{\\circ} = ${answer}^{\\circ}` },
      ],
      rule: 'The interior angles of a triangle sum to 180°.',
    });
  }
  if (difficulty === 'medium') {
    const a = rng.int(30, 70);
    const b = rng.int(30, 70);
    return makeQuestion({
      difficulty, type: 'angle',
      prompt: `In a triangle, the two interior opposite angles are $${a}^{\\circ}$ and $${b}^{\\circ}$. Find the exterior angle at the third vertex.`,
      answer: num(a + b, 0.01),
      hints: ['The exterior angle equals the sum of the two interior opposite angles.', 'Do not subtract from 180°.'],
      solution: [
        { title: 'Exterior angle property', latex: `\\text{exterior} = ${a}^{\\circ} + ${b}^{\\circ}` },
        { title: 'Answer', latex: `= ${a + b}^{\\circ}` },
      ],
      rule: 'An exterior angle equals the sum of the two interior opposite angles.',
    });
  }
  const cases = [
    { sides: '3, 4, 5', ok: true },
    { sides: '2, 3, 6', ok: false },
    { sides: '5, 5, 9', ok: true },
    { sides: '1, 2, 3', ok: false },
  ];
  const chosen = rng.pick(cases);
  return makeQuestion({
    difficulty, type: 'mcq',
    prompt: `Can a triangle have sides of length ${chosen.sides} cm?`,
    choices: ['Yes, these lengths can form a triangle.', 'No, these lengths cannot form a triangle.'],
    answer: { kind: 'choice', index: chosen.ok ? 0 : 1 },
    hints: ['Check the triangle inequality: the two shorter sides must add to more than the longest.', 'Equality is not enough; the sum must be strictly greater.'],
    solution: [
      { title: 'Apply the inequality', detail: `The longest side must be less than the sum of the other two: ${chosen.sides}.` },
      { title: 'Conclusion', detail: chosen.ok ? 'The inequality holds, so a triangle exists.' : 'The two shorter sides do not reach the longest, so no triangle exists.' },
    ],
    rule: 'Any two sides of a triangle must add to more than the third.',
  });
};

const pythagoras: Gen = (rng, difficulty) => {
  const triples = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [7, 24, 25]];
  const triple = rng.pick(triples);
  if (difficulty === 'easy') {
    const [a, b, c] = triple;
    return makeQuestion({
      difficulty, type: 'integer',
      prompt: `A right-angled triangle has legs ${a} cm and ${b} cm. Find the hypotenuse.`,
      answer: num(c, 0.01),
      hints: ['Use a² + b² = c².', `${a}² + ${b}² = ${a * a + b * b}.`],
      solution: [
        { title: 'Apply the theorem', latex: `c^2 = ${a}^2 + ${b}^2 = ${a * a} + ${b * b} = ${a * a + b * b}` },
        { title: 'Square root', latex: `c = \\sqrt{${a * a + b * b}} = ${c}` },
      ],
      rule: 'In a right triangle, a² + b² = c².',
    });
  }
  if (difficulty === 'medium') {
    const [a, b, c] = triple;
    return makeQuestion({
      difficulty, type: 'integer',
      prompt: `The hypotenuse of a right triangle is ${c} cm and one leg is ${a} cm. Find the other leg.`,
      answer: num(b, 0.01),
      hints: ['Rearrange the theorem to find a leg.', `b² = ${c}² − ${a}².`],
      solution: [
        { title: 'Rearrange', latex: `b^2 = ${c}^2 - ${a}^2 = ${c * c} - ${a * a} = ${c * c - a * a}` },
        { title: 'Square root', latex: `b = ${b}` },
      ],
      rule: 'To find a leg, subtract the known square from the hypotenuse squared.',
    });
  }
  const a = rng.int(2, 8);
  const b = rng.int(3, 9);
  const c = Math.hypot(a, b);
  return makeQuestion({
    difficulty, type: 'decimal',
    prompt: `A right triangle has legs ${a} cm and ${b} cm. Find the hypotenuse, correct to two decimal places.`,
    answer: num(c, 0.02),
    hints: ['Square both legs and add.', 'Take the square root and round.'],
    solution: [
      { title: 'Sum of squares', latex: `${a}^2 + ${b}^2 = ${a * a + b * b}` },
      { title: 'Square root', latex: `c = \\sqrt{${a * a + b * b}} = ${c.toFixed(2)}` },
    ],
    rule: 'c = √(a² + b²).',
  });
};

const congruence: Gen = (rng, difficulty) => {
  const scenarios = [
    { prompt: 'Two triangles have all three pairs of corresponding sides equal.', answer: 'SSS', options: ['SSS', 'SAS', 'AAA'] },
    { prompt: 'Two triangles have two sides and the angle between them equal.', answer: 'SAS', options: ['SAS', 'SSA', 'ASA'] },
    { prompt: 'Two triangles have two angles and the side between them equal.', answer: 'ASA', options: ['ASA', 'AAA', 'SSS'] },
    { prompt: 'Two right triangles have equal hypotenuses and one pair of equal legs.', answer: 'RHS', options: ['RHS', 'SAS', 'AAA'] },
    { prompt: 'Two triangles have all three pairs of corresponding angles equal.', answer: 'None — AAA is not a congruence test', options: ['SSS', 'None — AAA is not a congruence test', 'ASA'] },
  ];
  const chosen = rng.pick(scenarios);
  const index = chosen.options.indexOf(chosen.answer);
  return makeQuestion({
    difficulty,
    type: 'mcq',
    prompt: `${chosen.prompt} Which criterion proves the triangles congruent?`,
    choices: chosen.options,
    answer: { kind: 'choice', index },
    hints: ['Check whether a side length is guaranteed by the given information.', 'AAA fixes shape but not size.'],
    solution: [
      { title: 'Match the information to a criterion', detail: `${chosen.prompt}` },
      { title: 'Conclusion', detail: chosen.answer === 'None — AAA is not a congruence test' ? 'AAA is not sufficient: the triangles may be different sizes.' : `${chosen.answer} is a valid congruence criterion and applies here.` },
    ],
    rule: 'SSS, SAS, ASA and RHS prove congruence; AAA does not.',
  });
};

const construction: Gen = (rng, difficulty) => {
  const bank = [
    { q: 'Which instrument is used to draw an arc of a fixed radius?', a: 'A compass', options: ['A compass', 'A protractor', 'A ruler only'], why: 'A compass holds a fixed opening equal to the radius.' },
    { q: 'What is the first step in constructing a triangle with sides 4 cm, 5 cm and 6 cm?', a: 'Draw one side, for example AB = 4 cm', options: ['Draw one side, for example AB = 4 cm', 'Draw all three sides at once', 'Measure a 60° angle '], why: 'One side fixes the base; the other two are located with compass arcs.' },
    { q: 'The perpendicular bisector of a segment is constructed using…', a: 'Equal arcs from both endpoints', options: ['Equal arcs from both endpoints', 'A single arc from the midpoint', 'A protractor reading of 45°'], why: 'Points equidistant from A and B lie on the perpendicular bisector.' },
    { q: 'Construction lines should be…', a: 'kept visible as thin arcs and dashes', options: ['kept visible as thin arcs and dashes', 'rubbed out immediately', 'replaced by rough sketches'], why: 'The marks show the method and justify the result.' },
    { q: 'To construct an angle of 60°, you can…', a: 'Construct an equilateral triangle', options: ['Construct an equilateral triangle', 'Bisect a straight angle', 'Bisect a right angle'], why: 'Every angle of an equilateral triangle is 60°.' },
  ];
  const chosen = rng.pick(bank);
  const options = rng.shuffle(chosen.options);
  return makeQuestion({
    difficulty, type: 'mcq',
    prompt: chosen.q,
    choices: options,
    answer: { kind: 'choice', index: options.indexOf(chosen.a) },
    hints: ['Think about which tool fixes a length or an angle.', 'Constructions use only a straightedge and a compass.'],
    solution: [{ title: 'Answer', detail: chosen.a }, { title: 'Why', detail: chosen.why }],
    rule: 'Each construction step must be justified by a geometric property.',
  });
};

const symmetry: Gen = (rng, difficulty) => {
  const shapes = [
    { name: 'square', lines: 4, order: 4 },
    { name: 'rectangle', lines: 2, order: 2 },
    { name: 'equilateral triangle', lines: 3, order: 3 },
    { name: 'regular hexagon', lines: 6, order: 6 },
    { name: 'isosceles triangle', lines: 1, order: 1 },
    { name: 'rhombus', lines: 2, order: 2 },
    { name: 'parallelogram', lines: 0, order: 2 },
  ];
  const shape = rng.pick(shapes);
  if (difficulty === 'easy') {
    return makeQuestion({
      difficulty, type: 'integer',
      prompt: `How many lines of symmetry does a ${shape.name} have?`,
      answer: num(shape.lines),
      hints: ['A line of symmetry folds the shape onto itself.', 'Check every candidate carefully.'],
      solution: [
        { title: 'Count the folds', detail: `A ${shape.name} has ${shape.lines} line${shape.lines === 1 ? '' : 's'} of symmetry.` },
      ],
      rule: 'A line of symmetry is a mirror line that maps the figure onto itself.',
    });
  }
  if (difficulty === 'medium') {
    const x = rng.int(1, 6);
    const y = rng.int(1, 6);
    const axis = rng.bool();
    const ix = axis ? -x : x;
    return makeQuestion({
      difficulty, type: 'mcq',
      prompt: `The point (${x}, ${y}) is reflected in the ${axis ? 'y-axis' : 'x-axis'}. What is the image?`,
      choices: [`(${ix}, ${y})`, `(${x}, ${axis ? -y : y})`, `(${-x}, ${-y})`],
      answer: { kind: 'choice', index: 0 },
      hints: [axis ? 'Reflection in the y-axis changes the sign of x.' : 'Reflection in the x-axis changes the sign of y.', 'Distances from the mirror line stay equal.'],
      solution: [
        { title: 'Rule', detail: axis ? '(x, y) → (−x, y)' : '(x, y) → (x, −y)' },
        { title: 'Apply', detail: `(${x}, ${y}) → (${ix}, ${y})` },
      ],
      rule: 'Reflection reverses the coordinate perpendicular to the mirror line.',
    });
  }
  return makeQuestion({
    difficulty, type: 'integer',
    prompt: `What is the order of rotational symmetry of a ${shape.name}?`,
    answer: num(shape.order),
    hints: ['Count how many times the shape matches itself in a full turn, including the final position.', `The angle of rotation is 360° divided by the order.`],
    solution: [
      { title: 'Count the matches', detail: `A ${shape.name} matches itself ${shape.order} time${shape.order === 1 ? '' : 's'} in 360°.` },
      { title: 'Angle of rotation', detail: `360° ÷ ${shape.order} = ${(360 / shape.order).toFixed(1)}°.` },
    ],
    rule: 'Order = 360° ÷ angle of rotation.',
  });
};

const solidsViews: Gen = (rng, difficulty) => {
  const solids = [
    { name: 'cube', faces: 6, edges: 12, vertices: 8 },
    { name: 'cuboid', faces: 6, edges: 12, vertices: 8 },
    { name: 'square pyramid', faces: 5, edges: 8, vertices: 5 },
    { name: 'triangular prism', faces: 5, edges: 9, vertices: 6 },
  ];
  const solid = rng.pick(solids);
  if (difficulty === 'easy') {
    return makeQuestion({
      difficulty, type: 'integer',
      prompt: `How many faces does a ${solid.name} have?`,
      answer: num(solid.faces),
      hints: ['Count flat surfaces, including the base.', 'A cube has six.'],
      solution: [{ title: 'Count the faces', detail: `A ${solid.name} has ${solid.faces} faces.` }],
      rule: 'A face is a flat surface of the solid.',
    });
  }
  if (difficulty === 'medium') {
    return makeQuestion({
      difficulty, type: 'integer',
      prompt: `How many vertices does a ${solid.name} have?`,
      answer: num(solid.vertices),
      hints: ['A vertex is a corner where edges meet.', `Euler's relation V − E + F = 2 can help.`],
      solution: [
        { title: 'Count or use Euler', detail: `V − ${solid.edges} + ${solid.faces} = 2, so V = ${solid.vertices}.` },
      ],
      rule: 'For a convex polyhedron, V − E + F = 2.',
    });
  }
  const views = [
    { solid: 'cylinder', view: 'top', answer: 'a circle', options: ['a circle', 'a rectangle', 'a triangle'] },
    { solid: 'cone', view: 'top', answer: 'a circle with a centre point', options: ['a circle with a centre point', 'a triangle', 'a square'] },
    { solid: 'cube', view: 'front', answer: 'a square', options: ['a square', 'a rectangle that is not a square', 'a circle'] },
    { solid: 'cuboid', view: 'front', answer: 'a rectangle', options: ['a rectangle', 'a circle', 'a hexagon'] },
  ];
  const chosen = rng.pick(views);
  const options = rng.shuffle(chosen.options);
  return makeQuestion({
    difficulty, type: 'mcq',
    prompt: `What shape is the ${chosen.view} view of a ${chosen.solid}?`,
    choices: options,
    answer: { kind: 'choice', index: options.indexOf(chosen.answer) },
    hints: ['Imagine looking straight along that direction.', 'Hidden faces are not visible in that view.'],
    solution: [{ title: 'Answer', detail: chosen.answer }],
    rule: 'A view is a flat projection of the solid from one direction.',
  });
};

const polygons: Gen = (rng, difficulty) => {
  const n = rng.int(3, 12);
  if (difficulty === 'easy') {
    return makeQuestion({
      difficulty, type: 'integer',
      prompt: `Find the sum of the interior angles of a polygon with ${n} sides.`,
      answer: num((n - 2) * 180),
      hints: ['Use (n − 2) × 180°.', 'Split the polygon into triangles from one vertex.'],
      solution: [
        { title: 'Triangles in the polygon', latex: `${n} - 2 = ${n - 2}` },
        { title: 'Angle sum', latex: `${n - 2} \\times 180^{\\circ} = ${(n - 2) * 180}^{\\circ}` },
      ],
      rule: 'Interior angle sum = (n − 2) × 180°.',
    });
  }
  if (difficulty === 'medium') {
    return makeQuestion({
      difficulty, type: 'decimal',
      prompt: `Find each interior angle of a regular polygon with ${n} sides.`,
      answer: num((n - 2) * 180 / n, 0.05),
      hints: ['A regular polygon has equal interior angles.', 'Divide the angle sum by n.'],
      solution: [
        { title: 'Angle sum', latex: `(${n} - 2) \\times 180^{\\circ} = ${(n - 2) * 180}^{\\circ}` },
        { title: 'Divide equally', latex: `\\frac{${(n - 2) * 180}}{${n}} = ${Number((((n - 2) * 180) / n).toFixed(2))}^{\\circ}` },
      ],
      rule: 'Each interior angle = (n − 2)180°/n.',
    });
  }
  return makeQuestion({
    difficulty, type: 'decimal',
    prompt: `Find each exterior angle of a regular polygon with ${n} sides.`,
    answer: num(360 / n, 0.05),
    hints: ['The exterior angles of any convex polygon add to 360°.', 'Divide 360° by n.'],
    solution: [
      { title: 'Exterior angle sum', detail: 'Every convex polygon turns through 360° in total.' },
      { title: 'Divide', latex: `\\frac{360^{\\circ}}{${n}} = ${Number((360 / n).toFixed(2))}^{\\circ}` },
      { title: 'Check', detail: `Interior ${Number((((n - 2) * 180) / n).toFixed(1))}° + exterior ${Number((360 / n).toFixed(1))}° = 180°.` },
    ],
    rule: 'Exterior angles of a regular n-gon are 360°/n.',
  });
};

const circles: Gen = (rng, difficulty) => {
  const r = rng.int(2, 14);
  if (difficulty === 'easy') {
    return makeQuestion({
      difficulty, type: 'integer',
      prompt: `A circle has radius ${r} cm. Find its diameter.`,
      answer: num(2 * r, 0.01),
      hints: ['The diameter passes through the centre.', 'd = 2r.'],
      solution: [{ title: 'Use d = 2r', latex: `2 \\times ${r} = ${2 * r}\\ \\text{cm}` }],
      rule: 'Diameter = 2 × radius.',
    });
  }
  if (difficulty === 'medium') {
    const circumference = (2 * 22 * r) / 7;
    return makeQuestion({
      difficulty, type: 'decimal',
      prompt: `Find the circumference of a circle of radius ${r} cm. Take $\\pi = \\frac{22}{7}$.`,
      answer: num(circumference, 0.05),
      hints: ['C = 2πr.', 'Substitute π = 22/7 and cancel before multiplying.'],
      solution: [
        { title: 'Substitute', latex: `C = 2 \\times \\frac{22}{7} \\times ${r}` },
        { title: 'Evaluate', latex: `= ${Number(circumference.toFixed(2))}\\ \\text{cm}` },
      ],
      rule: 'C = 2πr.',
    });
  }
  const area = (22 * r * r) / 7;
  return makeQuestion({
    difficulty, type: 'decimal',
    prompt: `Find the area of a circle of radius ${r} cm. Take $\\pi = \\frac{22}{7}$.`,
    answer: num(area, 0.05),
    unit: 'cm²',
    hints: ['A = πr².', 'Square the radius first, then multiply by 22/7.'],
    solution: [
      { title: 'Substitute', latex: `A = \\frac{22}{7} \\times ${r}^2 = \\frac{22}{7} \\times ${r * r}` },
      { title: 'Evaluate', latex: `= ${Number(area.toFixed(2))}\\ \\text{cm}^2` },
    ],
    rule: 'A = πr².',
  });
};

const registry: Record<string, Gen> = {
  'lines-angles': linesAngles,
  triangles,
  pythagoras,
  congruence,
  construction,
  symmetry,
  'solids-views': solidsViews,
  polygons,
  circles,
};

export default registry;
