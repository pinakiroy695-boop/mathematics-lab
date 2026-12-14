import { Difficulty, Question } from '../../../types';
import { Rng } from '../../../mathematics/random';
import { makeQuestion, num } from './common';

type Gen = (rng: Rng, difficulty: Difficulty) => Question;

const perimeter: Gen = (rng, difficulty) => {
  if (difficulty === 'easy') {
    if (rng.bool()) {
      const a = rng.int(3, 15);
      return makeQuestion({
        difficulty, type: 'decimal',
        prompt: `Find the perimeter of a square of side ${a} cm.`,
        answer: num(4 * a, 0.01),
        unit: 'cm',
        hints: ['A square has four equal sides.', 'Perimeter = 4 × side.'],
        solution: [
          { title: 'Formula', latex: `P = 4a = 4 \\times ${a}` },
          { title: 'Answer', latex: `= ${4 * a}\\ \\text{cm}` },
        ],
        rule: 'Perimeter of a square = 4a.',
      });
    }
    const l = rng.int(4, 15);
    const b = rng.int(2, 12);
    return makeQuestion({
      difficulty, type: 'decimal',
      prompt: `Find the perimeter of a rectangle of length ${l} cm and breadth ${b} cm.`,
      answer: num(2 * (l + b), 0.01),
      unit: 'cm',
      hints: ['A rectangle has two lengths and two breadths.', 'P = 2(l + b).'],
      solution: [
        { title: 'Substitute', latex: `P = 2(${l} + ${b})` },
        { title: 'Answer', latex: `= ${2 * (l + b)}\\ \\text{cm}` },
      ],
      rule: 'Perimeter of a rectangle = 2(l + b).',
    });
  }
  if (difficulty === 'medium') {
    const n = rng.int(5, 10);
    const a = rng.int(2, 9);
    return makeQuestion({
      difficulty, type: 'decimal',
      prompt: `A regular polygon has ${n} sides, each ${a} cm long. Find its perimeter.`,
      answer: num(n * a, 0.01),
      unit: 'cm',
      hints: ['Regular means every side is equal.', 'Multiply the side length by the number of sides.'],
      solution: [{ title: 'Substitute', latex: `P = ${n} \\times ${a} = ${n * a}\\ \\text{cm}` }],
      rule: 'Perimeter of a regular n-gon = n × side.',
    });
  }
  const r = rng.int(2, 14);
  const circumference = (2 * 22 * r) / 7;
  return makeQuestion({
    difficulty, type: 'decimal',
    prompt: `Find the circumference of a circle of radius ${r} cm. Take $\\pi = \\frac{22}{7}$.`,
    answer: num(circumference, 0.05),
    unit: 'cm',
    hints: ['C = 2πr.', 'Cancel 2 × 22/7 with the radius where possible.'],
    solution: [
      { title: 'Substitute', latex: `C = 2 \\times \\frac{22}{7} \\times ${r}` },
      { title: 'Answer', latex: `= ${Number(circumference.toFixed(2))}\\ \\text{cm}` },
    ],
    rule: 'Circumference = 2πr.',
  });
};

const area: Gen = (rng, difficulty) => {
  if (difficulty === 'easy') {
    const l = rng.int(4, 16);
    const b = rng.int(3, 12);
    return makeQuestion({
      difficulty, type: 'decimal',
      prompt: `Find the area of a rectangle of length ${l} cm and breadth ${b} cm.`,
      answer: num(l * b, 0.01),
      unit: 'cm²',
      hints: ['Multiply the two perpendicular dimensions.', 'The answer is in square centimetres.'],
      solution: [{ title: 'Formula', latex: `A = ${l} \\times ${b} = ${l * b}\\ \\text{cm}^2` }],
      rule: 'Area of a rectangle = length × breadth.',
    });
  }
  if (difficulty === 'medium') {
    if (rng.bool()) {
      const b = rng.int(4, 16);
      const h = rng.int(3, 12);
      return makeQuestion({
        difficulty, type: 'decimal',
        prompt: `Find the area of a triangle with base ${b} cm and perpendicular height ${h} cm.`,
        answer: num(0.5 * b * h, 0.01),
        unit: 'cm²',
        hints: ['A triangle is half of a rectangle.', 'A = ½ × base × height.'],
        solution: [
          { title: 'Substitute', latex: `A = \\tfrac12 \\times ${b} \\times ${h}` },
          { title: 'Answer', latex: `= ${(0.5 * b * h).toFixed(2)}\\ \\text{cm}^2` },
        ],
        rule: 'Area of a triangle = ½bh.',
      });
    }
    const b = rng.int(4, 16);
    const h = rng.int(3, 12);
    return makeQuestion({
      difficulty, type: 'decimal',
      prompt: `Find the area of a parallelogram with base ${b} cm and height ${h} cm.`,
      answer: num(b * h, 0.01),
      unit: 'cm²',
      hints: ['Use the perpendicular height, not the sloping side.', 'A = base × height.'],
      solution: [{ title: 'Substitute', latex: `A = ${b} \\times ${h} = ${b * h}\\ \\text{cm}^2` }],
      rule: 'Area of a parallelogram = base × height.',
    });
  }
  const r = rng.int(2, 14);
  const a = (22 * r * r) / 7;
  return makeQuestion({
    difficulty, type: 'decimal',
    prompt: `Find the area of a circle of radius ${r} cm. Take $\\pi = \\frac{22}{7}$.`,
    answer: num(a, 0.05),
    unit: 'cm²',
    hints: ['A = πr².', 'Square the radius first, then multiply.'],
    solution: [
      { title: 'Substitute', latex: `A = \\frac{22}{7} \\times ${r}^2 = \\frac{22}{7} \\times ${r * r}` },
      { title: 'Answer', latex: `= ${Number(a.toFixed(2))}\\ \\text{cm}^2` },
    ],
    rule: 'Area of a circle = πr².',
  });
};

const volumeSurface: Gen = (rng, difficulty) => {
  const a = rng.int(2, 9);
  if (difficulty === 'easy') {
    return makeQuestion({
      difficulty, type: 'decimal',
      prompt: `Find the volume of a cube of edge ${a} cm.`,
      answer: num(a ** 3, 0.01),
      unit: 'cm³',
      hints: ['Volume of a cube = a³.', 'Multiply the edge by itself three times.'],
      solution: [{ title: 'Substitute', latex: `V = ${a}^3 = ${a ** 3}\\ \\text{cm}^3` }],
      rule: 'Volume of a cube = a³.',
    });
  }
  const l = rng.int(3, 10);
  const b = rng.int(2, 8);
  const h = rng.int(2, 7);
  if (difficulty === 'medium') {
    return makeQuestion({
      difficulty, type: 'decimal',
      prompt: `Find the volume of a cuboid with length ${l} cm, breadth ${b} cm and height ${h} cm.`,
      answer: num(l * b * h, 0.01),
      unit: 'cm³',
      hints: ['V = lbh.', 'Multiply all three dimensions.'],
      solution: [{ title: 'Substitute', latex: `V = ${l} \\times ${b} \\times ${h} = ${l * b * h}\\ \\text{cm}^3` }],
      rule: 'Volume of a cuboid = lbh.',
    });
  }
  const tsa = 2 * (l * b + b * h + h * l);
  return makeQuestion({
    difficulty, type: 'decimal',
    prompt: `Find the total surface area of a cuboid with length ${l} cm, breadth ${b} cm and height ${h} cm.`,
    answer: num(tsa, 0.01),
    unit: 'cm²',
    hints: ['TSA = 2(lb + bh + hl).', 'There are two faces of each size.'],
    solution: [
      { title: 'Face areas', latex: `lb = ${l * b},\\quad bh = ${b * h},\\quad hl = ${h * l}` },
      { title: 'Substitute', latex: `\\text{TSA} = 2(${l * b} + ${b * h} + ${h * l}) = ${tsa}\\ \\text{cm}^2` },
    ],
    rule: 'TSA of a cuboid = 2(lb + bh + hl).',
  });
};

const registry: Record<string, Gen> = {
  perimeter,
  area,
  'volume-surface': volumeSurface,
};

export default registry;
