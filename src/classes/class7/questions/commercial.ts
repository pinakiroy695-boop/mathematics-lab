import { Difficulty, Question } from '../../../types';
import { Rng } from '../../../mathematics/random';
import { gcd } from '../../../mathematics/fractions';
import { makeQuestion, num } from './common';

type Gen = (rng: Rng, difficulty: Difficulty) => Question;

const ratio: Gen = (rng, difficulty) => {
  if (difficulty === 'easy') {
    const g = rng.int(2, 7);
    const a = rng.int(2, 9) * g;
    const b = rng.int(2, 9) * g;
    const d = gcd(a, b);
    const choices = [`${a / d} : ${b / d}`, `${a / 2} : ${b / 2}`, `${b / d} : ${a / d}`, `${a} : ${b}`];
    return makeQuestion({
      difficulty, type: 'mcq',
      prompt: `Write the ratio $${a} : ${b}$ in its simplest form.`,
      choices,
      answer: { kind: 'choice', index: 0 },
      hints: [`Both terms are divisible by ${d}.`, 'Divide both terms by their HCF.'],
      solution: [
        { title: 'Find the HCF', detail: `The HCF of ${a} and ${b} is ${d}.` },
        { title: 'Divide both terms', latex: `${a} : ${b} = ${a / d} : ${b / d}` },
      ],
      rule: 'Divide every term of a ratio by the same non-zero number.',
    });
  }
  if (difficulty === 'medium') {
    const a = rng.int(2, 6);
    const b = rng.int(2, 8);
    const total = (a + b) * rng.int(4, 20);
    const share = (a / (a + b)) * total;
    return makeQuestion({
      difficulty, type: 'integer',
      prompt: `₹${total} is divided between two people in the ratio $${a} : ${b}$. What is the larger share?`,
      answer: num(Math.max(share, total - share)),
      hints: ['Add the ratio terms to find the number of parts.', 'One part = total ÷ number of parts.'],
      solution: [
        { title: 'Total parts', latex: `${a} + ${b} = ${a + b}` },
        { title: 'Value of one part', latex: `\\frac{${total}}{${a + b}} = ${total / (a + b)}` },
        { title: 'Shares', latex: `${a} \\times ${total / (a + b)} = ${(a * total) / (a + b)},\\quad ${b} \\times ${total / (a + b)} = ${(b * total) / (a + b)}` },
        { title: 'Answer', detail: `The larger share is ₹${Math.max(share, total - share)}.` },
      ],
      rule: 'Share = (term ÷ sum of terms) × total.',
    });
  }
  const a = rng.int(2, 6);
  const b = rng.int(2, 7);
  const c = rng.int(8, 30);
  const x = (b * c) / a;
  return makeQuestion({
    difficulty, type: 'decimal',
    prompt: `If $${a} : ${b} = ${c} : x$, find $x$.`,
    answer: num(x, 0.01),
    hints: ['The product of the means equals the product of the extremes.', `So ${b} × ${c} = ${a} × x.`],
    solution: [
      { title: 'Cross multiply', latex: `${a}x = ${b} \\times ${c}` },
      { title: 'Simplify', latex: `${a}x = ${b * c}` },
      { title: 'Divide', latex: `x = ${b * c} \\div ${a} = ${Number(x.toFixed(2))}` },
    ],
    rule: 'a : b = c : d ⇔ ad = bc.',
  });
};

const unitary: Gen = (rng, difficulty) => {
  const n = rng.int(3, 12);
  const unit = rng.int(8, 60);
  if (difficulty === 'easy') {
    return makeQuestion({
      difficulty, type: 'integer',
      prompt: `${n} identical notebooks cost ₹${n * unit}. What is the cost of one notebook?`,
      answer: num(unit),
      hints: ['Divide the total cost by the number of notebooks.', 'Divide by the number of items to get the value of one.'],
      solution: [
        { title: 'Unit cost', latex: `\\frac{${n * unit}}{${n}} = ${unit}` },
        { title: 'Answer', detail: `₹${unit}` },
      ],
      rule: 'Value of one unit = total ÷ number of units.',
    });
  }
  const m = rng.int(4, 15);
  if (difficulty === 'medium') {
    const answer = m * unit;
    return makeQuestion({
      difficulty, type: 'integer',
      prompt: `${n} pens cost ₹${n * unit}. What will ${m} pens cost?`,
      answer: num(answer),
      hints: [`First find the cost of one pen: ₹${unit}.`, `Then multiply by ${m}.`],
      solution: [
        { title: 'Cost of one pen', latex: `\\frac{${n * unit}}{${n}} = ${unit}` },
        { title: 'Cost of the required number', latex: `${unit} \\times ${m} = ${answer}` },
      ],
      rule: 'Direct proportion: cost of m units = cost of one × m.',
    });
  }
  const workers = rng.int(4, 12);
  const days = rng.int(4, 20);
  const more = rng.int(workers + 1, workers + 10);
  const answer = (workers * days) / more;
  return makeQuestion({
    difficulty, type: 'decimal',
    prompt: `${workers} workers can finish a job in ${days} days. How long will ${more} workers take, working at the same rate?`,
    answer: num(answer, 0.05),
    hints: ['More workers means fewer days — this is inverse proportion.', 'The total work in worker-days stays constant.'],
    solution: [
      { title: 'Total work', latex: `${workers} \\times ${days} = ${workers * days}\\ \\text{worker-days}` },
      { title: 'New time', latex: `\\frac{${workers * days}}{${more}} = ${Number(answer.toFixed(2))}\\ \\text{days}` },
      { title: 'Check', detail: `${more} workers × ${Number(answer.toFixed(2))} days ≈ ${workers * days} worker-days.` },
    ],
    rule: 'Inverse proportion: x₁y₁ = x₂y₂.',
  });
};

const percentage: Gen = (rng, difficulty) => {
  if (difficulty === 'easy') {
    const p = rng.pick([10, 20, 25, 40, 50, 75]);
    const total = rng.int(2, 20) * 20;
    return makeQuestion({
      difficulty, type: 'integer',
      prompt: `Find ${p}% of ${total}.`,
      answer: num((p / 100) * total),
      hints: [`Write ${p}% as ${p}/100.`, 'Multiply and simplify.'],
      solution: [
        { title: 'Write as a fraction', latex: `${p}\\% = \\frac{${p}}{100}` },
        { title: 'Multiply', latex: `\\frac{${p}}{100} \\times ${total} = ${(p / 100) * total}` },
      ],
      rule: 'p% of x = (p ÷ 100) × x.',
    });
  }
  if (difficulty === 'medium') {
    const base = rng.int(2, 20) * 10;
    const part = rng.int(1, Math.floor(base / 10)) * 10;
    const answer = (part / base) * 100;
    return makeQuestion({
      difficulty, type: 'decimal',
      prompt: `What percentage is ${part} of ${base}?`,
      answer: num(answer, 0.05),
      hints: ['Divide the part by the whole.', 'Multiply the fraction by 100.'],
      solution: [
        { title: 'Form the fraction', latex: `\\frac{${part}}{${base}}` },
        { title: 'Convert to a percentage', latex: `\\frac{${part}}{${base}} \\times 100 = ${Number(answer.toFixed(2))}\\%` },
      ],
      rule: 'Percentage = (part ÷ whole) × 100%.',
    });
  }
  const original = rng.int(4, 20) * 25;
  const change = rng.pick([10, 20, 25, 30]);
  const increase = rng.bool();
  const answer = increase ? original * (1 + change / 100) : original * (1 - change / 100);
  return makeQuestion({
    difficulty, type: 'integer',
    prompt: `The price of a book is ₹${original}. It is ${increase ? 'increased' : 'reduced'} by ${change}%. What is the new price?`,
    answer: num(answer),
    hints: [`A ${change}% change is ${change}/100 of the original.`, increase ? 'The new price is more than the original.' : 'The new price is less than the original.'],
    solution: [
      { title: 'Change in price', latex: `\\frac{${change}}{100} \\times ${original} = ${(change / 100) * original}` },
      { title: 'New price', latex: `${original} ${increase ? '+' : '-'} ${(change / 100) * original} = ${answer}` },
      { title: 'Check', detail: `The percentage change is measured against the original ₹${original}.` },
    ],
    rule: 'Percentage change uses the original value as the denominator.',
  });
};

const profitLoss: Gen = (rng, difficulty) => {
  const cp = rng.int(4, 20) * 25;
  const profit = rng.int(1, 10) * 25;
  const sp = cp + profit;
  if (difficulty === 'easy') {
    return makeQuestion({
      difficulty, type: 'integer',
      prompt: `An article is bought for ₹${cp} and sold for ₹${sp}. Find the profit.`,
      answer: num(sp - cp),
      hints: ['Profit = SP − CP.', 'Subtract the cost from the selling price.'],
      solution: [
        { title: 'Use the definition', latex: `\\text{Profit} = ${sp} - ${cp}` },
        { title: 'Answer', latex: `= ${sp - cp}` },
      ],
      rule: 'Profit = SP − CP when SP > CP.',
    });
  }
  if (difficulty === 'medium') {
    const result = ((sp - cp) / cp) * 100;
    return makeQuestion({
      difficulty, type: 'decimal',
      prompt: `A cycle costs ₹${cp} and is sold for ₹${sp}. Find the profit percentage.`,
      answer: num(result, 0.05),
      hints: ['Profit % is calculated on the cost price.', 'Divide the profit by CP, then multiply by 100.'],
      solution: [
        { title: 'Profit', latex: `${sp} - ${cp} = ${sp - cp}` },
        { title: 'Profit percentage', latex: `\\frac{${sp - cp}}{${cp}} \\times 100 = ${Number(result.toFixed(2))}\\%` },
        { title: 'Warning', detail: 'Using the selling price here would give a smaller, incorrect percentage.' },
      ],
      rule: 'Profit % = (profit ÷ CP) × 100.',
    });
  }
  const markup = rng.pick([10, 20, 25, 50]);
  const mp = cp + (cp * markup) / 100;
  const discount = rng.pick([5, 10, 20]);
  const selling = mp * (1 - discount / 100);
  return makeQuestion({
    difficulty, type: 'decimal',
    prompt: `A shop marks an item at ₹${mp} and gives a ${discount}% discount. If the cost price is ₹${cp}, find the profit or loss percentage.`,
    answer: num(((selling - cp) / cp) * 100, 0.05),
    hints: ['First find the selling price after the discount.', 'The discount is on the marked price; the profit percentage is on the cost price.'],
    solution: [
      { title: 'Discount amount', latex: `\\frac{${discount}}{100} \\times ${mp} = ${(mp * discount) / 100}` },
      { title: 'Selling price', latex: `${mp} - ${(mp * discount) / 100} = ${selling}` },
      { title: 'Profit', latex: `${selling} - ${cp} = ${selling - cp}` },
      { title: 'Profit percentage', latex: `\\frac{${selling - cp}}{${cp}} \\times 100 = ${Number((((selling - cp) / cp) * 100).toFixed(2))}\\%` },
    ],
    rule: 'Discount uses MP as the base; profit % uses CP.',
  });
};

const simpleInterest: Gen = (rng, difficulty) => {
  const p = rng.int(2, 20) * 1000;
  const r = rng.pick([5, 6, 7.5, 8, 10, 12]);
  const t = rng.int(1, 5);
  const si = (p * r * t) / 100;
  if (difficulty === 'easy') {
    return makeQuestion({
      difficulty, type: 'integer',
      prompt: `Find the simple interest on ₹${p} at ${r}% per annum for ${t} year${t === 1 ? '' : 's'}.`,
      answer: num(si),
      hints: ['SI = PRT/100.', 'The rate is per year and the time is already in years.'],
      solution: [
        { title: 'Substitute', latex: `\\text{SI} = \\frac{${p} \\times ${r} \\times ${t}}{100}` },
        { title: 'Evaluate', latex: `= ${si}` },
      ],
      rule: 'SI = PRT/100.',
    });
  }
  if (difficulty === 'medium') {
    return makeQuestion({
      difficulty, type: 'integer',
      prompt: `₹${p} is invested at ${r}% per annum simple interest for ${t} years. Find the amount at the end of the period.`,
      answer: num(p + si),
      hints: ['Amount = principal + interest.', 'First calculate the simple interest.'],
      solution: [
        { title: 'Simple interest', latex: `\\frac{${p} \\times ${r} \\times ${t}}{100} = ${si}` },
        { title: 'Amount', latex: `${p} + ${si} = ${p + si}` },
      ],
      rule: 'A = P + SI.',
    });
  }
  const siHard = rng.int(3, 30) * 100;
  const rHard = rng.pick([4, 5, 8, 10]);
  const tHard = rng.int(2, 5);
  const principal = (siHard * 100) / (rHard * tHard);
  return makeQuestion({
    difficulty, type: 'decimal',
    prompt: `A sum earns ₹${siHard} as simple interest at ${rHard}% per annum in ${tHard} years. Find the principal.`,
    answer: num(principal, 0.05),
    hints: ['Rearrange SI = PRT/100 for P.', 'P = 100 × SI ÷ (R × T).'],
    solution: [
      { title: 'Rearrange the formula', latex: `P = \\frac{100 \\times \\text{SI}}{R \\times T}` },
      { title: 'Substitute', latex: `P = \\frac{100 \\times ${siHard}}{${rHard} \\times ${tHard}}` },
      { title: 'Answer', latex: `P = ${Number(principal.toFixed(2))}` },
    ],
    rule: 'P = 100 SI / (RT).',
  });
};

const speedTime: Gen = (rng, difficulty) => {
  const speed = rng.int(3, 12) * 10;
  const time = rng.int(2, 9);
  if (difficulty === 'easy') {
    const distance = speed * time;
    return makeQuestion({
      difficulty, type: 'integer',
      prompt: `A train travels ${distance} km in ${time} hours. Find its speed in km/h.`,
      answer: num(speed),
      hints: ['Speed = distance ÷ time.', 'Kilometres and hours give km/h directly.'],
      solution: [
        { title: 'Formula', latex: `S = \\frac{D}{T} = \\frac{${distance}}{${time}}` },
        { title: 'Answer', latex: `= ${speed}\\ \\text{km/h}` },
      ],
      rule: 'Speed = distance ÷ time.',
    });
  }
  if (difficulty === 'medium') {
    const minutes = rng.int(2, 9) * 10;
    const minutesSpeed = rng.int(6, 18) * 10;
    const km = (minutesSpeed * minutes) / 60;
    return makeQuestion({
      difficulty, type: 'decimal',
      prompt: `A cyclist rides at ${minutesSpeed} km/h for ${minutes} minutes. How far does the cyclist travel?`,
      answer: num(km, 0.05),
      hints: ['Convert minutes to hours first.', `${minutes} minutes = ${minutes}/60 hours.`],
      solution: [
        { title: 'Convert time', latex: `${minutes}\\ \\text{min} = \\frac{${minutes}}{60}\\ \\text{h}` },
        { title: 'Distance', latex: `D = ${minutesSpeed} \\times \\frac{${minutes}}{60} = ${Number(km.toFixed(2))}\\ \\text{km}` },
      ],
      rule: 'Keep the units consistent: km with hours.',
    });
  }
  const kmh = rng.pick([18, 36, 54, 72, 90]);
  const ms = (kmh * 5) / 18;
  return makeQuestion({
    difficulty, type: 'decimal',
    prompt: `Convert ${kmh} km/h into metres per second.`,
    answer: num(ms, 0.02),
    hints: ['1 km = 1000 m and 1 hour = 3600 s.', 'Multiply by 5/18.'],
    solution: [
      { title: 'Use the conversion', latex: `${kmh}\\ \\text{km/h} = ${kmh} \\times \\frac{5}{18}\\ \\text{m/s}` },
      { title: 'Evaluate', latex: `= ${Number(ms.toFixed(2))}\\ \\text{m/s}` },
      { title: 'Check', detail: `Multiply back by 18/5: ${Number(ms.toFixed(2))} × 18/5 ≈ ${kmh}.` },
    ],
    rule: '1 km/h = 5/18 m/s.',
  });
};

const registry: Record<string, Gen> = {
  ratio,
  unitary,
  percentage,
  'profit-loss': profitLoss,
  'simple-interest': simpleInterest,
  'speed-time': speedTime,
};

export default registry;
