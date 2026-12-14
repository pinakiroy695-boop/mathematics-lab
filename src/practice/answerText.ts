import { Question } from '../types';
import { fractionToString } from '../mathematics/fractions';

/** A human-readable answer statement for a question, used in worked examples. */
export function answerStatement(question: Question): string {
  const answer = question.answer;
  switch (answer.kind) {
    case 'rational':
      return fractionToString(answer.value);
    case 'numeric':
      return String(Number(answer.value.toPrecision(12)));
    case 'angle':
      return `${Number(answer.value.toFixed(2))}°`;
    case 'unit':
      return `${Number(answer.value.toFixed(2))} ${answer.unit}`;
    case 'expression':
      return (question.expectedExpression ?? '').replace(/\*/g, ' × ');
    case 'choice':
      return question.choices?.[answer.index] ?? '';
    case 'boolean':
      return answer.value ? 'True' : 'False';
    case 'between':
      return `Any value between ${fractionToString(answer.low)} and ${fractionToString(answer.high)}`;
    case 'multi':
      return answer.indices.map((i) => question.choices?.[i] ?? String(i + 1)).join(', ');
    case 'matching':
      return answer.pairs.map((pair) => `${pair.left} → ${pair.right}`).join('; ');
    case 'ordering':
      return answer.order.map((i) => question.choices?.[i] ?? String(i)).join(' → ');
    case 'blanks':
      return answer.blanks.map((blank) => `${blank.label}: ${blank.accepted[0]}`).join('; ');
    case 'table':
      return answer.cells.map((cell) => `${cell.label}: ${cell.accepted[0]}`).join('; ');
    case 'numberline':
      return String(answer.value);
    case 'sequence':
      return answer.values.join(', ');
    case 'estimation':
      return `${answer.low}–${answer.high}`;
    case 'reasoning':
      return answer.rubric.map((row) => row.theme).join(', ');
  }
}
