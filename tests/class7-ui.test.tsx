import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from '../src/app/App';
import { ClassProvider } from '../src/classes/ClassProvider';
import { ProgressProvider } from '../src/progress/ProgressProvider';

function renderApp() {
  return render(
    <ClassProvider>
      <ProgressProvider>
        <App />
      </ProgressProvider>
    </ClassProvider>,
  );
}

describe('class switching', () => {
  it('loads Class 7 curriculum and returns to Class 8', async () => {
    localStorage.clear();
    window.location.hash = '#/overview';
    renderApp();

    expect(screen.getByText('Your lab is ready')).toBeTruthy();
    expect(screen.getAllByText(/Rational Numbers/).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: '7' }));
    await waitFor(() => {
      expect(screen.getByText('Your Class 7 lab is ready')).toBeTruthy();
    });
    expect(screen.getAllByText(/Number System/).length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: /Olympiad foundation/ })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '8' }));
    await waitFor(() => {
      expect(screen.getByText('Your lab is ready')).toBeTruthy();
    });
    expect(screen.queryByRole('link', { name: /Olympiad foundation/ })).toBeNull();
  });

  it('opens a Class 7 module and its lesson', async () => {
    localStorage.clear();
    window.location.hash = '#/module/ns';
    renderApp();
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Number System' })).toBeTruthy();
    });
    expect(screen.getAllByText('Integers').length).toBeGreaterThan(0);
  });
});
