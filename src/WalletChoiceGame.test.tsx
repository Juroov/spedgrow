import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { gameConfig } from './gameConfig';
import { WalletChoiceGame } from './WalletChoiceGame';

describe('WalletChoiceGame', () => {
  it('disables a non-ideal choice without changing balance, announces calm guidance, and moves focus to a remaining option', async () => {
    const user = userEvent.setup();
    render(<WalletChoiceGame />);

    const firstRound = gameConfig.rounds[0];
    const nonIdealOption = firstRound.options.find(
      (option) => option.id !== firstRound.correctOptionId
    );
    const correctOption = firstRound.options.find(
      (option) => option.id === firstRound.correctOptionId
    );

    expect(nonIdealOption).toBeDefined();
    expect(correctOption).toBeDefined();

    if (!nonIdealOption || !correctOption) {
      return;
    }

    const nonIdealButton = screen.getByRole('button', {
      name: nonIdealOption.label,
    });
    const correctButton = screen.getByRole('button', {
      name: correctOption.label,
    });

    await user.click(nonIdealButton);

    expect(nonIdealButton).toBeDisabled();
    expect(nonIdealButton).toHaveTextContent('Try another');
    expect(
      screen.getByText(`Wallet Balance: ${gameConfig.startingBalance} coins`)
    ).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      firstRound.wrongFeedback[nonIdealOption.id]
    );
    expect(
      screen.getByText(`Step 1 of ${gameConfig.rounds.length}`)
    ).toBeInTheDocument();
    expect(correctButton).toBeEnabled();
    expect(correctButton).toHaveFocus();
  });

  it('completes all rounds with accurate transaction history and resets cleanly on Try Again', async () => {
    const user = userEvent.setup();
    render(<WalletChoiceGame />);

    let expectedBalance = Math.max(0, gameConfig.startingBalance);
    const expectedDeltas: number[] = [];

    for (let index = 0; index < gameConfig.rounds.length; index += 1) {
      const round = gameConfig.rounds[index];
      const correctOption = round.options.find(
        (option) => option.id === round.correctOptionId
      );
      expect(correctOption).toBeDefined();

      if (!correctOption) {
        return;
      }

      const nextBalance = Math.max(
        0,
        expectedBalance + correctOption.coinDelta
      );
      expectedDeltas.push(nextBalance - expectedBalance);
      expectedBalance = nextBalance;

      await user.click(
        screen.getByRole('button', { name: correctOption.label })
      );

      const continueLabel =
        index === gameConfig.rounds.length - 1 ? 'See my results' : 'Continue';
      const continueButton = screen.getByRole('button', {
        name: continueLabel,
      });
      expect(continueButton).toHaveFocus();

      await user.click(continueButton);
    }

    const completionHeading = screen.getByRole('heading', {
      name: 'All done!',
    });
    expect(completionHeading).toBeInTheDocument();
    expect(completionHeading).toHaveFocus();

    expect(
      screen.getByText(`Final Balance: ${expectedBalance} coins`)
    ).toBeInTheDocument();

    const transactionItems = screen.getAllByRole('listitem');
    expect(transactionItems).toHaveLength(gameConfig.rounds.length);

    gameConfig.rounds.forEach((round, index) => {
      const correctOption = round.options.find(
        (option) => option.id === round.correctOptionId
      );
      expect(correctOption).toBeDefined();

      if (correctOption) {
        const appliedDelta = expectedDeltas[index];
        const formattedDelta =
          appliedDelta >= 0 ? `+${appliedDelta}` : `${appliedDelta}`;
        expect(transactionItems[index]).toHaveTextContent(
          correctOption.label
        );
        expect(transactionItems[index]).toHaveTextContent(formattedDelta);
      }
    });

    await user.click(screen.getByRole('button', { name: 'Try Again' }));

    expect(
      screen.getByText(`Step 1 of ${gameConfig.rounds.length}`)
    ).toBeInTheDocument();
    expect(
      screen.getByText(`Wallet Balance: ${gameConfig.startingBalance} coins`)
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'All done!' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Your wallet activity' })
    ).not.toBeInTheDocument();

    const firstPromptHeading = screen.getByRole('heading', {
      name: gameConfig.rounds[0].prompt,
    });
    expect(firstPromptHeading).toHaveFocus();
  });
});
