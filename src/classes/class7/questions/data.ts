import { Difficulty, Question } from '../../../types';
import { Rng } from '../../../mathematics/random';
import { makeQuestion, num, fracAnswer } from './common';

type Gen = (rng: Rng, difficulty: Difficulty) => Question;

const statistics: Gen = (rng, difficulty) => {
  const n = difficulty === 'easy' ? 5 : 6;
  const data = Array.from({ length: n }, () => rng.int(2, 20));
  if (difficulty === 'easy') {
    const sum = data.reduce((s, v) => s + v, 0);
    return makeQuestion({
      difficulty, type: 'decimal',
      prompt: `Find the mean of the data: ${data.join(', ')}.`,
      answer: num(sum / n, 0.01),
      hints: ['Add all the observations.', 'Divide the total by the number of observations.'],
      solution: [
        { title: 'Sum the data', latex: data.join(' + ') + ` = ${sum}` },
        { title: 'Divide by the count', latex: `\\frac{${sum}}{${n}} = ${Number((sum / n).toFixed(2))}` },
      ],
      rule: 'Mean = sum of observations ÷ number of observations.',
    });
  }
  if (difficulty === 'medium') {
    const sorted = [...data].sort((a, b) => a - b);
    const median = (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
    return makeQuestion({
      difficulty, type: 'decimal',
      prompt: `Find the median of the data: ${data.join(', ')}.`,
      answer: num(median, 0.01),
      hints: ['Sort the data first.', 'With an even number of values, average the two middle ones.'],
      solution: [
        { title: 'Order the data', detail: sorted.join(', ') },
        { title: 'Middle values', detail: `The middle pair is ${sorted[n / 2 - 1]} and ${sorted[n / 2]}.` },
        { title: 'Average them', latex: `\\frac{${sorted[n / 2 - 1]} + ${sorted[n / 2]}}{2} = ${median}` },
      ],
      rule: 'Median of an even set = mean of the two middle values after sorting.',
    });
  }
  const pool = rng.shuffle([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
  const others = pool.slice(0, 4);
  const modeValue = pool[4];
  const withMode = [...others, modeValue, modeValue].sort((a, b) => a - b);
  const options = rng.shuffle([modeValue, ...others]);
  return makeQuestion({
    difficulty, type: 'mcq',
    prompt: `Find the mode of the data: ${withMode.join(', ')}.`,
    choices: options.map(String),
    answer: { kind: 'choice', index: options.indexOf(modeValue) },
    hints: ['The mode is the value that occurs most often.', 'Count the frequency of each value.'],
    solution: [
      { title: 'Count frequencies', detail: `The value ${modeValue} occurs twice; every other value occurs once.` },
      { title: 'Answer', detail: `Mode = ${modeValue}.` },
    ],
    rule: 'The mode is the most frequent observation.',
  });
};

const probability: Gen = (rng, difficulty) => {
  if (difficulty === 'easy') {
    return makeQuestion({
      difficulty, type: 'fraction',
      prompt: 'A fair coin is tossed once. What is the probability of getting a head?',
      answer: fracAnswer(1, 2),
      hints: ['There are two equally likely outcomes.', 'One of them is a head.'],
      solution: [
        { title: 'Sample space', detail: '{Head, Tail} — two outcomes.' },
        { title: 'Probability', latex: 'P(\\text{head}) = \\frac{1}{2}' },
      ],
      rule: 'P(E) = favourable outcomes ÷ total equally likely outcomes.',
    });
  }
  if (difficulty === 'medium') {
    const event = rng.pick([
      { text: 'an even number', fav: 3 },
      { text: 'a number greater than 4', fav: 2 },
      { text: 'a prime number', fav: 3 },
      { text: 'a multiple of 3', fav: 2 },
    ]);
    return makeQuestion({
      difficulty, type: 'fraction',
      prompt: `A fair die is rolled once. What is the probability of getting ${event.text}?`,
      answer: fracAnswer(event.fav, 6),
      hints: ['The sample space is {1, 2, 3, 4, 5, 6}.', `Count the outcomes that satisfy “${event.text}”.`],
      solution: [
        { title: 'Sample space', detail: 'Six equally likely outcomes.' },
        { title: 'Favourable outcomes', detail: `${event.fav} outcomes satisfy the event.` },
        { title: 'Probability', latex: `\\frac{${event.fav}}{6}` },
      ],
      rule: 'P(E) = favourable ÷ total.',
    });
  }
  const target = rng.int(4, 10);
  let safeWays = 0;
  for (let i = 1; i <= 6; i++) {
    for (let j = 1; j <= 6; j++) {
      if (i + j === target) safeWays += 1;
    }
  }
  return makeQuestion({
    difficulty, type: 'fraction',
    prompt: `Two fair dice are rolled. What is the probability that the sum is ${target}?`,
    answer: fracAnswer(safeWays, 36),
    hints: ['There are 6 × 6 = 36 equally likely outcomes.', `List the pairs that add to ${target}.`],
    solution: [
      { title: 'Total outcomes', latex: '6 \\times 6 = 36' },
      { title: 'Favourable pairs', detail: `${safeWays} pairs give a sum of ${target}.` },
      { title: 'Probability', latex: `\\frac{${safeWays}}{36}` },
      { title: 'Check', detail: 'Each pair is equally likely, so the ratio is the probability.' },
    ],
    rule: 'For two dice, count ordered pairs out of 36.',
  });
};

const registry: Record<string, Gen> = {
  statistics,
  probability,
};

export default registry;
