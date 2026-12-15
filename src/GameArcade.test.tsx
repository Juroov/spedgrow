import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { GameArcade } from './components/GameArcade';
import { gameConfig } from './gameConfig';
import { martTripScenarios } from './martTripConfig';
import { needsWantsPacks } from './needsWantsConfig';
import { savingsGoalConfigs } from './savingsPlannerConfig';

describe('GameArcade', () => {
  it('mounts Smart Wallet Choice driven by gameConfig.ts by default with a single main landmark', () => {
    render(<GameArcade />);

    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(
      screen.getByRole('heading', { level: 1, name: gameConfig.title })
    ).toBeInTheDocument();
    expect(
      screen.getByText(`Wallet Balance: ${gameConfig.startingBalance} coins`)
    ).toBeInTheDocument();
    expect(screen.getByText(gameConfig.rounds[0].prompt)).toBeInTheDocument();

    const walletTab = screen.getByRole('button', { name: /^smart wallet/i });
    expect(walletTab).toHaveAttribute('aria-pressed', 'true');
  });

  it('switches cleanly between Mart, Needs / Wants, and Savings games', async () => {
    const user = userEvent.setup();
    render(<GameArcade />);

    const martTab = screen.getByRole('button', { name: /^mart,/i });
    await user.click(martTab);
    expect(martTab).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: martTripScenarios[0].title,
      })
    ).toBeInTheDocument();

    const needsTab = screen.getByRole('button', { name: /^needs \/ wants,/i });
    await user.click(needsTab);
    expect(needsTab).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: needsWantsPacks[0].title,
      })
    ).toBeInTheDocument();

    const savingsTab = screen.getByRole('button', { name: /^savings,/i });
    await user.click(savingsTab);
    expect(savingsTab).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: savingsGoalConfigs[0].title,
      })
    ).toBeInTheDocument();
  });
});
