/** Shared mathematical and workspace types for the Graphing Calculator. */

export type AngleMode = 'rad' | 'deg';

export type BinaryOp = '+' | '-' | '*' | '/' | '^' | '%' | 'and' | 'or';
export type CompareOp = '<' | '<=' | '>' | '>=' | '=' | '!=';
export type UnaryOp = '-' | '+';

export interface PiecewiseBranch {
  condition: Node | null;
  value: Node;
}

export type Node =
  | { kind: 'number'; value: number }
  | { kind: 'variable'; name: string }
  | { kind: 'unary'; op: UnaryOp; arg: Node }
  | { kind: 'binary'; op: BinaryOp; left: Node; right: Node }
  | { kind: 'call'; name: string; args: Node[] }
  | { kind: 'factorial'; arg: Node }
  | { kind: 'compare'; op: CompareOp; left: Node; right: Node }
  | { kind: 'piecewise'; branches: PiecewiseBranch[] };

export interface EvalContext {
  vars: Record<string, number>;
  angleMode: AngleMode;
  functions: Map<string, CompiledFunction>;
  depth: number;
}

export type Evaluator = (context: EvalContext) => number;

export interface CompiledFunction {
  name: string;
  param: string;
  body: Evaluator;
}

/** Evaluation inputs shared by every parsed expression kind. */
export interface EvalBase {
  params: Record<string, number>;
  angleMode: AngleMode;
  functions: Map<string, CompiledFunction>;
}

export interface ParseIssue {
  message: string;
  position?: number;
}

interface ParsedBase {
  input: string;
  variables: string[];
  parameters: string[];
  issue?: ParseIssue;
  latex?: string;
}

export interface CartesianParsed extends ParsedBase {
  kind: 'cartesian';
  ast: Node;
  evaluate: (x: number, base: EvalBase) => number;
}

export interface VerticalParsed extends ParsedBase {
  kind: 'vertical';
  ast: Node;
  evaluate: (y: number, base: EvalBase) => number;
}

export interface ImplicitParsed extends ParsedBase {
  kind: 'implicit';
  ast: Node;
  evaluate: (x: number, y: number, base: EvalBase) => number;
}

export interface InequalityBoundary {
  /** Boundary is x = f(y) when 'x', otherwise y = f(x). */
  axis: 'x' | 'y';
  evaluate: (value: number, base: EvalBase) => number;
  /** True when the boundary itself is excluded (< or >). */
  strict: boolean;
  /** Direction of the shaded half-plane relative to the boundary. */
  below: boolean;
}

export interface InequalityParsed extends ParsedBase {
  kind: 'inequality';
  ast: Node;
  predicate: (x: number, y: number, base: EvalBase) => boolean;
  boundary?: InequalityBoundary;
}

export interface ParametricParsed extends ParsedBase {
  kind: 'parametric';
  xAst: Node;
  yAst: Node;
  evaluate: (t: number, base: EvalBase) => { x: number; y: number };
}

export interface PolarParsed extends ParsedBase {
  kind: 'polar';
  ast: Node;
  evaluate: (theta: number, base: EvalBase) => number;
}

export interface PointParsed extends ParsedBase {
  kind: 'point';
  x: number;
  y: number;
  name?: string;
}

export interface ConstantParsed extends ParsedBase {
  kind: 'constant';
  name: string;
  value: number;
}

export interface DefinitionParsed extends ParsedBase {
  kind: 'definition';
  name: string;
  param: string;
  ast: Node;
  /** The definition can also be drawn as y = f(x). */
  evaluate: (x: number, base: EvalBase) => number;
}

export interface SequenceParsed extends ParsedBase {
  kind: 'sequence';
  name: string;
  ast: Node;
  evaluate: (n: number, base: EvalBase) => number;
}

export interface EmptyParsed extends ParsedBase {
  kind: 'empty';
}

export type ParsedExpression =
  | CartesianParsed
  | VerticalParsed
  | ImplicitParsed
  | InequalityParsed
  | ParametricParsed
  | PolarParsed
  | PointParsed
  | ConstantParsed
  | DefinitionParsed
  | SequenceParsed
  | EmptyParsed;

export interface ParameterUsage {
  name: string;
  expressions: string[];
  constant?: boolean;
  sourceId?: string;
  value?: number;
}

export interface WorkspaceAnalysis {
  parsed: Map<string, ParsedExpression>;
  definitions: Map<string, CompiledFunction>;
  constants: Record<string, number>;
  parameters: ParameterUsage[];
  errorCount: number;
}

/* ------------------------------- Workspace -------------------------------- */

export interface Viewport {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

export type CurveColorToken = string;

export interface GraphExpression {
  id: string;
  input: string;
  color: CurveColorToken;
  visible: boolean;
  label?: string;
  folderId?: string | null;
  /** Parametric/polar parameter range. */
  tMin?: number;
  tMax?: number;
}

export interface TableRow {
  id: string;
  x: string;
  y: string;
}

export interface GraphTable {
  id: string;
  title: string;
  color: CurveColorToken;
  visible: boolean;
  connect: boolean;
  folderId?: string | null;
  rows: TableRow[];
}

export interface GraphFolder {
  id: string;
  name: string;
  collapsed: boolean;
}

export interface GraphSettings {
  showGrid: boolean;
  showMinorGrid: boolean;
  showAxes: boolean;
  showPolarGrid: boolean;
  showLabels: boolean;
  shadingOpacity: number;
}

export interface SliderState {
  value: number;
  min: number;
  max: number;
  step: number;
  speed: number;
  playing: boolean;
}

export interface CalculatorDoc {
  expressions: GraphExpression[];
  tables: GraphTable[];
  folders: GraphFolder[];
  viewport: Viewport;
  settings: GraphSettings;
  angleMode: AngleMode;
}

export interface StoredWorkspace {
  version: 2;
  doc: CalculatorDoc;
  sliders: Record<string, SliderState>;
}

export interface SavedGraph {
  id: string;
  name: string;
  savedAt: string;
  workspace: StoredWorkspace;
}

export interface AnalysisMarker {
  x: number;
  y: number;
  label: string;
  kind: 'root' | 'intersection' | 'extremum';
}

export interface AnalysisOverlay {
  tangent?: { expressionId: string; at: number };
  integral?: { expressionId: string; a: number; b: number };
  markers: AnalysisMarker[];
}
