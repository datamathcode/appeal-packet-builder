import { act, render, screen } from '@testing-library/react';
import App from './App';

describe('App', () => {
  it('boots into the full seven-section app with the legacy copy', async () => {
    await act(async () => {
      render(<App />);
    });

    expect(
      screen.getByRole('heading', { level: 1, name: /appeal packet builder/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/trace each claim to a source/i)).toBeInTheDocument();

    for (const h of [
      '1. Case details',
      '2. AI-service route guide',
      '3. Evidence',
      '4. Sourced timeline',
      '5. Claims and support',
      '6. Review before sending',
      '7. Editable appeal packet',
    ]) {
      expect(screen.getByRole('heading', { level: 2, name: h })).toBeInTheDocument();
    }

    // Unknown-service route fallback, verbatim from the frozen route table.
    expect(
      screen.getByText(/Use the appeal path in your own notice\. No provider route is selected\./),
    ).toBeInTheDocument();

    // The empty case shows exactly the three collectGaps() entries.
    expect(screen.getByText('Appeal deadline has not been recorded.')).toBeInTheDocument();
    expect(screen.getByText('No supporting evidence has been added.')).toBeInTheDocument();
    expect(screen.getByText('No timeline events have been added.')).toBeInTheDocument();

    // Review disclaimer and privacy note, verbatim.
    expect(
      screen.getByText(/does not determine whether a decision was lawful or promise an outcome\./),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Everything stays in this browser unless you export it\./),
    ).toBeInTheDocument();

    // The packet textarea keeps its legacy accessible name.
    expect(screen.getByRole('textbox', { name: 'Editable appeal packet' })).toBeInTheDocument();

    // Empty-state copy for the three lists.
    expect(screen.getByText('No evidence yet')).toBeInTheDocument();
    expect(screen.getByText('No timeline events yet')).toBeInTheDocument();
    expect(screen.getByText('No claims yet')).toBeInTheDocument();
  });
});

describe('notification live region (issue #25)', () => {
  it('renders a hidden polite status region that mirrors the latest notice', async () => {
    await act(async () => {
      render(<App />);
    });

    const region = document.querySelector('[role="status"][aria-live="polite"]');
    expect(region).not.toBeNull();
    expect(region).toHaveClass('sr-only');
    expect(region!.textContent).toBe('');

    // Validation failure: Add evidence with an empty title -> the persistent
    // Attention notice "Add a source title." under the title "Evidence".
    await act(async () => {
      screen.getByRole('button', { name: 'Add evidence' }).click();
    });

    // The region mirrors the notice verbatim: "<title>. <message>".
    expect(region!.textContent).toBe('Evidence. Add a source title.');
    // The visible stack shows the same message — the region mirrors, not replaces.
    expect(screen.getByText('Add a source title.')).toBeInTheDocument();
  });
});