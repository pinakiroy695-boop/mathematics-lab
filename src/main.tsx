import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/newsreader';
import '@fontsource-variable/instrument-sans';
import 'katex/dist/katex.min.css';
import './styles/index.css';
import './styles/practice.css';
import './styles/dashboard.css';
import './lab/lab.css';
import App from './app/App';
import { ProgressProvider } from './progress/ProgressProvider';
import { ClassProvider } from './classes/ClassProvider';
import { ErrorBoundary } from './components/errors/ErrorBoundary';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {/* Last line of defence: a failure in the shell itself still produces a
        readable screen instead of a blank page. */}
    <ErrorBoundary scope="app-shell">
      <ClassProvider>
        <ProgressProvider>
          <App />
        </ProgressProvider>
      </ClassProvider>
    </ErrorBoundary>
  </React.StrictMode>,
);
