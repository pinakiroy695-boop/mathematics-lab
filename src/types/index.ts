/** Shared domain types for Mathematics Lab. */

/** Class 8 module identifiers (unchanged) plus the Class 7 curriculum modules. */
export type ModuleId =
  | 'rational'
  | 'linear'
  | 'quadrilaterals'
  | 'algebra'
  | 'mensuration'
  | 'exponents'
  | 'ns'
  | 'cm'
  | 'alg7'
  | 'geo7'
  | 'men7'
  | 'data7';

export type ClassId = '7' | '8';

export const CLASS_IDS: ClassId[] = ['7', '8'];

/** Which optional Class 7 topics a school curriculum includes. */
export interface CurriculumConfig {
  enabledOptional: string[];
}

export type Difficulty = 'easy' | 'medium' | 'hard';

export const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];

export type QuestionType =
  | 'integer'
  | 'decimal'
  | 'fraction'
  | 'expression'
  | 'mcq'
  | 'truefalse'
  | 'missing'
  | 'multistep'
  | 'angle'
  | 'numeric'
  | 'unit'
  | 'multiselect'
  | 'matching'
  | 'ordering'
  | 'fillblanks'
  | 'table'
  | 'numberline'
  | 'sequence'
  | 'estimation'
  | 'error'
  | 'reasoning'
  | 'conversion';

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  integer: 'Whole number',
  decimal: 'Decimal',
  fraction: 'Fraction',
  expression: 'Algebraic expression',
  mcq: 'Multiple choice',
  truefalse: 'True / false',
  missing: 'Missing value',
  multistep: 'Multi-step',
  angle: 'Angle in degrees',
  numeric: 'Number',
  unit: 'Number with unit',
  multiselect: 'Select all that apply',
  matching: 'Match the following',
  ordering: 'Ordering',
  fillblanks: 'Fill in the blanks',
  table: 'Table completion',
  numberline: 'Number line',
  sequence: 'Sequence completion',
  estimation: 'Estimation',
  error: 'Find the error',
  reasoning: 'Reasoning',
  conversion: 'Unit conversion',
};

export type Unit =
  | 'mm' | 'cm' | 'm' | 'km'
  | 'mm²' | 'cm²' | 'm²'
  | 'mm³' | 'cm³' | 'm³'
  | 's' | 'min' | 'h'
  | 'km/h' | 'm/s'
  | 'g' | 'kg';

/** Exact rational number, always reduced with d > 0. */
export interface Fraction {
  n: number;
  d: number;
}

export interface SolutionStep {
  title: string;
  detail?: string;
  latex?: string;
}

/** One blank or table cell with the answers a student may give. */
export interface BlankSpec {
  /** Stable identifier used in the answer record. */
  id: string;
  /** Human label, e.g. "Numerator" or "Row 2, Area". */
  label: string;
  /** Accepted typed values (compared with the mode below). */
  accepted: string[];
  mode?: 'text' | 'numeric' | 'fraction' | 'expression';
  /** Marks carried by this part when partial credit is used. */
  marks?: number;
}

export interface MatchPair {
  left: string;
  right: string;
}

export interface TableCellSpec extends BlankSpec {
  /** Column heading this cell belongs to. */
  column: string;
  /** Row index (0 based, excludes the header). */
  row: number;
}

export type AnswerSpec =
  | { kind: 'rational'; value: Fraction }
  | { kind: 'numeric'; value: number; tolerance?: number }
  | { kind: 'angle'; value: number; tolerance?: number }
  | {
      kind: 'unit';
      value: number;
      unit: Unit;
      tolerance?: number;
      /** Accept mathematically equivalent units (100 cm for 1 m). */
      equivalentUnits?: boolean;
    }
  | { kind: 'expression'; variable?: string }
  | { kind: 'between'; low: Fraction; high: Fraction }
  | { kind: 'choice'; index: number }
  | { kind: 'boolean'; value: boolean }
  /** Several correct options; partial credit can be configured. */
  | { kind: 'multi'; indices: number[]; partial?: boolean }
  | { kind: 'matching'; pairs: MatchPair[]; partial?: boolean }
  /** Indices into `choices` in the correct order. */
  | { kind: 'ordering'; order: number[]; partial?: boolean }
  | { kind: 'blanks'; blanks: BlankSpec[]; partial?: boolean }
  | { kind: 'table'; cells: TableCellSpec[]; partial?: boolean }
  | { kind: 'numberline'; value: number; tolerance?: number }
  | { kind: 'sequence'; values: number[]; tolerance?: number; ordered?: boolean }
  | {
      kind: 'estimation';
      value: number;
      low: number;
      high: number;
    }
  | {
      kind: 'reasoning';
      /** Keyword groups; every group must be represented in the response. */
      rubric: { theme: string; keywords: string[] }[];
      minWords?: number;
    };

/** The shape a student's working can take while it is stored. */
export type AnswerValue = string | string[] | Record<string, string>;

export interface Question {
  id: string;
  moduleId: ModuleId;
  topicId: string;
  topicTitle: string;
  /** Finer-grained curriculum tag. */
  subtopic?: string;
  /** Learning objective the question checks. */
  objective?: string;
  difficulty: Difficulty;
  type: QuestionType;
  /** Question statement. Inline mathematics is wrapped in $...$. */
  prompt: string;
  /** Optional standalone expression shown above the answer field. */
  display?: string;
  choices?: string[];
  unit?: Unit;
  answer: AnswerSpec;
  /** Expected algebraic answer for equivalence checking (expression type only). */
  expectedExpression?: string;
  hints: string[];
  solution: SolutionStep[];
  rule?: string;
  marks: number;
  /** Extra structural requirement on the typed answer. */
  requiredForm?: 'lowest-terms' | 'standard-form';
  /** Stems that should be treated as the same question structure. */
  templateId?: string;
  /** Provenance: procedural template, curated bank, or reviewed session. */
  provenance?: 'generated' | 'curated' | 'revision' | 'exam';
  /** Estimated solving time in seconds. */
  estimatedSeconds?: number;
  tags?: string[];
  /** Diagram description rendered as SVG by the visual question layer. */
  diagram?: DiagramSpec;
  /** Optional data table shown with the question. */
  table?: { headers: string[]; rows: string[][] };
}

export type DiagramKind = 'angle' | 'triangle' | 'rectangle' | 'circle' | 'bar' | 'numberline';

export interface DiagramSpec {
  kind: DiagramKind;
  label?: string;
  values?: number[];
  labels?: string[];
}

/* ---------------------------------- Topics --------------------------------- */

export interface Topic {
  id: string;
  title: string;
  summary: string;
  estimatedMinutes: number;
  /** School-specific extension rather than compulsory core syllabus. */
  optional?: boolean;
}

export interface ModuleInfo {
  id: ModuleId;
  classId?: ClassId;
  optional?: boolean;
  index: number;
  name: string;
  subtitle: string;
  description: string;
  color: string;
  objectives: string[];
  topics: Topic[];
}

/* -------------------------------- Reference -------------------------------- */

export interface FormulaEntry {
  id: string;
  moduleId: ModuleId;
  title: string;
  latex: string;
  note: string;
  tags: string[];
}

export interface CommonMistake {
  moduleId: ModuleId;
  mistake: string;
  correction: string;
}

/* --------------------------------- Progress -------------------------------- */

export interface AttemptRecord {
  /** Deterministic identity so a submission can never be counted twice. */
  id: string;
  sessionId: string;
  questionId: string;
  moduleId: ModuleId;
  topicId: string;
  topicTitle: string;
  difficulty: Difficulty;
  type: QuestionType;
  correct: boolean;
  marks: number;
  /** Marks actually awarded (partial credit included). */
  earned?: number;
  /** Time spent on the question in milliseconds. */
  timeMs: number;
  /** ISO timestamp. */
  at: string;
  hintsUsed?: number;
  /** Classified misconception tag, when one can be inferred. */
  misconception?: string;
}

export interface SessionSummary {
  id: string;
  startedAt: string;
  endedAt: string;
  mode: PracticeMode;
  modules: ModuleId[];
  topics: string[];
  questionCount: number;
  answered: number;
  correct: number;
  totalMarks: number;
  earnedMarks: number;
  durationMs: number;
  timed: boolean;
  timeLimitSec?: number;
}

export type PracticeMode =
  | 'mixed'
  | 'topic'
  | 'weak'
  | 'incorrect'
  | 'revision'
  | 'quick'
  | 'module'
  | 'full'
  | 'mock'
  | 'adaptive'
  | 'challenge';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface Preferences {
  theme: ThemeMode;
  reduceMotion: boolean;
  fontScale: 'normal' | 'large';
  showHintsByDefault: boolean;
  defaultDifficulty: Difficulty;
  sound: boolean;
  /** Optional name shown in the dashboard header and profile menu. */
  displayName: string;
  /** Questions the student aims to answer each day. */
  dailyTarget: number;
}

export interface LabActivity {
  /** Last time the experiment was opened (ISO timestamp). */
  openedAt: string;
  /** Set only when the student finishes the experiment's challenge. */
  completedAt?: string;
}

export interface AppData {
  version: number;
  /** Class whose progress this record belongs to (older records are Class 8). */
  classId?: ClassId;
  preferences: Preferences;
  attempts: AttemptRecord[];
  sessions: SessionSummary[];
  studiedTopics: Record<string, string>;
  bookmarks: Bookmark[];
  /** Snapshots of questions answered incorrectly, for revision. */
  mistakes: Record<string, Question>;
  /** Interactive Laboratory activity, keyed by experiment id. */
  lab: Record<string, LabActivity>;
}

export interface Bookmark {
  id: string;
  kind: 'question' | 'formula';
  label: string;
  detail: string;
  moduleId?: ModuleId;
  createdAt: string;
}

export interface TopicStat {
  topicId: string;
  moduleId: ModuleId;
  title: string;
  attempted: number;
  correct: number;
  accuracy: number;
  completed: boolean;
  studied: boolean;
}

export interface ModuleStat {
  moduleId: ModuleId;
  attempted: number;
  correct: number;
  accuracy: number;
  completedTopics: number;
  totalTopics: number;
  completion: number;
  studied: boolean;
  lastActivity?: string;
}

export interface OverallStats {
  attempted: number;
  correct: number;
  accuracy: number;
  completedTopics: number;
  totalTopics: number;
  completion: number;
  streak: number;
  activeDays: number;
  sessions: number;
  timeSpentMs: number;
}

/* -------------------------------- Practice -------------------------------- */

export interface PracticeConfig {
  mode: PracticeMode;
  modules: ModuleId[];
  topics: string[];
  difficulties: Difficulty[];
  types: QuestionType[];
  count: number;
  timed: boolean;
  timeLimitSec?: number;
  /** Show the answer immediately (practice) or only after submission (mock). */
  feedback?: 'immediate' | 'delayed';
  /** Allow retrying a question after an incorrect answer. */
  allowRetry?: boolean;
  /** Adaptive practice starts here and adjusts with performance. */
  adaptive?: boolean;
}

export interface AnswerResult {
  correct: boolean;
  /** Some parts correct, but not all. */
  partiallyCorrect?: boolean;
  /** Marks awarded; undefined means all-or-nothing. */
  score?: number;
  maxScore?: number;
  normalized?: string;
  message?: string;
  /** Part-level feedback for blanks, tables, matching and multi-step work. */
  parts?: AnswerPartResult[];
  /** Explanation of the first incorrect step, where it can be inferred. */
  firstError?: string;
}

export interface AnswerPartResult {
  id: string;
  label: string;
  correct: boolean;
  message?: string;
}

export const emptyQuestionNeedsAnswer = 'Enter or select an answer before submitting.';
