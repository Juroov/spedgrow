import { describe, expect, it } from 'vitest';
import {
  savingsGoalConfigs,
  validateSavingsGoalConfig,
} from './savingsPlannerConfig';
import {
  createInitialSavingsState,
  createSavingsPlannerReducer,
} from './savingsPlannerReducer';

describe('savingsPlannerReducer', () => {
  it('validates all goals, guards duplicate tasks and non-ideal choices without coin loss, and completes at goalAmount', () => {
    for (const goal of savingsGoalConfigs) {
      expect(validateSavingsGoalConfig(goal)).toEqual([]);
    }

    const goal = savingsGoalConfigs[0];
    const reducer = createSavingsPlannerReducer(goal);
    let state = createInitialSavingsState(goal);

    const firstTask = goal.tasks[0];
    state = reducer(state, { type: 'COMPLETE_TASK', taskId: firstTask.id });
    expect(state.walletBalance).toBe(goal.startingBalance + firstTask.reward);
    expect(state.completedTaskIds).toEqual([firstTask.id]);

    // Re-completing same task returns identical state reference
    const duplicateTask = reducer(state, {
      type: 'COMPLETE_TASK',
      taskId: firstTask.id,
    });
    expect(duplicateTask).toBe(state);

    const nonIdealBonus = goal.bonusChoices.find((choice) => !choice.isSmart);
    const smartBonus = goal.bonusChoices.find((choice) => choice.isSmart);
    expect(nonIdealBonus).toBeDefined();
    expect(smartBonus).toBeDefined();

    if (nonIdealBonus && smartBonus) {
      const afterNonIdeal = reducer(state, {
        type: 'SELECT_BONUS_CHOICE',
        choiceId: nonIdealBonus.id,
      });
      expect(afterNonIdeal.walletBalance).toBe(state.walletBalance);
      expect(afterNonIdeal.disabledBonusIds).toEqual([nonIdealBonus.id]);

      const ignoredBonus = reducer(afterNonIdeal, {
        type: 'SELECT_BONUS_CHOICE',
        choiceId: nonIdealBonus.id,
      });
      expect(ignoredBonus).toBe(afterNonIdeal);

      state = reducer(afterNonIdeal, {
        type: 'SELECT_BONUS_CHOICE',
        choiceId: smartBonus.id,
      });
      expect(state.bonusClaimed).toBe(true);
    }

    for (const task of goal.tasks.slice(1)) {
      if (!state.isComplete) {
        state = reducer(state, { type: 'COMPLETE_TASK', taskId: task.id });
      }
    }

    expect(state.isComplete).toBe(true);
    expect(state.walletBalance).toBeGreaterThanOrEqual(goal.goalAmount);

    const sumDeltas = state.transactions.reduce((acc, tx) => acc + tx.delta, 0);
    expect(sumDeltas).toBe(state.walletBalance - goal.startingBalance);

    const resetState = reducer(state, { type: 'RESET' });
    expect(resetState).toEqual(createInitialSavingsState(goal));
  });
});
