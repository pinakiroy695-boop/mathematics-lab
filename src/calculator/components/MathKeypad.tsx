interface Props {
  onInsert: (token: string) => void;
  onAddExpression: () => void;
}

const BASIC_ROWS: { label: string; insert?: string; title?: string }[][] = [
  [
    { label: '7' },
    { label: '8' },
    { label: '9' },
    { label: '÷', insert: '/', title: 'Divide' },
  ],
  [
    { label: '4' },
    { label: '5' },
    { label: '6' },
    { label: '×', insert: '*', title: 'Multiply' },
  ],
  [
    { label: '1' },
    { label: '2' },
    { label: '3' },
    { label: '−', insert: '-', title: 'Subtract' },
  ],
  [
    { label: '0' },
    { label: '.' },
    { label: 'x' },
    { label: '+', title: 'Add' },
  ],
];

const STRUCTURE_TOKENS: { label: string; insert: string; title: string }[] = [
  { label: '( )', insert: '()', title: 'Brackets' },
  { label: 'x²', insert: '^2', title: 'Square' },
  { label: 'xʸ', insert: '^', title: 'Power' },
  { label: '√', insert: 'sqrt(', title: 'Square root' },
  { label: '| |', insert: '||', title: 'Absolute value' },
  { label: '≤', insert: '<=', title: 'Less than or equal' },
  { label: '≥', insert: '>=', title: 'Greater than or equal' },
  { label: 'π', insert: 'π', title: 'Pi' },
  { label: 'θ', insert: 'θ', title: 'Theta' },
  { label: 'e', insert: 'e', title: "Euler's number" },
  { label: 'y', insert: 'y', title: 'y variable' },
  { label: '{ }', insert: '{}', title: 'Piecewise braces' },
  { label: ':', insert: ':', title: 'Piecewise case separator' },
  { label: ',', insert: ',', title: 'Comma' },
];

const FUNCTION_TOKENS: { label: string; insert: string }[] = [
  { label: 'sin', insert: 'sin(' },
  { label: 'cos', insert: 'cos(' },
  { label: 'tan', insert: 'tan(' },
  { label: 'cot', insert: 'cot(' },
  { label: 'sec', insert: 'sec(' },
  { label: 'csc', insert: 'csc(' },
  { label: 'sin⁻¹', insert: 'asin(' },
  { label: 'cos⁻¹', insert: 'acos(' },
  { label: 'tan⁻¹', insert: 'atan(' },
  { label: 'sinh', insert: 'sinh(' },
  { label: 'cosh', insert: 'cosh(' },
  { label: 'tanh', insert: 'tanh(' },
  { label: 'ln', insert: 'ln(' },
  { label: 'log', insert: 'log(' },
  { label: 'log₂', insert: 'log2(' },
  { label: 'eˣ', insert: 'e^' },
  { label: 'abs', insert: 'abs(' },
  { label: 'floor', insert: 'floor(' },
  { label: 'ceil', insert: 'ceil(' },
  { label: 'min', insert: 'min(' },
  { label: 'max', insert: 'max(' },
  { label: 'mod', insert: 'mod(' },
  { label: 'nthroot', insert: 'nthroot(' },
  { label: 'τ', insert: 'τ' },
];

export function MathKeypad({ onInsert, onAddExpression }: Props) {
  return (
    <details className="calc-keypad" open>
      <summary>
        <span>Mathematical keypad</span>
        <span className="calc-keypad__note">inserts at the cursor</span>
      </summary>
      <div className="calc-keypad__body">
        <div className="calc-keypad__basic">
          {BASIC_ROWS.flat().map((key) => (
            <button
              key={key.label}
              type="button"
              className="calc-key"
              title={key.title ?? key.label}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onInsert(key.insert ?? key.label)}
            >
              {key.label}
            </button>
          ))}
          <button
            type="button"
            className="calc-key calc-key--wide"
            onMouseDown={(event) => event.preventDefault()}
            onClick={onAddExpression}
          >
            + expression
          </button>
        </div>
        <div className="calc-keypad__structure">
          {STRUCTURE_TOKENS.map((token) => (
            <button
              key={token.label}
              type="button"
              className="calc-key"
              title={token.title}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onInsert(token.insert)}
            >
              {token.label}
            </button>
          ))}
        </div>
        <details className="calc-keypad__more">
          <summary>More functions</summary>
          <div className="calc-keypad__functions">
            {FUNCTION_TOKENS.map((token) => (
              <button
                key={token.label}
                type="button"
                className="calc-key calc-key--function"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => onInsert(token.insert)}
              >
                {token.label}
              </button>
            ))}
          </div>
        </details>
      </div>
    </details>
  );
}
