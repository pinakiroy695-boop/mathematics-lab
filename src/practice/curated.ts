import { Question } from '../types';

type Curated = Omit<Question, 'id' | 'topicTitle' | 'marks' | 'provenance'> & { marks?: number };

const c = (question: Curated): Question => ({
  ...question,
  id: 'curated-pending',
  templateId: question.templateId ?? `curated-${question.moduleId}-${question.topicId}-${question.prompt.replace(/[^a-z0-9]+/gi, '-').slice(0, 40)}`,
  topicTitle: '',
  marks: question.marks ?? (question.difficulty === 'easy' ? 1 : question.difficulty === 'medium' ? 2 : 3),
  provenance: 'curated',
});

/**
 * Hand-checked questions that add structures the procedural generators do not
 * cover: interpretation, error finding, matching, ordering, tables, number
 * lines, reasoning and multi-select. Every canonical answer is verified by the
 * quality gate before a question can be shown.
 */
export const CURATED_QUESTIONS: Question[] = [
  /* ------------------------------ Class 7: integers ----------------------- */
  c({
    moduleId: 'ns', topicId: 'integers', difficulty: 'easy', type: 'numberline',
    templateId: 'integers-plot-negative',
    prompt: 'Plot $\\,-3\\,$ on the number line. Move the marker or type the value and confirm its position.',
    answer: { kind: 'numberline', value: -3, tolerance: 0.4 },
    hints: ['Negative integers lie to the left of zero.', 'Count three equal steps to the left of 0.'],
    solution: [
      { title: 'Start at zero', detail: 'Zero is the centre of the number line.' },
      { title: 'Move left for a negative value', detail: 'Three steps left lands on −3.', latex: '-3' },
    ],
    rule: 'A negative integer is always to the left of zero.',
  }),
  c({
    moduleId: 'ns', topicId: 'integers', difficulty: 'medium', type: 'ordering',
    templateId: 'integers-order-ascending',
    prompt: 'Arrange these integers in ascending order: $2,\\; -1,\\; 0,\\; -5$.',
    choices: ['2', '-1', '0', '-5'],
    answer: { kind: 'ordering', order: [3, 1, 2, 0] },
    hints: ['Ascending means smallest first.', 'On a number line, further left is smaller.'],
    solution: [
      { title: 'Place the values on a number line', detail: '−5 is furthest left, then −1, then 0, then 2.' },
      { title: 'Read left to right', latex: '-5 < -1 < 0 < 2' },
    ],
  }),
  c({
    moduleId: 'ns', topicId: 'integers', difficulty: 'medium', type: 'sequence',
    templateId: 'integers-sequence-add3',
    prompt: 'The sequence is $-7,\\; -4,\\; -1,\\; 2,\\; \\ldots$ Write the next two terms.',
    answer: { kind: 'sequence', values: [5, 8] },
    hints: ['Find the difference between consecutive terms.', 'Each term increases by 3.'],
    solution: [
      { title: 'Find the common difference', latex: '-4 - (-7) = 3' },
      { title: 'Continue the pattern', latex: '2 + 3 = 5,\\quad 5 + 3 = 8' },
    ],
  }),
  c({
    moduleId: 'ns', topicId: 'integers', difficulty: 'easy', type: 'numeric',
    templateId: 'integers-product-negatives',
    prompt: 'Calculate $(-12) \\times (-5)$.',
    answer: { kind: 'numeric', value: 60 },
    hints: ['Multiply the magnitudes first.', 'A negative times a negative is positive.'],
    solution: [
      { title: 'Multiply the numbers', latex: '12 \\times 5 = 60' },
      { title: 'Decide the sign', detail: 'Two negative factors give a positive product.', latex: '(-12)(-5) = 60' },
    ],
  }),
  c({
    moduleId: 'ns', topicId: 'integers', difficulty: 'medium', type: 'error',
    templateId: 'integers-error-subtract-negative',
    prompt: 'A student writes: $-8 - (-3) = -11$. Which step contains the mistake?',
    choices: [
      'Changing $-8 - (-3)$ into $-8 - 3$',
      'Adding the magnitudes',
      'Writing the final answer as negative',
    ],
    answer: { kind: 'choice', index: 0 },
    hints: ['Subtracting a negative is the same as adding.', '$-(-3) = +3$.'],
    solution: [
      { title: 'Rewrite the subtraction', latex: '-8 - (-3) = -8 + 3' },
      { title: 'Calculate', latex: '-8 + 3 = -5' },
    ],
    rule: 'Subtracting a negative number adds its positive value.',
  }),
  c({
    moduleId: 'ns', topicId: 'integers', difficulty: 'easy', type: 'truefalse',
    templateId: 'integers-product-sign-property',
    prompt: 'True or false: the product of two negative integers is always negative.',
    answer: { kind: 'boolean', value: false },
    hints: ['Test with $(-2)\\times(-3)$.', 'The signs cancel.'],
    solution: [
      { title: 'Test an example', latex: '(-2)\\times(-3) = 6' },
      { title: 'State the rule', detail: 'A negative times a negative is positive, so the statement is false.' },
    ],
  }),

  /* ----------------------------- Class 7: fractions ------------------------ */
  c({
    moduleId: 'ns', topicId: 'fractions', difficulty: 'easy', type: 'matching',
    templateId: 'fractions-match-decimals',
    prompt: 'Match each fraction with its decimal value.',
    answer: {
      kind: 'matching',
      pairs: [
        { left: '1/2', right: '0.5' },
        { left: '3/4', right: '0.75' },
        { left: '2/5', right: '0.4' },
      ],
    },
    hints: ['Divide the numerator by the denominator.', 'Three quarters is three parts of 0.25... plus one quarter.'],
    solution: [
      { title: 'Convert each fraction', latex: '\\tfrac12 = 0.5,\\quad \\tfrac34 = 0.75,\\quad \\tfrac25 = 0.4' },
    ],
  }),
  c({
    moduleId: 'ns', topicId: 'fractions', difficulty: 'medium', type: 'ordering',
    templateId: 'fractions-order-unlike',
    prompt: 'Arrange in ascending order: $\\tfrac34,\\; \\tfrac58,\\; \\tfrac23,\\; \\tfrac{7}{12}$.',
    choices: ['3/4', '5/8', '2/3', '7/12'],
    answer: { kind: 'ordering', order: [3, 1, 2, 0] },
    hints: ['Use a common denominator of 24.', '7/12 = 14/24, 5/8 = 15/24, 2/3 = 16/24, 3/4 = 18/24.'],
    solution: [
      { title: 'Write over 24', latex: '\\tfrac{18}{24},\\ \\tfrac{15}{24},\\ \\tfrac{16}{24},\\ \\tfrac{14}{24}' },
      { title: 'Order the numerators', latex: '\\tfrac{7}{12} < \\tfrac58 < \\tfrac23 < \\tfrac34' },
    ],
  }),
  c({
    moduleId: 'ns', topicId: 'fractions', difficulty: 'medium', type: 'fillblanks',
    templateId: 'fractions-equivalent-and-of-quantity',
    prompt: 'Complete both statements: $\\dfrac{2}{3} = \\dfrac{\\square}{12}$ and $\\dfrac23$ of $18 = \\square$.',
    answer: {
      kind: 'blanks',
      partial: true,
      blanks: [
        { id: 'numerator', label: 'Missing numerator', accepted: ['8'], mode: 'numeric' },
        { id: 'quantity', label: 'Two thirds of 18', accepted: ['12'], mode: 'numeric' },
      ],
    },
    hints: ['12 is 3 × 4, so multiply the numerator by 4 too.', 'Divide 18 into three equal parts, then take two.'],
    solution: [
      { title: 'Scale the fraction', latex: '\\tfrac23 = \\tfrac{2\\times4}{3\\times4} = \\tfrac{8}{12}' },
      { title: 'Find two thirds of 18', latex: '\\tfrac13 \\times 18 = 6,\\quad 2\\times6 = 12' },
    ],
  }),
  c({
    moduleId: 'ns', topicId: 'fractions', difficulty: 'hard', type: 'numeric',
    templateId: 'fractions-add-unlike-word',
    prompt: 'A student reads $\\tfrac25$ of a 35-page chapter on Monday and $\\tfrac37$ of the same chapter on Tuesday. How many pages remain unread?',
    answer: { kind: 'numeric', value: 6 },
    hints: ['Find each number of pages first.', 'Pages read: 14 on Monday and 15 on Tuesday.'],
    solution: [
      { title: 'Monday', latex: '\\tfrac25 \\times 35 = 14' },
      { title: 'Tuesday', latex: '\\tfrac37 \\times 35 = 15' },
      { title: 'Remaining', latex: '35 - 14 - 15 = 6' },
    ],
    rule: 'A fraction of a quantity means multiply the quantity by the fraction.',
  }),

  /* ------------------------------ Class 7: decimals ----------------------- */
  c({
    moduleId: 'ns', topicId: 'decimals', difficulty: 'easy', type: 'decimal',
    templateId: 'decimals-multiply',
    prompt: 'Calculate $3.6 \\times 0.25$.',
    answer: { kind: 'numeric', value: 0.9, tolerance: 0.001 },
    hints: ['Ignore the decimal points and multiply 36 × 25.', 'There are three decimal places in total.'],
    solution: [
      { title: 'Multiply as whole numbers', latex: '36 \\times 25 = 900' },
      { title: 'Place the decimal point', latex: '3.6 \\times 0.25 = 0.900 = 0.9' },
    ],
  }),
  c({
    moduleId: 'ns', topicId: 'decimals', difficulty: 'medium', type: 'estimation',
    templateId: 'decimals-estimate-sum',
    prompt: 'Estimate $4.87 + 7.15 - 2.06$ to the nearest whole number. Enter a whole-number estimate.',
    answer: { kind: 'estimation', value: 10, low: 9, high: 11 },
    hints: ['Round each number to the nearest whole number first.', '4.87 ≈ 5, 7.15 ≈ 7, 2.06 ≈ 2.'],
    solution: [
      { title: 'Round each value', latex: '5 + 7 - 2' },
      { title: 'Estimate', latex: '10' },
      { title: 'Check the exact value', detail: 'The exact value is 9.96, so 10 is a sensible estimate.' },
    ],
  }),

  /* ---------------------------- Class 7: rationals ------------------------ */
  c({
    moduleId: 'ns', topicId: 'rationals', difficulty: 'medium', type: 'fraction',
    templateId: 'rationals-between-negative',
    prompt: 'Write one rational number that lies strictly between $-\\tfrac12$ and $-\\tfrac13$.',
    answer: { kind: 'between', low: { n: -1, d: 2 }, high: { n: -1, d: 3 } },
    hints: ['Use a common denominator of 6: −3/6 and −2/6.', '−5/12 is halfway between them.'],
    solution: [
      { title: 'Rewrite with a common denominator', latex: '-\\tfrac12 = -\\tfrac{6}{12},\\quad -\\tfrac13 = -\\tfrac{4}{12}' },
      { title: 'Choose a value between', latex: '-\\tfrac{5}{12}' },
    ],
  }),
  c({
    moduleId: 'ns', topicId: 'rationals', difficulty: 'easy', type: 'truefalse',
    templateId: 'rationals-every-integer',
    prompt: 'True or false: every integer is a rational number.',
    answer: { kind: 'boolean', value: true },
    hints: ['A rational number can be written as p/q with q ≠ 0.', 'Write 5 as 5/1.'],
    solution: [
      { title: 'Write the integer as a fraction', latex: 'n = \\tfrac{n}{1}' },
      { title: 'Check the definition', detail: 'The denominator is 1, so every integer is rational.' },
    ],
  }),

  /* ------------------------------ Class 7: powers -------------------------- */
  c({
    moduleId: 'ns', topicId: 'powers', difficulty: 'medium', type: 'multiselect',
    templateId: 'powers-identify-equal',
    prompt: 'Select every expression that has the same value as $2^6$.',
    choices: ['64', '4^3', '8^2', '2^5'],
    answer: { kind: 'multi', indices: [0, 1, 2], partial: true },
    hints: ['Evaluate 2⁶.', '4³ = (2²)³ and 8² = (2³)².'],
    solution: [
      { title: 'Evaluate the power', latex: '2^6 = 64' },
      { title: 'Rewrite the others', latex: '4^3 = 64,\\quad 8^2 = 64,\\quad 2^5 = 32' },
    ],
  }),
  c({
    moduleId: 'ns', topicId: 'powers', difficulty: 'medium', type: 'fraction',
    templateId: 'powers-negative-exponent',
    prompt: 'Write $2^{-3}$ as a fraction in lowest terms.',
    answer: { kind: 'rational', value: { n: 1, d: 8 } },
    hints: ['A negative exponent means the reciprocal of the positive power.', '$2^{-3} = 1/2^3$.'],
    solution: [
      { title: 'Use the negative exponent rule', latex: 'a^{-n} = \\tfrac{1}{a^n}' },
      { title: 'Evaluate', latex: '2^{-3} = \\tfrac{1}{2^3} = \\tfrac18' },
    ],
  }),

  /* -------------------------------- Class 7: sets ------------------------- */
  c({
    moduleId: 'ns', topicId: 'sets', difficulty: 'easy', type: 'multiselect',
    templateId: 'sets-roster-even',
    prompt: 'Let $A$ be the set of even whole numbers strictly between 1 and 10. Select every element of $A$.',
    choices: ['2', '4', '6', '8', '10'],
    answer: { kind: 'multi', indices: [0, 1, 2, 3], partial: true },
    hints: ['“Strictly between” excludes 1 and 10.', 'Even numbers are multiples of 2.'],
    solution: [
      { title: 'List the even numbers', detail: '2, 4, 6, 8 lie strictly between 1 and 10. 10 is excluded.' },
      { title: 'Write the set', latex: 'A = \\{2,4,6,8\\}' },
    ],
  }),
  c({
    moduleId: 'ns', topicId: 'sets', difficulty: 'medium', type: 'numeric',
    templateId: 'sets-inclusion-exclusion',
    prompt: 'In a class, $n(A) = 12$, $n(B) = 9$ and $n(A \\cap B) = 4$. Find $n(A \\cup B)$.',
    answer: { kind: 'numeric', value: 17 },
    hints: ['Use $n(A\\cup B) = n(A) + n(B) - n(A\\cap B)$.', 'The overlap must not be counted twice.'],
    solution: [
      { title: 'Apply the formula', latex: 'n(A\\cup B) = 12 + 9 - 4' },
      { title: 'Calculate', latex: '17' },
    ],
    rule: 'n(A ∪ B) = n(A) + n(B) − n(A ∩ B).',
  }),
  c({
    moduleId: 'ns', topicId: 'sets', difficulty: 'easy', type: 'truefalse',
    templateId: 'sets-no-duplicates',
    prompt: 'True or false: the set $\\{1, 2, 2, 3\\}$ has four elements.',
    answer: { kind: 'boolean', value: false },
    hints: ['In a set, each element is listed once.', 'Repeated entries do not create new elements.'],
    solution: [
      { title: 'Remove the repetition', latex: '\\{1,2,2,3\\} = \\{1,2,3\\}' },
      { title: 'Count the distinct elements', detail: 'There are three elements, so the statement is false.' },
    ],
  }),

  /* -------------------------------- Class 7: ratio ------------------------ */
  c({
    moduleId: 'cm', topicId: 'ratio', difficulty: 'easy', type: 'numeric',
    templateId: 'ratio-divide-total',
    prompt: '₹360 is shared between Asha and Ravi in the ratio $5:4$. How many rupees does the larger share contain?',
    answer: { kind: 'numeric', value: 200 },
    hints: ['The ratio has 5 + 4 = 9 equal parts.', 'One part is ₹360 ÷ 9 = ₹40.'],
    solution: [
      { title: 'Find one part', latex: '360 \\div (5+4) = 40' },
      { title: 'Larger share', latex: '5 \\times 40 = 200' },
    ],
  }),
  c({
    moduleId: 'cm', topicId: 'ratio', difficulty: 'medium', type: 'fillblanks',
    templateId: 'ratio-scale-table',
    prompt: 'Complete the equivalent ratios: $3:5 = 9:\\square$ and $3:5 = \\square:25$.',
    answer: {
      kind: 'blanks',
      partial: true,
      blanks: [
        { id: 'first', label: 'First missing term', accepted: ['15'], mode: 'numeric' },
        { id: 'second', label: 'Second missing term', accepted: ['15'], mode: 'numeric' },
      ],
    },
    hints: ['Multiply both terms of 3 : 5 by the same number.', 'For 9 : ?, the first term was multiplied by 3.'],
    solution: [
      { title: 'First pair', latex: '3:5 = (3\\times3):(5\\times3) = 9:15' },
      { title: 'Second pair', latex: '3:5 = (3\\times5):(5\\times5) = 15:25' },
    ],
  }),
  c({
    moduleId: 'cm', topicId: 'ratio', difficulty: 'medium', type: 'matching',
    templateId: 'ratio-equivalent-match',
    prompt: 'Match each ratio with an equivalent ratio.',
    answer: {
      kind: 'matching',
      pairs: [
        { left: '2 : 3', right: '8 : 12' },
        { left: '5 : 4', right: '15 : 12' },
        { left: '7 : 2', right: '21 : 6' },
      ],
    },
    hints: ['Multiply both terms of each ratio by the same number.', 'Compare the simplified forms.'],
    solution: [{ title: 'Simplify each pair', detail: 'All three matched pairs simplify to the left-hand ratio.' }],
  }),

  /* ----------------------------- Class 7: unitary ------------------------- */
  c({
    moduleId: 'cm', topicId: 'unitary', difficulty: 'easy', type: 'numeric',
    templateId: 'unitary-buy-more',
    prompt: 'Seven identical pens cost ₹84. What is the cost of twelve such pens?',
    answer: { kind: 'numeric', value: 144 },
    hints: ['Find the cost of one pen first.', '₹84 ÷ 7 = ₹12 per pen.'],
    solution: [
      { title: 'Cost of one pen', latex: '84 \\div 7 = 12' },
      { title: 'Cost of twelve', latex: '12 \\times 12 = 144' },
    ],
  }),
  c({
    moduleId: 'cm', topicId: 'unitary', difficulty: 'hard', type: 'reasoning',
    templateId: 'unitary-why-valid',
    prompt: 'Explain why the unitary method works when you find the value of many items from the value of some items.',
    answer: {
      kind: 'reasoning',
      minWords: 25,
      rubric: [
        { theme: 'equal value per item', keywords: ['each', 'one item', 'per item', 'same'] },
        { theme: 'division to find one', keywords: ['divide', 'division', 'unit rate'] },
        { theme: 'multiplication to scale', keywords: ['multiply', 'multiplication', 'scale'] },
      ],
    },
    hints: ['Start from the idea that every item has the same price.', 'Name the two operations you use, in order.'],
    solution: [
      { title: 'Find the unit value', detail: 'Division gives the value of one item because the total is shared equally.' },
      { title: 'Scale to the required number', detail: 'Multiplication repeats that equal value the required number of times.' },
    ],
  }),

  /* ---------------------------- Class 7: percentage ----------------------- */
  c({
    moduleId: 'cm', topicId: 'percentage', difficulty: 'easy', type: 'numeric',
    templateId: 'percentage-direct',
    prompt: 'Find $24\\%$ of $350$.',
    answer: { kind: 'numeric', value: 84 },
    hints: ['Write 24% as 24/100.', 'Multiply by 350 and simplify.'],
    solution: [
      { title: 'Convert the percentage', latex: '24\\% = \\tfrac{24}{100}' },
      { title: 'Multiply', latex: '\\tfrac{24}{100}\\times350 = 84' },
    ],
  }),
  c({
    moduleId: 'cm', topicId: 'percentage', difficulty: 'medium', type: 'numeric',
    templateId: 'percentage-reverse-what-percent',
    prompt: '45 is what percentage of 180?',
    answer: { kind: 'numeric', value: 25 },
    hints: ['Divide the part by the whole.', 'Then multiply by 100.'],
    solution: [
      { title: 'Form the fraction', latex: '\\tfrac{45}{180} = \\tfrac14' },
      { title: 'Convert to a percentage', latex: '\\tfrac14 \\times 100\\% = 25\\%' },
    ],
  }),
  c({
    moduleId: 'cm', topicId: 'percentage', difficulty: 'medium', type: 'numeric',
    templateId: 'percentage-missing-base',
    prompt: '$12.5\\%$ of a number is 30. Find the number.',
    answer: { kind: 'numeric', value: 240 },
    hints: ['12.5% is one eighth.', 'If one eighth is 30, the whole is 8 × 30.'],
    solution: [
      { title: 'Write the percentage as a fraction', latex: '12.5\\% = \\tfrac18' },
      { title: 'Find the whole', latex: '30 \\times 8 = 240' },
    ],
  }),
  c({
    moduleId: 'cm', topicId: 'percentage', difficulty: 'medium', type: 'numeric',
    templateId: 'percentage-discount-application',
    prompt: 'A school bag marked at ₹480 is sold at a $15\\%$ discount. Find the discount amount in rupees.',
    answer: { kind: 'numeric', value: 72 },
    hints: ['The discount is 15% of the marked price.', 'Compute 15% of 480.'],
    solution: [
      { title: 'Apply the percentage', latex: '15\\% \\times 480 = \\tfrac{15}{100}\\times480' },
      { title: 'Calculate the discount', latex: '72' },
    ],
  }),
  c({
    moduleId: 'cm', topicId: 'percentage', difficulty: 'hard', type: 'mcq',
    templateId: 'percentage-comparison',
    prompt: 'Which is greater: $30\\%$ of 250 or $45\\%$ of 160?',
    choices: ['30% of 250', '45% of 160', 'They are equal'],
    answer: { kind: 'choice', index: 0 },
    hints: ['Evaluate each percentage separately.', '30% of 250 = 75 and 45% of 160 = 72.'],
    solution: [
      { title: 'First value', latex: '0.30\\times250 = 75' },
      { title: 'Second value', latex: '0.45\\times160 = 72' },
      { title: 'Compare', detail: '75 > 72, so 30% of 250 is greater.' },
    ],
  }),
  c({
    moduleId: 'cm', topicId: 'percentage', difficulty: 'hard', type: 'numeric',
    templateId: 'percentage-increase-then-decrease',
    prompt: 'The price of a book is ₹800. It increases by $25\\%$ and the new price is then reduced by $20\\%$. Find the final price.',
    answer: { kind: 'numeric', value: 800 },
    hints: ['Apply each change to the new price, not the original.', '₹800 → ₹1000 after the increase.'],
    solution: [
      { title: 'Increase by 25%', latex: '800\\times1.25 = 1000' },
      { title: 'Decrease the new price by 20%', latex: '1000\\times0.80 = 800' },
      { title: 'Observe', detail: 'The final price equals the original: the percentages act on different bases.' },
    ],
    rule: 'Percentage changes are applied successively to the current amount.',
  }),
  c({
    moduleId: 'cm', topicId: 'percentage', difficulty: 'medium', type: 'table',
    templateId: 'percentage-table-completion',
    prompt: 'Complete the table showing $25\\%$ of each number.',
    table: { headers: ['Number', '25% of the number'], rows: [['36', ''], ['48', ''], ['60', '']] },
    answer: {
      kind: 'table',
      partial: true,
      cells: [
        { id: '0-1', label: '25% of 36', column: '25% of the number', row: 0, accepted: ['9'], mode: 'numeric' },
        { id: '1-1', label: '25% of 48', column: '25% of the number', row: 1, accepted: ['12'], mode: 'numeric' },
        { id: '2-1', label: '25% of 60', column: '25% of the number', row: 2, accepted: ['15'], mode: 'numeric' },
      ],
    },
    hints: ['25% is one quarter.', 'Divide each number by 4.'],
    solution: [
      { title: 'Use one quarter', latex: '25\\% = \\tfrac14' },
      { title: 'Divide each number by 4', latex: '36\\to9,\\quad 48\\to12,\\quad 60\\to15' },
    ],
  }),
  c({
    moduleId: 'cm', topicId: 'percentage', difficulty: 'medium', type: 'error',
    templateId: 'percentage-error-decimal',
    prompt: 'A student calculates $20\\%$ of 300 and writes “20”. Identify the mistake.',
    choices: ['They used 20 instead of 20/100', 'They multiplied 300 by 100', 'They subtracted 20 from 300'],
    answer: { kind: 'choice', index: 0 },
    hints: ['A percentage must first be written as a fraction of 100.', '20% = 0.2.'],
    solution: [
      { title: 'Write the percentage correctly', latex: '20\\% = \\tfrac{20}{100} = 0.2' },
      { title: 'Multiply', latex: '0.2\\times300 = 60' },
    ],
    rule: 'A percentage of a quantity is (percentage ÷ 100) × quantity.',
  }),

  /* ------------------------- Class 7: profit and loss ---------------------- */
  c({
    moduleId: 'cm', topicId: 'profit-loss', difficulty: 'medium', type: 'numeric',
    templateId: 'profit-loss-percent',
    prompt: 'An article bought for ₹480 is sold for ₹552. Find the profit percentage.',
    answer: { kind: 'numeric', value: 15 },
    hints: ['Profit = selling price − cost price.', 'Profit percentage is calculated on the cost price.'],
    solution: [
      { title: 'Find the profit', latex: '552 - 480 = 72' },
      { title: 'Profit as a percentage of cost', latex: '\\tfrac{72}{480}\\times100\\% = 15\\%' },
    ],
  }),
  c({
    moduleId: 'cm', topicId: 'profit-loss', difficulty: 'hard', type: 'numeric',
    templateId: 'profit-loss-find-cost',
    prompt: 'A cycle is sold for ₹720 at a loss of $10\\%$. Find its cost price.',
    answer: { kind: 'numeric', value: 800 },
    hints: ['A 10% loss means the selling price is 90% of the cost price.', 'Divide 720 by 0.9.'],
    solution: [
      { title: 'Relate selling price to cost', latex: 'SP = 0.90\\times CP' },
      { title: 'Solve', latex: 'CP = 720 \\div 0.9 = 800' },
    ],
  }),
  c({
    moduleId: 'cm', topicId: 'profit-loss', difficulty: 'easy', type: 'truefalse',
    templateId: 'profit-loss-definition',
    prompt: 'True or false: if the selling price is less than the cost price, the seller makes a profit.',
    answer: { kind: 'boolean', value: false },
    hints: ['Compare the two prices.', 'Profit means selling for more than the cost.'],
    solution: [{ title: 'Apply the definition', detail: 'Selling below cost gives a loss, not a profit.' }],
  }),

  /* --------------------------- Class 7: simple interest ------------------- */
  c({
    moduleId: 'cm', topicId: 'simple-interest', difficulty: 'medium', type: 'numeric',
    templateId: 'simple-interest-calculate',
    prompt: 'Find the simple interest on ₹4,500 at $8\\%$ per annum for 3 years.',
    answer: { kind: 'numeric', value: 1080 },
    hints: ['Use SI = PRT ÷ 100.', 'Substitute P = 4500, R = 8 and T = 3.'],
    solution: [
      { title: 'Write the formula', latex: 'SI = \\tfrac{PRT}{100}' },
      { title: 'Substitute', latex: '\\tfrac{4500\\times8\\times3}{100}' },
      { title: 'Calculate', latex: '1080' },
    ],
    rule: 'Simple interest is charged only on the original principal.',
  }),
  c({
    moduleId: 'cm', topicId: 'simple-interest', difficulty: 'medium', type: 'fillblanks',
    templateId: 'simple-interest-formula-steps',
    prompt: 'Complete the calculation of simple interest on ₹2,000 at 5% for 2 years: $I = \\dfrac{2000 \\times 5 \\times 2}{\\square} = \\square$.',
    answer: {
      kind: 'blanks',
      partial: true,
      blanks: [
        { id: 'denominator', label: 'Denominator', accepted: ['100'], mode: 'numeric' },
        { id: 'interest', label: 'Interest in rupees', accepted: ['200'], mode: 'numeric' },
      ],
    },
    hints: ['Simple interest is divided by 100 because the rate is a percentage.', 'The numerator is 20,000.'],
    solution: [
      { title: 'Complete the fraction', latex: 'I = \\tfrac{2000\\times5\\times2}{100}' },
      { title: 'Evaluate', latex: 'I = \\tfrac{20000}{100} = 200' },
    ],
  }),

  /* ----------------------------- Class 7: speed ---------------------------- */
  c({
    moduleId: 'cm', topicId: 'speed-time', difficulty: 'easy', type: 'unit',
    templateId: 'speed-average',
    prompt: 'A bus covers 240 km in 3 hours. Find its average speed.',
    unit: 'km/h',
    answer: { kind: 'unit', value: 80, unit: 'km/h', equivalentUnits: true },
    hints: ['Speed = distance ÷ time.', 'Keep the units as km/h.'],
    solution: [
      { title: 'Write the formula', latex: '\\text{Speed} = \\tfrac{\\text{distance}}{\\text{time}}' },
      { title: 'Substitute', latex: '\\tfrac{240\\text{ km}}{3\\text{ h}} = 80\\text{ km/h}' },
    ],
  }),
  c({
    moduleId: 'cm', topicId: 'speed-time', difficulty: 'medium', type: 'conversion',
    prompt: 'Convert a speed of $54\\text{ km/h}$ into metres per second. Give the value with the unit.',
    unit: 'm/s',
    answer: { kind: 'unit', value: 15, unit: 'm/s', equivalentUnits: true, tolerance: 0.01 },
    hints: ['Multiply by 1000 to change km to m, and divide by 3600 to change hours to seconds.', '54 × 1000 ÷ 3600 = 15.'],
    solution: [
      { title: 'Set up the conversion', latex: '\\tfrac{54\\times1000}{3600}\\text{ m/s}' },
      { title: 'Calculate', latex: '15\\text{ m/s}' },
    ],
  }),

  /* ------------------------ Class 7: algebraic expressions ---------------- */
  c({
    moduleId: 'alg7', topicId: 'expressions', difficulty: 'easy', type: 'expression',
    templateId: 'expressions-collect-like',
    prompt: 'Simplify $3x + 5 - x + 2$.',
    expectedExpression: '2x+7',
    answer: { kind: 'expression', variable: 'x' },
    hints: ['Collect the x terms together.', '3x − x = 2x and 5 + 2 = 7.'],
    solution: [
      { title: 'Group like terms', latex: '(3x - x) + (5 + 2)' },
      { title: 'Simplify', latex: '2x + 7' },
    ],
  }),
  c({
    moduleId: 'alg7', topicId: 'expressions', difficulty: 'medium', type: 'numeric',
    templateId: 'expressions-substitution',
    prompt: 'Evaluate $3x - 4$ when $x = 5$.',
    answer: { kind: 'numeric', value: 11 },
    hints: ['Replace x with 5.', 'Multiply before subtracting.'],
    solution: [
      { title: 'Substitute', latex: '3(5) - 4' },
      { title: 'Calculate', latex: '15 - 4 = 11' },
    ],
  }),
  c({
    moduleId: 'alg7', topicId: 'expressions', difficulty: 'medium', type: 'error',
    templateId: 'expressions-error-expand',
    prompt: 'A student expands $2(x + 3)$ as $2x + 3$. Choose the correction.',
    choices: ['$2x + 6$', '$2x + 5$', '$x + 6$'],
    answer: { kind: 'choice', index: 0 },
    hints: ['Multiply each term inside the bracket by 2.', '2 × x and 2 × 3.'],
    solution: [
      { title: 'Distribute', latex: '2(x+3) = 2x + 6' },
      { title: 'Identify the error', detail: 'The student multiplied only the first term.' },
    ],
  }),
  c({
    moduleId: 'alg7', topicId: 'expressions', difficulty: 'medium', type: 'matching',
    templateId: 'expressions-match-simplified',
    prompt: 'Match each expression with its simplified form.',
    answer: {
      kind: 'matching',
      pairs: [
        { left: '2(x + 3)', right: '2x + 6' },
        { left: '4x - x + 2', right: '3x + 2' },
        { left: 'x + x + x', right: '3x' },
      ],
    },
    hints: ['Expand brackets first.', 'Collect like terms.'],
    solution: [{ title: 'Simplify each expression', detail: 'Distribute where needed, then collect like terms.' }],
  }),

  /* -------------------------- Class 7: linear equations ------------------- */
  c({
    moduleId: 'alg7', topicId: 'equations', difficulty: 'easy', type: 'numeric',
    templateId: 'equations-two-step',
    prompt: 'Solve $4x - 7 = 21$.',
    answer: { kind: 'numeric', value: 7 },
    hints: ['Add 7 to both sides first.', 'Then divide both sides by 4.'],
    solution: [
      { title: 'Add 7', latex: '4x = 28' },
      { title: 'Divide by 4', latex: 'x = 7' },
    ],
  }),
  c({
    moduleId: 'alg7', topicId: 'equations', difficulty: 'hard', type: 'numeric',
    templateId: 'equations-consecutive-word',
    prompt: 'The sum of three consecutive integers is 51. Find the middle integer.',
    answer: { kind: 'numeric', value: 17 },
    hints: ['Let the middle integer be n.', 'The three integers are n − 1, n and n + 1.'],
    solution: [
      { title: 'Form an equation', latex: '(n-1) + n + (n+1) = 51' },
      { title: 'Solve', latex: '3n = 51 \\Rightarrow n = 17' },
    ],
  }),
  c({
    moduleId: 'alg7', topicId: 'equations', difficulty: 'easy', type: 'fillblanks',
    templateId: 'equations-solve-steps',
    prompt: 'Complete the solution of $2x + 5 = 17$: $2x = \\square$, so $x = \\square$.',
    answer: {
      kind: 'blanks',
      partial: true,
      blanks: [
        { id: 'after-subtract', label: 'Value of 2x', accepted: ['12'], mode: 'numeric' },
        { id: 'solution', label: 'Value of x', accepted: ['6'], mode: 'numeric' },
      ],
    },
    hints: ['Subtract 5 from both sides.', 'Then divide both sides by 2.'],
    solution: [
      { title: 'Subtract 5', latex: '2x = 12' },
      { title: 'Divide by 2', latex: 'x = 6' },
    ],
  }),

  /* -------------------------- Class 7: inequalities ----------------------- */
  c({
    moduleId: 'alg7', topicId: 'inequalities', difficulty: 'medium', type: 'mcq',
    templateId: 'inequalities-divide-negative',
    prompt: 'Solve the inequality $-2x > 8$.',
    choices: ['x < -4', 'x > -4', 'x < 4', 'x > 4'],
    answer: { kind: 'choice', index: 0 },
    hints: ['Divide both sides by −2.', 'Dividing by a negative reverses the inequality sign.'],
    solution: [
      { title: 'Divide by −2 and reverse', latex: 'x < -4' },
      { title: 'Check with x = −5', detail: '−2(−5) = 10 > 8, which is true.' },
    ],
    rule: 'Multiplying or dividing an inequality by a negative number reverses its sign.',
  }),
  c({
    moduleId: 'alg7', topicId: 'inequalities', difficulty: 'easy', type: 'numberline',
    templateId: 'inequalities-plot-boundary',
    prompt: 'Plot the smallest integer that satisfies $x \\ge 3$ on the number line.',
    answer: { kind: 'numberline', value: 3, tolerance: 0.4 },
    hints: ['The boundary value itself satisfies ≥.', 'So the smallest integer is 3.'],
    solution: [{ title: 'Interpret the inequality', detail: 'x can equal 3 or be greater, so the smallest integer is 3.' }],
  }),
  c({
    moduleId: 'alg7', topicId: 'inequalities', difficulty: 'easy', type: 'truefalse',
    templateId: 'inequalities-negative-rule',
    prompt: 'True or false: multiplying both sides of an inequality by −3 keeps the inequality sign unchanged.',
    answer: { kind: 'boolean', value: false },
    hints: ['Try 2 < 5 and multiply both sides by −3.', '−6 > −15, so the sign reversed.'],
    solution: [
      { title: 'Test an example', latex: '2 < 5 \\Rightarrow -6 > -15' },
      { title: 'State the rule', detail: 'The sign must reverse when multiplying by a negative number.' },
    ],
  }),

  /* --------------------------- Class 7: lines and angles ------------------ */
  c({
    moduleId: 'geo7', topicId: 'lines-angles', difficulty: 'easy', type: 'angle',
    templateId: 'lines-angles-straight-line',
    prompt: 'Two angles lie on a straight line. One is $65^{\\circ}$. Find the other.',
    diagram: { kind: 'angle', label: 'Angles on a straight line', values: [65] },
    answer: { kind: 'angle', value: 115, tolerance: 0.5 },
    hints: ['Angles on a straight line add to 180°.', '180 − 65.'],
    solution: [
      { title: 'Use the straight-angle fact', latex: 'x + 65^{\\circ} = 180^{\\circ}' },
      { title: 'Subtract', latex: 'x = 115^{\\circ}' },
    ],
  }),
  c({
    moduleId: 'geo7', topicId: 'lines-angles', difficulty: 'easy', type: 'angle',
    templateId: 'lines-angles-vertically-opposite',
    prompt: 'Two straight lines cross. One angle is $47^{\\circ}$. Find the vertically opposite angle.',
    answer: { kind: 'angle', value: 47, tolerance: 0.5 },
    hints: ['Vertically opposite angles are equal.', 'No calculation is needed beyond the property.'],
    solution: [{ title: 'Apply the property', detail: 'Vertically opposite angles are equal, so the angle is 47°.' }],
  }),
  c({
    moduleId: 'geo7', topicId: 'lines-angles', difficulty: 'hard', type: 'reasoning',
    templateId: 'lines-angles-why-180',
    prompt: 'Explain why the angles on a straight line add up to $180^{\\circ}$.',
    answer: {
      kind: 'reasoning',
      minWords: 20,
      rubric: [
        { theme: 'straight angle', keywords: ['straight angle', 'half turn', 'straight line'] },
        { theme: 'two right angles', keywords: ['90', 'right angle'] },
        { theme: 'sum', keywords: ['sum', 'add', 'total'] },
      ],
    },
    hints: ['A full turn is 360°.', 'A straight line is half of a full turn.'],
    solution: [
      { title: 'Start from a full turn', detail: 'One complete rotation is 360°.' },
      { title: 'Halve it', detail: 'A straight line is half a turn, so its angles total 180°, which is two right angles.' },
    ],
  }),

  /* ----------------------------- Class 7: triangles ----------------------- */
  c({
    moduleId: 'geo7', topicId: 'triangles', difficulty: 'easy', type: 'angle',
    templateId: 'triangles-angle-sum',
    prompt: 'Two angles of a triangle are $58^{\\circ}$ and $67^{\\circ}$. Find the third angle.',
    diagram: { kind: 'triangle', labels: ['58°', '67°', '?'] },
    answer: { kind: 'angle', value: 55, tolerance: 0.5 },
    hints: ['The angles of a triangle add to 180°.', '58 + 67 = 125.'],
    solution: [
      { title: 'Use the angle sum', latex: '58^{\\circ} + 67^{\\circ} + x = 180^{\\circ}' },
      { title: 'Solve', latex: 'x = 55^{\\circ}' },
    ],
  }),
  c({
    moduleId: 'geo7', topicId: 'triangles', difficulty: 'medium', type: 'angle',
    templateId: 'triangles-exterior-angle',
    prompt: 'An exterior angle of a triangle is $120^{\\circ}$ and one interior opposite angle is $45^{\\circ}$. Find the other interior opposite angle.',
    answer: { kind: 'angle', value: 75, tolerance: 0.5 },
    hints: ['An exterior angle equals the sum of the two interior opposite angles.', '45 + x = 120.'],
    solution: [
      { title: 'Apply the exterior angle theorem', latex: 'x + 45^{\\circ} = 120^{\\circ}' },
      { title: 'Solve', latex: 'x = 75^{\\circ}' },
    ],
  }),
  c({
    moduleId: 'geo7', topicId: 'triangles', difficulty: 'easy', type: 'truefalse',
    templateId: 'triangles-equilateral-angles',
    prompt: 'True or false: each angle of an equilateral triangle is $60^{\\circ}$.',
    answer: { kind: 'boolean', value: true },
    hints: ['All three angles are equal.', '180° ÷ 3.'],
    solution: [
      { title: 'Use equal angles', latex: '3x = 180^{\\circ}' },
      { title: 'Solve', latex: 'x = 60^{\\circ}' },
    ],
  }),

  /* ---------------------------- Class 7: Pythagoras ----------------------- */
  c({
    moduleId: 'geo7', topicId: 'pythagoras', difficulty: 'easy', type: 'numeric',
    templateId: 'pythagoras-hypotenuse-345',
    prompt: 'A right triangle has legs $9\\text{ cm}$ and $12\\text{ cm}$. Find the hypotenuse in centimetres.',
    diagram: { kind: 'triangle', labels: ['9 cm', '12 cm', '?'] },
    answer: { kind: 'numeric', value: 15 },
    hints: ['Use $a^2 + b^2 = c^2$.', '81 + 144 = 225.'],
    solution: [
      { title: 'Substitute', latex: 'c^2 = 9^2 + 12^2' },
      { title: 'Add and take the root', latex: 'c^2 = 225 \\Rightarrow c = 15' },
    ],
  }),
  c({
    moduleId: 'geo7', topicId: 'pythagoras', difficulty: 'medium', type: 'numeric',
    templateId: 'pythagoras-find-leg',
    prompt: 'A right triangle has hypotenuse $13\\text{ m}$ and one leg $5\\text{ m}$. Find the other leg in metres.',
    answer: { kind: 'numeric', value: 12 },
    hints: ['Rearrange the theorem to find a leg.', '169 − 25 = 144.'],
    solution: [
      { title: 'Rearrange', latex: 'b^2 = 13^2 - 5^2' },
      { title: 'Calculate', latex: 'b^2 = 144 \\Rightarrow b = 12' },
    ],
  }),

  /* ----------------------------- Class 7: congruence ---------------------- */
  c({
    moduleId: 'geo7', topicId: 'congruence', difficulty: 'easy', type: 'mcq',
    templateId: 'congruence-criterion-sas',
    prompt: 'Two sides and the included angle of one triangle equal two sides and the included angle of another. Which criterion proves them congruent?',
    choices: ['SAS', 'SSS', 'ASA', 'RHS'],
    answer: { kind: 'choice', index: 0 },
    hints: ['The included angle lies between the two sides.', 'The letters name the parts in order.'],
    solution: [{ title: 'Identify the parts', detail: 'Side–Angle–Side (SAS) matches the given information.' }],
  }),
  c({
    moduleId: 'geo7', topicId: 'congruence', difficulty: 'medium', type: 'matching',
    templateId: 'congruence-criteria-match',
    prompt: 'Match each congruence criterion with the information it uses.',
    answer: {
      kind: 'matching',
      pairs: [
        { left: 'SSS', right: 'three pairs of equal sides' },
        { left: 'ASA', right: 'two angles and the included side' },
        { left: 'RHS', right: 'right angle, hypotenuse and one side' },
      ],
    },
    hints: ['Read each abbreviation letter by letter.', 'The middle letter is the included part.'],
    solution: [{ title: 'Expand each abbreviation', detail: 'SSS: side-side-side; ASA: angle-side-angle; RHS: right angle-hypotenuse-side.' }],
  }),

  /* ---------------------------- Class 7: construction --------------------- */
  c({
    moduleId: 'geo7', topicId: 'construction', difficulty: 'medium', type: 'ordering',
    templateId: 'construction-perpendicular-bisector-order',
    prompt: 'Arrange the steps for constructing the perpendicular bisector of a segment AB.',
    choices: [
      'Draw the line through the two intersection points',
      'With centre A, draw arcs above and below AB using a radius more than half of AB',
      'With the same radius and centre B, draw arcs cutting the first arcs',
      'Mark the two points where the arcs intersect',
    ],
    answer: { kind: 'ordering', order: [1, 2, 3, 0] },
    hints: ['Both endpoint arcs must exist before they can intersect.', 'The line is drawn last.'],
    solution: [
      { title: 'Draw arcs from A and B', detail: 'Use the same radius from each endpoint so the arcs meet.' },
      { title: 'Join the intersections', detail: 'The joining line is the perpendicular bisector.' },
    ],
  }),

  /* ------------------------------ Class 7: symmetry ----------------------- */
  c({
    moduleId: 'geo7', topicId: 'symmetry', difficulty: 'easy', type: 'numeric',
    templateId: 'symmetry-square-rotational',
    prompt: 'What is the order of rotational symmetry of a square?',
    answer: { kind: 'numeric', value: 4 },
    hints: ['How many quarter turns bring the square onto itself?', 'Count the positions that look identical.'],
    solution: [{ title: 'Count the matching positions', detail: 'A square maps onto itself after 90°, 180°, 270° and 360°, so the order is 4.' }],
  }),
  c({
    moduleId: 'geo7', topicId: 'symmetry', difficulty: 'medium', type: 'multiselect',
    templateId: 'symmetry-letters-line',
    prompt: 'Select every capital letter that has a vertical line of symmetry.',
    choices: ['A', 'H', 'O', 'F', 'P'],
    answer: { kind: 'multi', indices: [0, 1, 2], partial: true },
    hints: ['Imagine folding each letter down the middle.', 'F and P are not mirror images left and right.'],
    solution: [{ title: 'Test the fold', detail: 'A, H and O map onto themselves when folded vertically.' }],
  }),

  /* ------------------------------- Class 7: solids ------------------------ */
  c({
    moduleId: 'geo7', topicId: 'solids-views', difficulty: 'medium', type: 'matching',
    templateId: 'solids-faces-match',
    prompt: 'Match each solid with its number of faces.',
    answer: {
      kind: 'matching',
      pairs: [
        { left: 'Cube', right: '6 square faces' },
        { left: 'Triangular prism', right: '3 rectangles and 2 triangles' },
        { left: 'Square pyramid', right: '4 triangles and 1 square' },
      ],
    },
    hints: ['Count every flat surface, including the base.', 'A cube has a top, bottom and four sides.'],
    solution: [{ title: 'Count the faces', detail: 'Cube: 6; triangular prism: 2 triangles + 3 rectangles = 5; square pyramid: 4 triangles + 1 square = 5.' }],
  }),
  c({
    moduleId: 'geo7', topicId: 'solids-views', difficulty: 'easy', type: 'numeric',
    templateId: 'solids-cube-edges',
    prompt: 'How many edges does a cube have?',
    answer: { kind: 'numeric', value: 12 },
    hints: ['Count the top square, the bottom square and the vertical edges.', '4 + 4 + 4.'],
    solution: [{ title: 'Count by groups', latex: '4 + 4 + 4 = 12' }],
  }),

  /* ------------------------------ Class 7: polygons ----------------------- */
  c({
    moduleId: 'geo7', topicId: 'polygons', difficulty: 'medium', type: 'numeric',
    templateId: 'polygons-interior-sum',
    prompt: 'Find the sum of the interior angles of a hexagon, in degrees.',
    answer: { kind: 'numeric', value: 720 },
    hints: ['Use (n − 2) × 180°.', 'A hexagon has 6 sides.'],
    solution: [
      { title: 'Substitute n = 6', latex: '(6-2)\\times180^{\\circ}' },
      { title: 'Calculate', latex: '720^{\\circ}' },
    ],
  }),
  c({
    moduleId: 'geo7', topicId: 'polygons', difficulty: 'hard', type: 'angle',
    templateId: 'polygons-regular-octagon',
    prompt: 'Find one interior angle of a regular octagon.',
    answer: { kind: 'angle', value: 135, tolerance: 0.5 },
    hints: ['The interior angle sum is 1080°.', 'Divide by 8.'],
    solution: [
      { title: 'Find the sum', latex: '(8-2)\\times180^{\\circ} = 1080^{\\circ}' },
      { title: 'Divide equally', latex: '\\tfrac{1080}{8} = 135^{\\circ}' },
    ],
  }),

  /* ------------------------------- Class 7: circles ---------------------- */
  c({
    moduleId: 'geo7', topicId: 'circles', difficulty: 'medium', type: 'numeric',
    templateId: 'circles-circumference-22-7',
    prompt: 'Find the circumference of a circle of radius $7\\text{ cm}$. Use $\\pi = \\tfrac{22}{7}$.',
    answer: { kind: 'numeric', value: 44, tolerance: 0.05 },
    hints: ['Circumference = 2πr.', '2 × 22/7 × 7.'],
    solution: [
      { title: 'Substitute', latex: 'C = 2\\times\\tfrac{22}{7}\\times7' },
      { title: 'Calculate', latex: 'C = 44\\text{ cm}' },
    ],
  }),
  c({
    moduleId: 'geo7', topicId: 'circles', difficulty: 'medium', type: 'numeric',
    templateId: 'circles-area-22-7',
    prompt: 'Find the area of a circle of radius $7\\text{ cm}$. Use $\\pi = \\tfrac{22}{7}$.',
    answer: { kind: 'numeric', value: 154, tolerance: 0.1 },
    hints: ['Area = πr².', '(22/7) × 49.'],
    solution: [
      { title: 'Substitute', latex: 'A = \\tfrac{22}{7}\\times7^2' },
      { title: 'Calculate', latex: 'A = 154\\text{ cm}^2' },
    ],
  }),

  /* ------------------------------- Class 7: perimeter -------------------- */
  c({
    moduleId: 'men7', topicId: 'perimeter', difficulty: 'easy', type: 'unit',
    templateId: 'perimeter-rectangle',
    prompt: 'Find the perimeter of a rectangle of length $12\\text{ cm}$ and breadth $5\\text{ cm}$.',
    unit: 'cm',
    answer: { kind: 'unit', value: 34, unit: 'cm', equivalentUnits: true },
    hints: ['Perimeter = 2(l + b).', '12 + 5 = 17.'],
    solution: [
      { title: 'Substitute', latex: 'P = 2(12+5)' },
      { title: 'Calculate', latex: 'P = 34\\text{ cm}' },
    ],
  }),
  c({
    moduleId: 'men7', topicId: 'perimeter', difficulty: 'easy', type: 'unit',
    templateId: 'perimeter-square',
    prompt: 'Find the perimeter of a square of side $9\\text{ cm}$.',
    unit: 'cm',
    answer: { kind: 'unit', value: 36, unit: 'cm', equivalentUnits: true },
    hints: ['A square has four equal sides.', '4 × 9.'],
    solution: [{ title: 'Multiply by four', latex: 'P = 4\\times9 = 36\\text{ cm}' }],
  }),

  /* -------------------------------- Class 7: area ------------------------ */
  c({
    moduleId: 'men7', topicId: 'area', difficulty: 'easy', type: 'unit',
    templateId: 'area-rectangle',
    prompt: 'Find the area of a rectangle of length $12\\text{ cm}$ and breadth $5\\text{ cm}$.',
    unit: 'cm²',
    answer: { kind: 'unit', value: 60, unit: 'cm²', equivalentUnits: true },
    hints: ['Area = length × breadth.', 'Keep the unit as cm².'],
    solution: [
      { title: 'Multiply', latex: 'A = 12\\times5 = 60\\text{ cm}^2' },
      { title: 'Check the unit', detail: 'cm × cm = cm², not cm.' },
    ],
  }),
  c({
    moduleId: 'men7', topicId: 'area', difficulty: 'medium', type: 'unit',
    templateId: 'area-triangle',
    prompt: 'Find the area of a triangle of base $14\\text{ cm}$ and height $9\\text{ cm}$.',
    unit: 'cm²',
    answer: { kind: 'unit', value: 63, unit: 'cm²', equivalentUnits: true },
    hints: ['Area = ½ × base × height.', '14 × 9 = 126.'],
    solution: [
      { title: 'Substitute', latex: 'A = \\tfrac12\\times14\\times9' },
      { title: 'Calculate', latex: 'A = 63\\text{ cm}^2' },
    ],
  }),

  /* ------------------------------- Class 7: volume ----------------------- */
  c({
    moduleId: 'men7', topicId: 'volume-surface', difficulty: 'easy', type: 'unit',
    templateId: 'volume-cube',
    prompt: 'Find the volume of a cube of edge $6\\text{ cm}$.',
    unit: 'cm³',
    answer: { kind: 'unit', value: 216, unit: 'cm³', equivalentUnits: true },
    hints: ['Volume of a cube = a³.', '6 × 6 × 6.'],
    solution: [{ title: 'Cube the edge', latex: 'V = 6^3 = 216\\text{ cm}^3' }],
  }),

  /* ----------------------------- Class 7: statistics --------------------- */
  c({
    moduleId: 'data7', topicId: 'statistics', difficulty: 'easy', type: 'numeric',
    templateId: 'statistics-mean',
    prompt: 'Find the mean of $12,\\; 15,\\; 18,\\; 21,\\; 24$.',
    answer: { kind: 'numeric', value: 18 },
    hints: ['Add the values, then divide by how many there are.', 'The total is 90.'],
    solution: [
      { title: 'Add', latex: '12+15+18+21+24 = 90' },
      { title: 'Divide by 5', latex: '\\tfrac{90}{5} = 18' },
    ],
  }),
  c({
    moduleId: 'data7', topicId: 'statistics', difficulty: 'medium', type: 'numeric',
    templateId: 'statistics-median',
    prompt: 'Find the median of $7,\\; 3,\\; 9,\\; 5,\\; 11$.',
    answer: { kind: 'numeric', value: 7 },
    hints: ['Sort the values first.', 'With five values, the median is the third.'],
    solution: [
      { title: 'Sort', latex: '3, 5, 7, 9, 11' },
      { title: 'Take the middle value', latex: '7' },
    ],
  }),
  c({
    moduleId: 'data7', topicId: 'statistics', difficulty: 'medium', type: 'table',
    templateId: 'statistics-frequency-table',
    prompt: 'The data are $2, 3, 2, 4, 2, 3, 5$. Complete the frequency table.',
    table: {
      headers: ['Value', 'Tally', 'Frequency'],
      rows: [['2', '|||', ''], ['3', '||', ''], ['4', '|', ''], ['5', '|', '']],
    },
    answer: {
      kind: 'table',
      partial: true,
      cells: [
        { id: '0-2', label: 'Frequency of 2', column: 'Frequency', row: 0, accepted: ['3'], mode: 'numeric' },
        { id: '1-2', label: 'Frequency of 3', column: 'Frequency', row: 1, accepted: ['2'], mode: 'numeric' },
        { id: '2-2', label: 'Frequency of 4', column: 'Frequency', row: 2, accepted: ['1'], mode: 'numeric' },
        { id: '3-2', label: 'Frequency of 5', column: 'Frequency', row: 3, accepted: ['1'], mode: 'numeric' },
      ],
    },
    hints: ['Count how many times each value appears.', 'The frequencies must add to 7.'],
    solution: [
      { title: 'Count each value', detail: '2 appears three times, 3 twice, 4 once and 5 once.' },
      { title: 'Check the total', latex: '3+2+1+1 = 7' },
    ],
  }),

  /* ----------------------------- Class 7: probability -------------------- */
  c({
    moduleId: 'data7', topicId: 'probability', difficulty: 'easy', type: 'fraction',
    templateId: 'probability-even-die',
    prompt: 'A fair six-sided die is rolled once. Find the probability of getting an even number.',
    answer: { kind: 'rational', value: { n: 1, d: 2 } },
    hints: ['Count the favourable outcomes: 2, 4 and 6.', 'Divide by the six possible outcomes.'],
    solution: [
      { title: 'Count outcomes', latex: '\\text{favourable} = 3,\\quad \\text{total} = 6' },
      { title: 'Simplify', latex: '\\tfrac{3}{6} = \\tfrac12' },
    ],
    rule: 'Probability = favourable outcomes ÷ total equally likely outcomes.',
  }),
  c({
    moduleId: 'data7', topicId: 'probability', difficulty: 'medium', type: 'truefalse',
    templateId: 'probability-impossible',
    prompt: 'True or false: the probability of an impossible event is 1.',
    answer: { kind: 'boolean', value: false },
    hints: ['Probabilities lie between 0 and 1.', 'An impossible event cannot happen.'],
    solution: [{ title: 'Recall the scale', detail: 'An impossible event has probability 0; a certain event has probability 1.' }],
  }),

  /* ------------------------------ Class 8: rational ---------------------- */
  c({
    moduleId: 'rational', topicId: 'between', difficulty: 'medium', type: 'fraction',
    templateId: 'rational-between-positive',
    prompt: 'Write one rational number strictly between $\\tfrac{2}{5}$ and $\\tfrac{3}{5}$.',
    answer: { kind: 'between', low: { n: 2, d: 5 }, high: { n: 3, d: 5 } },
    hints: ['Use a denominator of 10.', 'There are several correct answers.'],
    solution: [
      { title: 'Use a finer denominator', latex: '\\tfrac25 = \\tfrac{4}{10},\\quad \\tfrac35 = \\tfrac{6}{10}' },
      { title: 'Choose the value between', latex: '\\tfrac{5}{10} = \\tfrac12' },
    ],
  }),
  c({
    moduleId: 'rational', topicId: 'order', difficulty: 'medium', type: 'ordering',
    templateId: 'rational-order-mixed-signs',
    prompt: 'Arrange in ascending order: $-\\tfrac34,\\; \\tfrac12,\\; -\\tfrac18,\\; \\tfrac34$.',
    choices: ['-3/4', '1/2', '-1/8', '3/4'],
    answer: { kind: 'ordering', order: [0, 2, 1, 3] },
    hints: ['Negative values come first.', 'Compare −3/4 and −1/8 on the number line.'],
    solution: [
      { title: 'Order the negatives', latex: '-\\tfrac34 < -\\tfrac18' },
      { title: 'Then the positives', latex: '\\tfrac12 < \\tfrac34' },
    ],
  }),

  /* ------------------------------- Class 8: linear ----------------------- */
  c({
    moduleId: 'linear', topicId: 'word-problems', difficulty: 'hard', type: 'numeric',
    templateId: 'linear-word-ages',
    prompt: 'A father is three times as old as his son. In 12 years, he will be twice as old as his son. Find the son’s present age in years.',
    answer: { kind: 'numeric', value: 12 },
    hints: ['Let the son’s age be x; the father is 3x.', 'In 12 years: 3x + 12 = 2(x + 12).'],
    solution: [
      { title: 'Form the equation', latex: '3x + 12 = 2(x + 12)' },
      { title: 'Solve', latex: '3x + 12 = 2x + 24 \\Rightarrow x = 12' },
      { title: 'Check', detail: 'Now 12 and 36; in 12 years 24 and 48, and 48 = 2 × 24.' },
    ],
  }),
  c({
    moduleId: 'linear', topicId: 'verify', difficulty: 'easy', type: 'truefalse',
    templateId: 'linear-verify-solution',
    prompt: 'True or false: $x = 4$ is a solution of $3x - 5 = 7$.',
    answer: { kind: 'boolean', value: true },
    hints: ['Substitute x = 4.', '3(4) − 5 = 7.'],
    solution: [
      { title: 'Substitute', latex: '3(4)-5 = 12-5 = 7' },
      { title: 'Compare', detail: 'Both sides equal 7, so x = 4 is a solution.' },
    ],
  }),

  /* --------------------------- Class 8: quadrilaterals ------------------- */
  c({
    moduleId: 'quadrilaterals', topicId: 'angle-sum', difficulty: 'easy', type: 'angle',
    prompt: 'Three angles of a quadrilateral are $85^{\\circ}$, $95^{\\circ}$ and $110^{\\circ}$. Find the fourth angle.',
    answer: { kind: 'angle', value: 70, tolerance: 0.5 },
    hints: ['A quadrilateral’s angles sum to 360°.', '85 + 95 + 110 = 290.'],
    solution: [
      { title: 'Use the angle sum', latex: '85+95+110+x = 360' },
      { title: 'Solve', latex: 'x = 70^{\\circ}' },
    ],
  }),
  c({
    moduleId: 'quadrilaterals', topicId: 'regular', difficulty: 'medium', type: 'angle',
    templateId: 'quadrilaterals-regular-pentagon',
    prompt: 'Find one interior angle of a regular pentagon.',
    answer: { kind: 'angle', value: 108, tolerance: 0.5 },
    hints: ['Interior sum = (5 − 2) × 180°.', 'Divide by 5.'],
    solution: [
      { title: 'Find the sum', latex: '3\\times180^{\\circ} = 540^{\\circ}' },
      { title: 'Divide equally', latex: '\\tfrac{540}{5} = 108^{\\circ}' },
    ],
  }),

  /* ------------------------------ Class 8: algebra ----------------------- */
  c({
    moduleId: 'algebra', topicId: 'identities', difficulty: 'medium', type: 'expression',
    templateId: 'algebra-square-sum-identity',
    prompt: 'Expand and simplify $(x + 7)^2$.',
    expectedExpression: 'x^2+14x+49',
    answer: { kind: 'expression', variable: 'x' },
    hints: ['Use (a + b)² = a² + 2ab + b².', 'Here a = x and b = 7.'],
    solution: [
      { title: 'Apply the identity', latex: '(x+7)^2 = x^2 + 2(x)(7) + 7^2' },
      { title: 'Simplify', latex: 'x^2 + 14x + 49' },
    ],
  }),
  c({
    moduleId: 'algebra', topicId: 'factorisation', difficulty: 'medium', type: 'expression',
    templateId: 'algebra-factorise-common',
    prompt: 'Factorise $12x^3 - 18x^2$.',
    expectedExpression: '6x^2(2x-3)',
    answer: { kind: 'expression', variable: 'x' },
    hints: ['Take out the highest common numerical factor.', 'Also take out the highest common power of x.'],
    solution: [
      { title: 'Find the common factor', latex: '6x^2' },
      { title: 'Factorise', latex: '12x^3 - 18x^2 = 6x^2(2x - 3)' },
    ],
  }),

  /* ----------------------------- Class 8: mensuration -------------------- */
  c({
    moduleId: 'mensuration', topicId: 'cube', difficulty: 'easy', type: 'unit',
    prompt: 'Find the total surface area of a cube of edge $7\\text{ cm}$.',
    unit: 'cm²',
    answer: { kind: 'unit', value: 294, unit: 'cm²', equivalentUnits: true },
    hints: ['A cube has six equal square faces.', 'Each face has area 7².'],
    solution: [
      { title: 'Area of one face', latex: '7^2 = 49' },
      { title: 'Six faces', latex: '6\\times49 = 294\\text{ cm}^2' },
    ],
  }),
  c({
    moduleId: 'mensuration', topicId: 'unit-conversion', difficulty: 'medium', type: 'conversion',
    prompt: 'Convert $1.5\\text{ m}^2$ into square centimetres. Give the value with the unit.',
    unit: 'cm²',
    answer: { kind: 'unit', value: 15000, unit: 'cm²', equivalentUnits: true, tolerance: 0.5 },
    hints: ['1 m = 100 cm, so 1 m² = 10,000 cm².', 'Multiply by 10,000.'],
    solution: [
      { title: 'Square the length conversion', latex: '1\\text{ m}^2 = 100^2\\text{ cm}^2 = 10000\\text{ cm}^2' },
      { title: 'Multiply', latex: '1.5\\times10000 = 15000\\text{ cm}^2' },
    ],
    rule: 'Area units scale by the square of the length conversion factor.',
  }),
  c({
    moduleId: 'mensuration', topicId: 'word-problems', difficulty: 'hard', type: 'numeric',
    templateId: 'mensuration-paint-cost',
    prompt: 'A rectangular wall is $6\\text{ m}$ long and $4\\text{ m}$ high. One litre of paint covers $8\\text{ m}^2$. How many litres are needed for one coat?',
    answer: { kind: 'numeric', value: 3, tolerance: 0.01 },
    hints: ['Find the wall area first.', 'Divide the area by 8.'],
    solution: [
      { title: 'Wall area', latex: '6\\times4 = 24\\text{ m}^2' },
      { title: 'Paint needed', latex: '24 \\div 8 = 3\\text{ litres}' },
    ],
  }),

  /* ------------------------------ Class 8: exponents --------------------- */
  c({
    moduleId: 'exponents', topicId: 'laws', difficulty: 'medium', type: 'numeric',
    templateId: 'exponents-simplify-quotient',
    prompt: 'Evaluate $\\dfrac{3^4 \\times 3^2}{3^3}$.',
    answer: { kind: 'numeric', value: 27 },
    hints: ['Add the exponents in the numerator.', 'Then subtract the denominator’s exponent.'],
    solution: [
      { title: 'Combine the numerator', latex: '3^{4+2} = 3^6' },
      { title: 'Subtract the denominator exponent', latex: '3^{6-3} = 3^3 = 27' },
    ],
  }),
  c({
    moduleId: 'exponents', topicId: 'compound-interest', difficulty: 'hard', type: 'numeric',
    templateId: 'compound-interest-two-years',
    prompt: 'Find the compound interest on ₹5,000 at $10\\%$ per annum for 2 years, compounded annually.',
    answer: { kind: 'numeric', value: 1050, tolerance: 0.5 },
    hints: ['Amount = P(1 + R/100)^n.', '5000 × 1.1² = 6050.'],
    solution: [
      { title: 'Find the amount', latex: 'A = 5000\\left(1+\\tfrac{10}{100}\\right)^2' },
      { title: 'Evaluate', latex: 'A = 5000\\times1.21 = 6050' },
      { title: 'Subtract the principal', latex: 'CI = 6050 - 5000 = 1050' },
    ],
  }),
  c({
    moduleId: 'exponents', topicId: 'discount', difficulty: 'medium', type: 'numeric',
    templateId: 'discount-successive',
    prompt: 'A shirt marked at ₹1,200 is sold at two successive discounts of $10\\%$ and $5\\%$. Find the final selling price.',
    answer: { kind: 'numeric', value: 1026 },
    hints: ['Apply the first discount, then the second to the new price.', '₹1,200 → ₹1,080 → ₹1,026.'],
    solution: [
      { title: 'After 10% discount', latex: '1200\\times0.90 = 1080' },
      { title: 'After a further 5%', latex: '1080\\times0.95 = 1026' },
    ],
    rule: 'Successive discounts multiply; they do not add.',
  }),
];

/** Curated questions for a topic, in bank order. */
export function curatedForTopic(moduleId: string, topicId: string): Question[] {
  return CURATED_QUESTIONS.filter((q) => q.moduleId === moduleId && q.topicId === topicId);
}
