import { describe, expect, it } from 'vitest';
import { type GameConfig, gameConfig, validateConfig } from './gameConfig';
import { createGameReducer, createInitialState } from './gameReducer';

describe('gameReducer', () => {
  it('validates config, clamps balance at zero, records applied deltas, and keeps reference on ignored actions', () => {
    expect(validateConfig(gameConfig)).toEqual([]);

    const lowBalanceConfig: GameConfig = {
      title: 'Clamping Check',
      startingBalance: 10,
      rounds: [
        {
          id: 'c1',
          prompt: 'Pick a school supply.',
          options: [
            { id: 'c1-need', label: 'Notebook', coinDelta: -15 },
            { id: 'c1-want', label: 'Sticker sheet', coinDelta: -20 },
          ],
          correctOptionId: 'c1-need',
          wrongFeedback: {
            'c1-want': 'Think about what you need first. Try another choice.',
          },
          correctFeedback: 'Good pick for school.',
        },
      ],
    };

    const lowBalanceReducer = createGameReducer(lowBalanceConfig);
    const initialLowState = createInitialState(lowBalanceConfig);

    const afterNonIdeal = lowBalanceReducer(initialLowState, {
      type: 'SELECT_OPTION',
      optionId: 'c1-want',
    });
    expect(afterNonIdeal.walletBalance).toBe(10);
    expect(afterNonIdeal.transactions).toEqual([]);
    expect(afterNonIdeal.disabledOptionIds).toEqual(['c1-want']);
    expect(afterNonIdeal.phase).toBe('choosing');

    const ignoredRepeatPick = lowBalanceReducer(afterNonIdeal, {
      type: 'SELECT_OPTION',
      optionId: 'c1-want',
    });
    expect(ignoredRepeatPick).toBe(afterNonIdeal);

    const afterClampedCorrect = lowBalanceReducer(afterNonIdeal, {
      type: 'SELECT_OPTION',
      optionId: 'c1-need',
    });
    expect(afterClampedCorrect.walletBalance).toBe(0);
    expect(afterClampedCorrect.transactions).toEqual([
      { roundId: 'c1', label: 'Notebook', delta: -10 },
    ]);
    expect(afterClampedCorrect.phase).toBe('roundComplete');

    const defaultReducer = createGameReducer(gameConfig);
    const defaultInitial = createInitialState(gameConfig);
    const firstRound = gameConfig.rounds[0];
    const firstCorrectOption = firstRound.options.find(
      (option) => option.id === firstRound.correctOptionId
    );
    expect(firstCorrectOption).toBeDefined();

    if (firstCorrectOption) {
      const afterDefaultFirst = defaultReducer(defaultInitial, {
        type: 'SELECT_OPTION',
        optionId: firstCorrectOption.id,
      });
      const expectedBalance = Math.max(
        0,
        gameConfig.startingBalance + firstCorrectOption.coinDelta
      );
      expect(afterDefaultFirst.walletBalance).toBe(expectedBalance);
      expect(afterDefaultFirst.transactions).toEqual([
        {
          roundId: firstRound.id,
          label: firstCorrectOption.label,
          delta: expectedBalance - gameConfig.startingBalance,
        },
      ]);
      expect(afterDefaultFirst.phase).toBe('roundComplete');
    }
  });
});
