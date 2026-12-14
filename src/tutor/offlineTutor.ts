import { Question } from '../types';
import { answerStatement } from '../practice/answerText';
import { expectedAnswerText } from '../practice/validators';
import { generateForTopic } from '../practice/generators';
import { Rng } from '../mathematics/random';
import { MODULE_BY_ID } from '../content/curriculum';
import { TutorContext, TutorMode, TutorRequest, TutorResponse, TutorSection } from './types';

const stripMath = (text: string) => text.replace(/\$/g, '').replace(/\s+/g, ' ').trim();

function plan(question: Question): string {
  return question.solution.map((step, i) => `${i + 1}. ${step.title}`).join('\n');
}

function misconception(question: Question, studentAnswer: string, correct: boolean): string {
  if (!studentAnswer.trim()) return 'The answer was left blank, so there is no working to compare yet.';
  if (correct) return 'The answer matches, so there is no misconception to correct here.';
  const answer = question.answer;
  if (answer.kind === 'numeric' || answer.kind === 'angle' || answer.kind === 'numberline') {
    const submitted = Number(studentAnswer.replace(/[^\d.-]/g, ''));
    if (Number.isFinite(submitted) && Number.isFinite(answer.value)) {
      if (submitted === -answer.value) return 'The sign is reversed. Check whether the answer should be negative or positive.';
      if (Math.abs(submitted * 10 - answer.value) < 1e-9 || Math.abs(submitted - answer.value * 10) < 1e-9) {
        return 'The digits look right but the decimal place is wrong. Estimate the size of the answer before calculating.';
      }
      if (Math.abs(submitted - answer.value) < 1) return 'The answer is close but not exact. Recheck the final arithmetic step.';
    }
  }
  if (answer.kind === 'rational' || question.type === 'fraction') {
    if (!studentAnswer.includes('/')) return 'A fraction answer is expected here. Write it as numerator/denominator, or an equivalent decimal.';
  }
  if (answer.kind === 'unit') return 'Check both parts: the number and the unit. A correct number with the wrong unit is still incomplete.';
  if (answer.kind === 'expression') return 'Compare the expanded or simplified form term by term, not just the first term.';
  if (answer.kind === 'choice') return `The chosen option does not satisfy the condition. Test each option by substituting it back.`;
  return 'Compare your first step with the worked method and find where the two diverge.';
}

function alternativeMethod(question: Question): { title: string; body: string } {
  const topic = `${question.moduleId}:${question.topicId}`;
  const table: Record<string, { title: string; body: string }> = {
    'rational:add-sub': {
      title: 'Use decimals to check',
      body: 'Convert each fraction to a decimal, add or subtract, then convert the result back to a fraction. This is a check, not a substitute for showing the common-denominator method.',
    },
    'ns:fractions': {
      title: 'Draw the fractions',
      body: 'Draw two equal bars, split one into the first denominator and the other into the second. Shade each fraction and compare the shaded lengths. Then confirm with a common denominator.',
    },
    'cm:percentage': {
      title: 'Use the unitary method',
      body: 'Find 1% first by dividing by 100, then multiply by the required percentage. For reverse questions, divide the part by the percentage to recover the whole.',
    },
    'exponents:percentage': {
      title: 'Use a multiplier',
      body: 'An increase of r% multiplies by (1 + r/100); a decrease multiplies by (1 − r/100). Successive changes multiply their multipliers.',
    },
    'alg7:equations': {
      title: 'Balance the equation',
      body: 'Instead of moving terms, perform the same operation on both sides. Subtract the constant from both sides, then divide both sides by the coefficient.',
    },
    'linear:two-step': {
      title: 'Work backwards',
      body: 'Start from the result and undo the operations in reverse order: undo addition/subtraction first, then multiplication/division.',
    },
    'geo7:pythagoras': {
      title: 'Rearrange before substituting',
      body: 'For a missing leg use b² = c² − a². For the hypotenuse use c² = a² + b². Substitute only after rearranging, so the square root is the last step.',
    },
    'men7:area': {
      title: 'Split the shape',
      body: 'Split a compound shape into rectangles or triangles, find each area, then add or subtract. Confirm with the single formula where one applies.',
    },
  };
  return table[topic] ?? {
    title: 'Work backwards from the answer',
    body: 'Substitute the expected result into the original condition. If it does not satisfy the condition, the result is wrong. If it does, compare your working with the shortest valid route.',
  };
}

function numericExample(question: Question): string | undefined {
  const answer = question.answer;
  if (answer.kind === 'unit') return `${answer.value} ${answer.unit}`;
  if (answer.kind === 'numeric') return String(answer.value);
  if (answer.kind === 'rational') return answerStatement(question);
  return undefined;
}

function sectionsFor(mode: TutorMode, context: TutorContext, request: TutorRequest): TutorResponse {
  const question = context.question;
  const mod = context.moduleName ?? (context.moduleId ? MODULE_BY_ID[context.moduleId as keyof typeof MODULE_BY_ID]?.name : undefined);
  const topic = context.topicTitle ?? 'this topic';
  const answer = question ? expectedAnswerText(question) : undefined;

  if (!question) {
    return {
      mode,
      title: `${topic}`,
      sections: [
        { heading: 'Focus', body: `You are studying ${topic}${mod ? ` in ${mod}` : ''}.` },
        {
          heading: 'How to use this topic',
          body: 'Read the key rule, work through one guided example, then attempt a question without looking at the solution. Use the hint button before revealing the full method.',
        },
      ],
      followUps: ['Explain the key rule', 'Give me a practice question', 'What mistake should I avoid?'],
      source: 'offline',
    };
  }

  const base: TutorSection[] = [
    { heading: 'What the question asks', body: stripMath(question.prompt) },
  ];

  switch (mode) {
    case 'explain':
      return {
        mode,
        title: 'A simpler reading of the question',
        sections: [
          ...base,
          {
            heading: 'The idea being tested',
            body: question.rule ?? `This question checks ${topic}. Identify what is given and what must be found before calculating.`,
          },
          {
            heading: 'A starting plan',
            body: plan(question),
          },
        ],
        followUps: ['Give me a hint', 'Show me step by step', 'Another method'],
        source: 'offline',
      };
    case 'hint': {
      const level = Math.max(1, context.hintLevel ?? 1);
      const hint = question.hints[Math.min(level - 1, question.hints.length - 1)] ?? 'Read the question again and write down what is given.';
      return {
        mode,
        title: `Hint ${level}`,
        sections: [
          { heading: 'Hint', body: stripMath(hint) },
          { heading: 'Remember', body: 'Try the next step yourself before asking for another hint. The answer is deliberately not shown here.' },
        ],
        followUps: ['Another hint', 'Explain this', 'Show me step by step'],
        source: 'offline',
      };
    }
    case 'steps': {
      const stepSections: TutorSection[] = question.solution.map((step) => ({
        heading: step.title,
        body: stripMath(step.detail ?? ''),
        latex: step.latex,
      }));
      stepSections.push({ heading: 'Answer', body: answer ?? '' });
      return {
        mode,
        title: 'Worked solution',
        sections: stepSections.filter((section) => Boolean(section.body || section.latex)),
        followUps: ['Why does this rule work?', 'Another method', 'A similar question'],
        source: 'offline',
      };
    }
    case 'mistake': {
      const student = context.studentAnswer ?? '';
      const correct = Boolean(context.result?.correct);
      return {
        mode,
        title: 'Looking at your answer',
        sections: [
          { heading: 'Your answer', body: student || 'No answer was submitted.' },
          { heading: 'What went wrong', body: misconception(question, student, correct) },
          {
            heading: 'The correct idea',
            body: question.rule ?? question.solution[0]?.title ?? 'Compare with the expected answer.',
          },
          { heading: 'Correct result', body: answer ?? '' },
        ],
        followUps: ['Show me step by step', 'Give me a hint', 'Check my work'],
        source: 'offline',
      };
    }
    case 'method': {
      const alt = alternativeMethod(question);
      return {
        mode,
        title: alt.title,
        sections: [
          ...base,
          { heading: 'Another valid approach', body: alt.body },
          { heading: 'Same answer', body: answer ?? '' },
        ],
        followUps: ['Show me step by step', 'Why does this rule work?', 'A similar question'],
        source: 'offline',
      };
    }
    case 'similar': {
      const fresh = generateForTopic(
        question.moduleId,
        question.topicId,
        question.difficulty,
        new Rng((Date.now() ^ Math.floor(Math.random() * 1e6)) >>> 0),
      );
      return {
        mode,
        title: 'Try a similar question',
        sections: [
          {
            heading: 'New question',
            body: fresh ? stripMath(fresh.prompt) : 'Could not generate another question for this topic. Try the practice centre.',
          },
          {
            heading: 'How it differs',
            body: fresh && fresh.templateId !== question.templateId
              ? 'The structure or context is different, not just the numbers.'
              : 'Work the same idea with the new values, then check your method against the worked solution.',
          },
        ],
        followUps: ['Give me a hint for this', 'Explain this', 'Show me step by step'],
        source: 'offline',
      };
    }
    case 'topic': {
      const module = MODULE_BY_ID[question.moduleId];
      const topicInfo = module?.topics.find((t) => t.id === question.topicId);
      return {
        mode,
        title: `Teaching ${topic}`,
        sections: [
          { heading: 'The concept', body: topicInfo?.summary ?? module?.description ?? question.rule ?? `Core ideas in ${topic}.` },
          { heading: 'The rule to remember', body: question.rule ?? 'Write down the definition or formula before substituting numbers.' },
          { heading: 'A worked example', body: `${stripMath(question.prompt)} → ${answer ?? ''}` },
          { heading: 'Check yourself', body: `Can you explain ${question.solution[0]?.title ?? 'the first step'} without looking at the solution?` },
        ],
        followUps: ['Give me a practice question', 'Why does this rule work?', 'Show me step by step'],
        source: 'offline',
      };
    }
    case 'check': {
      const work = request.message ?? context.working ?? '';
      const tokens = work.match(/-?\d+(?:\.\d+)?/g) ?? [];
      const lastNumber = tokens.length ? tokens[tokens.length - 1] : '';
      const expectedNumber = (answer ?? '').match(/-?\d+(?:\.\d+)?/g)?.[0] ?? '';
      const matches = Boolean(lastNumber && expectedNumber && lastNumber === expectedNumber);
      return {
        mode,
        title: 'Checking your working',
        sections: [
          { heading: 'Your working', body: work || 'No working was entered.' },
          {
            heading: 'What I can verify',
            body: matches
              ? 'The final number matches the verified answer. Check that every middle step follows from the one before it.'
              : 'The final number does not match the verified answer. Work backwards from the expected result and find the first line that differs.',
          },
          { heading: 'Expected result', body: answer ?? '' },
          { heading: 'Next check', body: 'Substitute the expected value into the original condition. If it holds, the mathematics is consistent.' },
        ],
        followUps: ['Explain my mistake', 'Show me step by step', 'Another method'],
        source: 'offline',
      };
    }
    case 'why':
      return {
        mode,
        title: 'Why this rule works',
        sections: [
          { heading: 'The principle', body: question.rule ?? `The rule behind ${topic} follows from the definitions used in the question.` },
          { heading: 'A numerical check', body: numericExample(question) ?? answer ?? '' },
          { heading: 'What would break without it', body: 'If the rule were ignored, the same quantity would be counted twice or a sign would be lost, producing an answer that fails substitution.' },
          { heading: 'Where it appears', body: `You will reuse this idea in later ${topic.toLowerCase()} questions and in the module test.` },
        ],
        followUps: ['Show me step by step', 'Another method', 'A similar question'],
        source: 'offline',
      };
    default:
      return {
        mode,
        title: 'Tutor',
        sections: base,
        followUps: ['Explain this', 'Give me a hint', 'Show me step by step'],
        source: 'offline',
      };
  }
}

/**
 * Deterministic tutor that always works, even with no network or API key. It
 * explains the verified question data rather than inventing new mathematics.
 */
export const offlineTutor = {
  name: 'offline',
  available: () => true,
  async respond(request: TutorRequest): Promise<TutorResponse> {
    return sectionsFor(request.mode, request.context, request);
  },
};
