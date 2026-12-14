import { Link, navigate } from '../app/router';
import { Button, Callout, Panel } from '../components/ui';

export function HelpPage() {
  return (
    <>
      <header className="page-head">
        <div className="eyebrow"><span className="rule" /> Support</div>
        <h1>Help and support</h1>
        <p>How progress is recorded, how to get around, and where your data lives.</p>
      </header>

      <div className="help-grid">
        <div className="stack">
          <Panel>
            <div className="panel-head"><h3>Getting started</h3></div>
            <ol className="help-list">
              <li>Open <Link to="/classes">My Classes</Link> and choose Class 7 or Class 8.</li>
              <li>Pick a <Link to="/topics">topic</Link>. Read Understand, then try the laboratory.</li>
              <li>Answer the practice questions. Six submitted questions at 70% accuracy complete the topic.</li>
              <li>After a mock paper, open <Link to="/history">Test History</Link> to see your marks.</li>
            </ol>
          </Panel>

          <Panel>
            <div className="panel-head"><h3>How progress is calculated</h3></div>
            <ul className="help-list">
              <li>Only submitted answers count. Opening a lesson or moving a slider does not.</li>
              <li>Accuracy is correct answers divided by attempted answers, to one decimal place.</li>
              <li>A topic is complete after six submitted questions at 70% accuracy or better.</li>
              <li>A test is a finished paper from Exam practice: mock, module, topic or full class.</li>
              <li>The daily target counts every question you answer today and resets at local midnight.</li>
            </ul>
          </Panel>

          <Panel>
            <div className="panel-head"><h3>Classes and data</h3></div>
            <ul className="help-list">
              <li>Class 7 and Class 8 keep separate progress, under separate browser keys.</li>
              <li>Opening a module from the other class switches class for you.</li>
              <li>All data stays in this browser. Export a backup from <Link to="/settings">Settings</Link> before you clear site data.</li>
              <li>There is no account, sign-in or cloud sync, so progress does not follow you to another device.</li>
            </ul>
          </Panel>
        </div>

        <aside className="stack">
          <Panel>
            <div className="panel-head"><h3>Keyboard and accessibility</h3></div>
            <ul className="help-list">
              <li>Every control is reachable with Tab and shows a focus ring.</li>
              <li>Charts give their values as text for screen readers.</li>
              <li>Reduced motion is respected. Turn it on in <Link to="/settings">preferences</Link> if the page moves too much.</li>
              <li>You can raise the text size without breaking the layout.</li>
            </ul>
          </Panel>

          <Panel>
            <div className="panel-head"><h3>Common questions</h3></div>
            <dl className="help-faq">
              <dt>Why is a statistic zero?</dt>
              <dd>Nothing has been submitted for it yet. The app never estimates a number.</dd>
              <dt>Why did my streak reset?</dt>
              <dd>A streak needs activity today or yesterday. Miss two days and it starts again.</dd>
              <dt>Should I trust the tutor&apos;s explanations?</dt>
              <dd>The tutor answers offline from the lesson content. Treat a reply as a second explanation and check it against the worked solution.</dd>
              <dt>How do I change the daily target?</dt>
              <dd>Settings, then Learning preferences, then Daily question target.</dd>
            </dl>
          </Panel>

          <Callout tone="info" title="No support inbox">
            Mathematics Lab runs entirely in your browser. There is no server and no support queue, so a problem
            that survives a refresh is usually fixed by importing a backup or resetting the affected module in
            Settings. The <Link to="/terms">Terms and Conditions</Link> page marks where the owner&apos;s contact
            details would go.
          </Callout>

          <div className="btn-row">
            <Button onClick={() => navigate('/settings')}>Open settings</Button>
            <Button variant="ghost" onClick={() => navigate('/overview')}>Back to dashboard</Button>
          </div>

          <div className="btn-row">
            <Button variant="ghost" onClick={() => navigate('/faq')}>Read the FAQ</Button>
            <Button variant="ghost" onClick={() => navigate('/terms')}>Terms and Conditions</Button>
          </div>
        </aside>
      </div>
    </>
  );
}
