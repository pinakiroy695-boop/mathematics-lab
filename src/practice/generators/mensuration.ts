import { Difficulty, Question, Unit } from '../../types';
import { Rng } from '../../mathematics/random';
import { makeQuestion, num } from './common';

const PI = 3.14;

const q = (
  args: Parameters<typeof makeQuestion>[0],
): Question => makeQuestion(args);

function round2(x: number): number {
  return Math.round(x * 100) / 100;
}

export function generateCube(rng: Rng, difficulty: Difficulty): Question {
  const a = rng.int(2, difficulty === 'easy' ? 9 : 15);
  const ask = rng.pick(['tsa', 'volume', 'lsa']);
  const tsa = 6 * a * a;
  const lsa = 4 * a * a;
  const volume = a * a * a;
  const answer = ask === 'tsa' ? tsa : ask === 'lsa' ? lsa : volume;
  const unit: Unit = ask === 'volume' ? 'cm³' : 'cm²';
  return q({
    moduleId: 'mensuration',
    topicId: 'cube',
    difficulty,
    type: 'unit',
    unit,
    prompt:
      ask === 'tsa'
        ? `A cube has edge $${a}\\text{ cm}$. Find its total surface area.`
        : ask === 'lsa'
          ? `A cube has edge $${a}\\text{ cm}$. Find its lateral surface area.`
          : `A cube has edge $${a}\\text{ cm}$. Find its volume.`,
    answer: { kind: 'unit', value: answer, unit, tolerance: 0.05 },
    hints: [
      ask === 'tsa' ? 'A cube has six congruent square faces.' : ask === 'lsa' ? 'The lateral surface is the four side faces.' : 'Volume of a cube is edge × edge × edge.',
      ask === 'volume' ? `Compute ${a} × ${a} × ${a}.` : `One face has area ${a * a} cm².`,
    ],
    solution: [
      {
        title: 'Formula',
        latex: ask === 'tsa' ? '\\text{TSA} = 6a^2' : ask === 'lsa' ? '\\text{LSA} = 4a^2' : 'V = a^3',
      },
      {
        title: 'Substitute',
        latex:
          ask === 'tsa'
            ? `6 \\times ${a}^2 = 6 \\times ${a * a} = ${tsa}\\text{ cm}^2`
            : ask === 'lsa'
              ? `4 \\times ${a}^2 = 4 \\times ${a * a} = ${lsa}\\text{ cm}^2`
              : `${a}^3 = ${volume}\\text{ cm}^3`,
      },
    ],
    rule: 'Cube: LSA = 4a², TSA = 6a², V = a³.',
  });
}

export function generateCuboid(rng: Rng, difficulty: Difficulty): Question {
  const l = rng.int(4, 15);
  const b = rng.int(2, 12);
  const h = rng.int(2, 10);
  const ask = rng.pick(['tsa', 'volume', 'lsa']);
  const tsa = 2 * (l * b + b * h + h * l);
  const lsa = 2 * h * (l + b);
  const volume = l * b * h;
  const answer = ask === 'tsa' ? tsa : ask === 'lsa' ? lsa : volume;
  const unit: Unit = ask === 'volume' ? 'cm³' : 'cm²';
  return q({
    moduleId: 'mensuration',
    topicId: 'cuboid',
    difficulty,
    type: 'unit',
    unit,
    prompt: `A cuboid measures $${l}\\text{ cm} \\times ${b}\\text{ cm} \\times ${h}\\text{ cm}$. Find its ${
      ask === 'tsa' ? 'total surface area' : ask === 'lsa' ? 'lateral surface area' : 'volume'
    }.`,
    answer: { kind: 'unit', value: answer, unit, tolerance: 0.05 },
    hints: [
      'A cuboid has three pairs of congruent rectangular faces.',
      ask === 'volume' ? 'Volume = length × breadth × height.' : ask === 'lsa' ? 'Lateral area = 2h(l + b).' : 'TSA = 2(lb + bh + hl).',
    ],
    solution: [
      {
        title: 'Formula',
        latex: ask === 'tsa' ? '\\text{TSA} = 2(lb + bh + hl)' : ask === 'lsa' ? '\\text{LSA} = 2h(l + b)' : 'V = lbh',
      },
      {
        title: 'Substitute',
        latex:
          ask === 'tsa'
            ? `2(${l}\\times${b} + ${b}\\times${h} + ${h}\\times${l}) = 2(${l * b} + ${b * h} + ${h * l}) = ${tsa}\\text{ cm}^2`
            : ask === 'lsa'
              ? `2 \\times ${h} \\times (${l} + ${b}) = ${lsa}\\text{ cm}^2`
              : `${l} \\times ${b} \\times ${h} = ${volume}\\text{ cm}^3`,
      },
    ],
    rule: 'Cuboid: TSA = 2(lb + bh + hl), V = lbh.',
  });
}

export function generateCylinder(rng: Rng, difficulty: Difficulty): Question {
  const r = rng.int(2, 12);
  const h = rng.int(3, 15);
  const ask = rng.pick(['csa', 'volume', 'tsa']);
  const csa = round2(2 * PI * r * h);
  const tsa = round2(2 * PI * r * (r + h));
  const volume = round2(PI * r * r * h);
  const answer = ask === 'csa' ? csa : ask === 'tsa' ? tsa : volume;
  const unit: Unit = ask === 'volume' ? 'cm³' : 'cm²';
  return q({
    moduleId: 'mensuration',
    topicId: 'cylinder',
    difficulty,
    type: 'unit',
    unit,
    prompt: `A cylinder has radius $${r}\\text{ cm}$ and height $${h}\\text{ cm}$. Find its ${
      ask === 'csa' ? 'curved surface area' : ask === 'tsa' ? 'total surface area' : 'volume'
    }. Take $\\pi = 3.14$ and give the answer to 2 decimal places.`,
    answer: { kind: 'unit', value: answer, unit, tolerance: 0.15 },
    hints: [
      ask === 'csa' ? 'The curved surface unrolls into a rectangle of width 2πr and height h.' : ask === 'tsa' ? 'TSA = CSA + two circular ends.' : 'Volume = area of the circular base × height.',
      `Use π = 3.14 and r = ${r}, h = ${h}.`,
    ],
    solution: [
      {
        title: 'Formula',
        latex: ask === 'csa' ? '\\text{CSA} = 2\\pi rh' : ask === 'tsa' ? '\\text{TSA} = 2\\pi r(r+h)' : 'V = \\pi r^2 h',
      },
      {
        title: 'Substitute',
        latex:
          ask === 'csa'
            ? `2 \\times 3.14 \\times ${r} \\times ${h} = ${csa}\\text{ cm}^2`
            : ask === 'tsa'
              ? `2 \\times 3.14 \\times ${r} \\times (${r} + ${h}) = ${tsa}\\text{ cm}^2`
              : `3.14 \\times ${r}^2 \\times ${h} = ${volume}\\text{ cm}^3`,
      },
    ],
    rule: 'Cylinder: CSA = 2πrh, TSA = 2πr(r + h), V = πr²h.',
  });
}

export function generateCone(rng: Rng, difficulty: Difficulty): Question {
  // Pythagorean triples keep the slant height exact.
  const triples = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10], [9, 12, 15]];
  const [a, b, c] = rng.pick(triples);
  const [r, h, l] = rng.bool(0.5) ? [a, b, c] : [b, a, c];
  const ask = rng.pick(['slant', 'csa', 'volume']);
  const csa = round2(PI * r * l);
  const volume = round2((PI * r * r * h) / 3);
  if (ask === 'slant') {
    return q({
      moduleId: 'mensuration',
      topicId: 'cone',
      difficulty,
      type: 'unit',
      unit: 'cm',
      prompt: `A cone has radius $${r}\\text{ cm}$ and height $${h}\\text{ cm}$. Find its slant height.`,
      answer: { kind: 'unit', value: l, unit: 'cm', tolerance: 0.01 },
      hints: [
        'The radius, height and slant height form a right triangle.',
        'Use Pythagoras: l² = r² + h².',
      ],
      solution: [
        { title: 'Use Pythagoras', latex: `l = \\sqrt{r^2 + h^2} = \\sqrt{${r}^2 + ${h}^2}` },
        { title: 'Calculate', latex: `\\sqrt{${r * r} + ${h * h}} = \\sqrt{${r * r + h * h}} = ${l}\\text{ cm}` },
      ],
      rule: 'l = √(r² + h²).',
    });
  }
  const unit: Unit = ask === 'volume' ? 'cm³' : 'cm²';
  return q({
    moduleId: 'mensuration',
    topicId: 'cone',
    difficulty,
    type: 'unit',
    unit,
    prompt: `A cone has radius $${r}\\text{ cm}$ and height $${h}\\text{ cm}$. Find its ${
      ask === 'csa' ? 'curved surface area' : 'volume'
    }. Take $\\pi = 3.14$ and give the answer to 2 decimal places.`,
    answer: { kind: 'unit', value: ask === 'csa' ? csa : volume, unit, tolerance: 0.2 },
    hints: [
      ask === 'csa' ? 'First find the slant height, then use πrl.' : 'Volume of a cone is one third of the cylinder with the same base and height.',
      'Use the Pythagorean triple to find the slant height exactly.',
    ],
    solution: [
      { title: 'Find the slant height', latex: `l = \\sqrt{${r}^2 + ${h}^2} = ${l}\\text{ cm}` },
      {
        title: 'Formula',
        latex: ask === 'csa' ? '\\text{CSA} = \\pi rl' : 'V = \\tfrac{1}{3}\\pi r^2 h',
      },
      {
        title: 'Substitute',
        latex:
          ask === 'csa'
            ? `3.14 \\times ${r} \\times ${l} = ${csa}\\text{ cm}^2`
            : `\\tfrac{1}{3} \\times 3.14 \\times ${r}^2 \\times ${h} = ${volume}\\text{ cm}^3`,
      },
    ],
    rule: 'Cone: l = √(r² + h²), CSA = πrl, V = ⅓πr²h.',
  });
}

export function generateSphere(rng: Rng, difficulty: Difficulty): Question {
  const r = rng.int(2, difficulty === 'easy' ? 7 : 12);
  const ask = rng.pick(['sa', 'volume']);
  const sa = round2(4 * PI * r * r);
  const volume = round2((4 / 3) * PI * r * r * r);
  const unit: Unit = ask === 'sa' ? 'cm²' : 'cm³';
  return q({
    moduleId: 'mensuration',
    topicId: 'sphere',
    difficulty,
    type: 'unit',
    unit,
    prompt: `A sphere has radius $${r}\\text{ cm}$. Find its ${ask === 'sa' ? 'surface area' : 'volume'}. Take $\\pi = 3.14$ and give the answer to 2 decimal places.`,
    answer: { kind: 'unit', value: ask === 'sa' ? sa : volume, unit, tolerance: 0.2 },
    hints: [
      ask === 'sa' ? 'Surface area of a sphere is 4πr².' : 'Volume of a sphere is ⁴⁄₃πr³.',
      `r² = ${r * r} and r³ = ${r * r * r}.`,
    ],
    solution: [
      { title: 'Formula', latex: ask === 'sa' ? '\\text{SA} = 4\\pi r^2' : 'V = \\tfrac{4}{3}\\pi r^3' },
      {
        title: 'Substitute',
        latex:
          ask === 'sa'
            ? `4 \\times 3.14 \\times ${r}^2 = ${sa}\\text{ cm}^2`
            : `\\tfrac{4}{3} \\times 3.14 \\times ${r}^3 = ${volume}\\text{ cm}^3`,
      },
    ],
    rule: 'Sphere: SA = 4πr², V = ⁴⁄₃πr³.',
  });
}

export function generateMissingDimension(rng: Rng, difficulty: Difficulty): Question {
  const mode = rng.int(0, 2);
  if (mode === 0) {
    const side = rng.int(2, 12);
    const volume = side ** 3;
    return q({
      moduleId: 'mensuration',
      topicId: 'missing-dimension',
      difficulty,
      type: 'unit',
      unit: 'cm',
      prompt: `The volume of a cube is $${volume}\\text{ cm}^3$. Find its edge.`,
      answer: { kind: 'unit', value: side, unit: 'cm', tolerance: 0.01 },
      hints: ['V = a³, so a is the cube root of V.', `Which number cubed gives ${volume}?`],
      solution: [
        { title: 'Use the volume formula', latex: `a^3 = ${volume}` },
        { title: 'Cube root', latex: `a = \\sqrt[3]{${volume}} = ${side}\\text{ cm}` },
      ],
      rule: 'Undo a cube by taking a cube root.',
    });
  }
  if (mode === 1) {
    const l = rng.int(4, 12);
    const b = rng.int(3, 9);
    const h = rng.int(2, 10);
    const volume = l * b * h;
    return q({
      moduleId: 'mensuration',
      topicId: 'missing-dimension',
      difficulty,
      type: 'unit',
      unit: 'cm',
      prompt: `A cuboid of volume $${volume}\\text{ cm}^3$ has length $${l}\\text{ cm}$ and breadth $${b}\\text{ cm}$. Find its height.`,
      answer: { kind: 'unit', value: h, unit: 'cm', tolerance: 0.01 },
      hints: ['V = lbh.', `Divide the volume by ${l * b}, the area of the base.`],
      solution: [
        { title: 'Rearrange the formula', latex: `h = \\frac{V}{lb}` },
        { title: 'Substitute', latex: `h = \\frac{${volume}}{${l} \\times ${b}} = \\frac{${volume}}{${l * b}} = ${h}\\text{ cm}` },
      ],
      rule: 'Rearrange the volume formula before substituting.',
    });
  }
  const r = rng.int(3, 9);
  const h = rng.int(4, 14);
  const volume = round2(PI * r * r * h);
  return q({
    moduleId: 'mensuration',
    topicId: 'missing-dimension',
    difficulty,
    type: 'unit',
    unit: 'cm',
    prompt: `A cylinder of volume $${volume}\\text{ cm}^3$ has radius $${r}\\text{ cm}$. Find its height, to 2 decimal places. Take $\\pi = 3.14$.`,
    answer: { kind: 'unit', value: round2(volume / (PI * r * r)), unit: 'cm', tolerance: 0.05 },
    hints: ['V = πr²h.', `Divide the volume by 3.14 × ${r}².`],
    solution: [
      { title: 'Rearrange', latex: `h = \\frac{V}{\\pi r^2}` },
      { title: 'Substitute', latex: `h = \\frac{${volume}}{3.14 \\times ${r * r}} = ${round2(volume / (PI * r * r))}\\text{ cm}` },
    ],
    rule: 'Cylinder volume is base area × height.',
  });
}

export function generateUnitConversion(rng: Rng, difficulty: Difficulty): Question {
  const modes = [
    { prompt: 'How many square centimetres are there in 1 square metre?', value: 10000, hint: '1 m = 100 cm, so 1 m² = 100 × 100 cm².' },
    { prompt: 'How many cubic centimetres are there in 1 cubic metre?', value: 1000000, hint: '1 m = 100 cm, so cube the factor.' },
    { prompt: 'How many cubic centimetres are there in 1 litre?', value: 1000, hint: '1 litre = 1000 cm³.' },
    { prompt: 'How many square millimetres are there in 1 square centimetre?', value: 100, hint: '1 cm = 10 mm.' },
    { prompt: 'How many square metres are there in 1 hectare?', value: 10000, hint: '1 hectare = 10 000 m².' },
  ];
  const choose = difficulty === 'easy' ? modes.slice(0, 3) : modes;
  const item = rng.pick(choose);
  return q({
    moduleId: 'mensuration',
    topicId: 'unit-conversion',
    difficulty,
    type: 'integer',
    prompt: item.prompt,
    answer: { kind: 'numeric', value: item.value, tolerance: 0 },
    hints: [item.hint, 'Square units use the square of the length factor; cubic units use the cube.'],
    solution: [
      { title: 'Reasoning', latex: item.hint.replace('²', '^2').replace('³', '^3') },
      { title: 'Answer', latex: String(item.value) },
    ],
    rule: 'Area factors are squared; volume factors are cubed.',
  });
}

export function generateWordProblem(rng: Rng, difficulty: Difficulty): Question {
  const mode = rng.int(0, 2);
  if (mode === 0) {
    const l = rng.int(20, 60);
    const b = rng.int(15, 40);
    const h = rng.int(10, 30);
    const litres = (l * b * h) / 1000;
    return q({
      moduleId: 'mensuration',
      topicId: 'word-problems',
      difficulty,
      type: 'numeric',
      prompt: `A rectangular tank is $${l}\\text{ cm}$ long, $${b}\\text{ cm}$ wide and $${h}\\text{ cm}$ deep. How many litres of water can it hold? (1000 cm³ = 1 litre)`,
      answer: { kind: 'numeric', value: litres, tolerance: 0.01 },
      hints: ['Find the volume in cm³ first.', 'Then divide by 1000 to convert to litres.'],
      solution: [
        { title: 'Volume', latex: `${l} \\times ${b} \\times ${h} = ${l * b * h}\\text{ cm}^3` },
        { title: 'Convert to litres', latex: `\\frac{${l * b * h}}{1000} = ${litres}\\text{ L}` },
      ],
      rule: '1 litre = 1000 cm³.',
      marks: 2,
    });
  }
  if (mode === 1) {
    const r = rng.int(3, 9);
    const h = rng.int(5, 14);
    const area = round2(2 * PI * r * h);
    return q({
      moduleId: 'mensuration',
      topicId: 'word-problems',
      difficulty,
      type: 'unit',
      unit: 'cm²',
      prompt: `A cylindrical pipe has radius $${r}\\text{ cm}$ and length $${h}\\text{ cm}$. Find the area of its curved surface. Take $\\pi = 3.14$.`,
      answer: { kind: 'unit', value: area, unit: 'cm²', tolerance: 0.15 },
      hints: ['The curved surface of a cylinder has area 2πrh.', 'The length of the pipe is its height.'],
      solution: [
        { title: 'Formula', latex: '\\text{CSA} = 2\\pi rh' },
        { title: 'Substitute', latex: `2 \\times 3.14 \\times ${r} \\times ${h} = ${area}\\text{ cm}^2` },
      ],
      rule: 'CSA of a cylinder = 2πrh.',
      marks: 2,
    });
  }
  const a = rng.int(3, 9);
  const paint = round2(6 * a * a);
  return q({
    moduleId: 'mensuration',
    topicId: 'word-problems',
    difficulty,
    type: 'unit',
    unit: 'cm²',
    prompt: `A cubical box of edge $${a}\\text{ cm}$ must be painted on all faces. Find the area to be painted.`,
    answer: { kind: 'unit', value: paint, unit: 'cm²', tolerance: 0.05 },
    hints: ['All six faces of a cube are identical.', 'Area to paint = 6 × (edge)².'],
    solution: [
      { title: 'Total surface area', latex: `6a^2 = 6 \\times ${a}^2` },
      { title: 'Calculate', latex: `6 \\times ${a * a} = ${paint}\\text{ cm}^2` },
    ],
    rule: 'Painting covers the total surface area.',
  });
}

export function generateCombined(rng: Rng, difficulty: Difficulty): Question {
  const a = rng.int(2, 6);
  const l = rng.int(4, 10);
  const b = rng.int(3, 8);
  const h = rng.int(2, 6);
  const total = a ** 3 + l * b * h;
  return q({
    moduleId: 'mensuration',
    topicId: 'combined',
    difficulty,
    type: 'unit',
    unit: 'cm³',
    prompt: `A cube of edge $${a}\\text{ cm}$ is joined to a cuboid measuring $${l}\\text{ cm} \\times ${b}\\text{ cm} \\times ${h}\\text{ cm}$. Find the total volume.`,
    answer: { kind: 'unit', value: total, unit: 'cm³', tolerance: 0.05 },
    hints: ['Volumes of joined solids add.', `Cube volume = ${a ** 3} cm³.`, `Cuboid volume = ${l * b * h} cm³.`],
    solution: [
      { title: 'Cube volume', latex: `${a}^3 = ${a ** 3}\\text{ cm}^3` },
      { title: 'Cuboid volume', latex: `${l} \\times ${b} \\times ${h} = ${l * b * h}\\text{ cm}^3` },
      { title: 'Total', latex: `${a ** 3} + ${l * b * h} = ${total}\\text{ cm}^3` },
    ],
    rule: 'For solids joined without overlap, volumes add.',
    marks: 2,
  });
}

const MENSURATION_GENERATORS: Record<string, (rng: Rng, difficulty: Difficulty) => Question> = {
  cube: generateCube,
  cuboid: generateCuboid,
  cylinder: generateCylinder,
  cone: generateCone,
  sphere: generateSphere,
  'missing-dimension': generateMissingDimension,
  'unit-conversion': generateUnitConversion,
  'word-problems': generateWordProblem,
  combined: generateCombined,
};

export default MENSURATION_GENERATORS;

export { num };
