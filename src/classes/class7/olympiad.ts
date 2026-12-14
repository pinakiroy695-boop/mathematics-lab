/**
 * Olympiad foundation challenges. These are deliberately separate from the
 * ICSE question banks: scores here are never written into school progress.
 */
export interface Challenge {
  id: string;
  topic: string;
  level: 1 | 2 | 3;
  prompt: string;
  choices: string[];
  correct: number;
  why: string;
}

export const CHALLENGES: Challenge[] = [
  {
    id: 'oly-1',
    topic: 'Number patterns',
    level: 1,
    prompt: 'What comes next: 2, 6, 12, 20, 30, …?',
    choices: ['36', '40', '42', '44'],
    correct: 2,
    why: 'The differences are 4, 6, 8, 10, so the next difference is 12 and 30 + 12 = 42. Each term is n(n + 1).',
  },
  {
    id: 'oly-2',
    topic: 'Divisibility',
    level: 1,
    prompt: 'A three-digit number 4□2 is divisible by 3. Which digit can □ be?',
    choices: ['0', '1', '2', '4'],
    correct: 0,
    why: 'The digit sum 4 + □ + 2 = 6 + □ must be a multiple of 3, so □ is 0, 3, 6 or 9. Only 0 appears in the options.',
  },
  {
    id: 'oly-3',
    topic: 'Fractions',
    level: 1,
    prompt: 'Which is largest: 3/5, 5/8, 7/12 or 2/3?',
    choices: ['3/5', '5/8', '7/12', '2/3'],
    correct: 3,
    why: 'Convert to decimals: 0.6, 0.625, 0.583…, 0.667. The largest is 2/3.',
  },
  {
    id: 'oly-4',
    topic: 'Ratio',
    level: 2,
    prompt: 'A sum is divided in the ratio 3 : 4 : 5 and the smallest share is ₹240. What is the total?',
    choices: ['₹720', '₹840', '₹960', '₹1080'],
    correct: 2,
    why: 'One part is ₹240 ÷ 3 = ₹80. There are 12 parts in total, so the sum is 12 × 80 = ₹960.',
  },
  {
    id: 'oly-5',
    topic: 'Reasoning',
    level: 2,
    prompt: 'In a class of 40, 24 play football and 18 play cricket. 8 play both. How many play neither?',
    choices: ['4', '6', '8', '10'],
    correct: 1,
    why: 'By inclusion–exclusion, 24 + 18 − 8 = 34 play at least one. So 40 − 34 = 6 play neither.',
  },
  {
    id: 'oly-6',
    topic: 'Algebra',
    level: 2,
    prompt: 'If 3x + 7 = 2x + 15, what is the value of x²?',
    choices: ['16', '25', '49', '64'],
    correct: 3,
    why: 'Subtract 2x from both sides: x + 7 = 15, so x = 8 and x² = 64.',
  },
  {
    id: 'oly-7',
    topic: 'Geometry',
    level: 2,
    prompt: 'The exterior angle of a triangle is 120°. The two interior opposite angles are equal. What is each?',
    choices: ['40°', '50°', '60°', '70°'],
    correct: 2,
    why: 'The exterior angle equals the sum of the two interior opposite angles: 2a = 120°, so a = 60°.',
  },
  {
    id: 'oly-8',
    topic: 'Number theory',
    level: 2,
    prompt: 'What is the smallest number that leaves remainder 2 when divided by 3, 4 and 5?',
    choices: ['32', '58', '62', '122'],
    correct: 2,
    why: 'The number is 2 more than a multiple of lcm(3, 4, 5) = 60, so the smallest is 62.',
  },
  {
    id: 'oly-9',
    topic: 'Logical reasoning',
    level: 3,
    prompt: 'A snail climbs 3 m each day and slips 2 m each night. The wall is 10 m high. On which day does it reach the top?',
    choices: ['8th', '9th', '10th', '12th'],
    correct: 0,
    why: 'After 7 full days it is at 7 m. On the 8th day it climbs 3 m and reaches 10 m before slipping. The answer is the 8th day.',
  },
  {
    id: 'oly-10',
    topic: 'Data interpretation',
    level: 3,
    prompt: 'The mean of five numbers is 12. If one number is removed, the mean of the rest is 11. What number was removed?',
    choices: ['12', '14', '16', '18'],
    correct: 2,
    why: 'Total of five is 60; total of four is 44; the removed number is 60 − 44 = 16.',
  },
  {
    id: 'oly-11',
    topic: 'Geometry',
    level: 3,
    prompt: 'A square and a rectangle both have perimeter 36 cm. The rectangle measures 12 cm by 6 cm. How much greater is the area of the square?',
    choices: ['9 cm²', '18 cm²', '27 cm²', '36 cm²'],
    correct: 0,
    why: 'The square has side 36 ÷ 4 = 9 cm, so its area is 81 cm². The rectangle has area 12 × 6 = 72 cm². The difference is 9 cm².',
  },
  {
    id: 'oly-12',
    topic: 'Problem solving',
    level: 3,
    prompt: 'Two taps fill a tank in 6 hours and 12 hours. Working together, how long do they take?',
    choices: ['3 hours', '4 hours', '4.5 hours', '8 hours'],
    correct: 1,
    why: 'In one hour they fill 1/6 + 1/12 = 3/12 = 1/4 of the tank, so they need 4 hours.',
  },
];

export const OLYMPIAD_LEVEL_LABEL: Record<1 | 2 | 3, string> = {
  1: 'Level 1 — patterns and fluency',
  2: 'Level 2 — multi-step reasoning',
  3: 'Level 3 — challenge problems',
};
