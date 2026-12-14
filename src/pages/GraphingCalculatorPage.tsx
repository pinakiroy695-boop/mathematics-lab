import { Link } from '../app/router';
import { CalculatorWorkspace } from '../calculator/components/CalculatorWorkspace';
import '../calculator/calculator.css';

export function GraphingCalculatorPage() {
  return (
    <div className="graphing-page">
      <header className="calc-page-head">
        <div className="calc-page-head__main">
          <div className="eyebrow">
            <span className="rule" />
            Laboratory
          </div>
          <h1>Graphing calculator</h1>
          <p>
            Plot functions, equations, inequalities, parametric and polar curves together. Every line is worked out
            live by a safe parser, and every result can be checked numerically.
          </p>
        </div>
        <div className="calc-page-head__aside">
          <dl className="calc-page-facts">
            <div>
              <dt>Parsing</dt>
              <dd>Own tokenizer and Pratt parser, no eval</dd>
            </div>
            <div>
              <dt>Drawing</dt>
              <dd>Adaptive sampling with discontinuity breaks</dd>
            </div>
            <div>
              <dt>Storage</dt>
              <dd>Saved in this browser only</dd>
            </div>
          </dl>
          <Link to="/lab" className="calc-page-back">
            Back to the laboratory
          </Link>
        </div>
      </header>

      <CalculatorWorkspace />

      <footer className="calc-page-foot">
        <p>
          Numerical results are labelled where they are approximations. For a reference of functions and syntax, open
          the Formula library from the sidebar.
        </p>
        <p className="tiny muted">
          Graphs, tables and saved workspaces stay on this device. Share links encode the graph in the address itself.
        </p>
      </footer>
    </div>
  );
}
