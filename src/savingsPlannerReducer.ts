import {
  type SavingsGoalConfig,
  validateSavingsGoalConfig,
} from './savingsPlannerConfig';

export type SavingsFeedbackKind = 'guidance' | 'success' | 'instruction';

export interface SavingsTransaction {
  id: string;
  label: string;
  delta: number;
}

export interface SavingsPlannerState {
  walletBalance: number;
  completedTaskIds: string[];
  disabledBonusIds: string[];
  bonusClaimed: boolean;
  transactions: SavingsTransaction[];
  isComplete: boolean;
  feedback: { kind: SavingsFeedbackKind; text: string } | null;
}

export type SavingsPlannerAction =
  | { type: 'COMPLETE_TASK'; taskId: string }
  | { type: 'SELECT_BONUS_CHOICE'; choiceId: string }
  | { type: 'REPEAT_INSTRUCTION' }
  | { type: 'RESET' };

export const createInitialSavingsState = (
  config: SavingsGoalConfig
): SavingsPlannerState => ({
  walletBalance: Math.max(0, config.startingBalance),
  completedTaskIds: [],
  disabledBonusIds: [],
  bonusClaimed: false,
  transactions: [],
  isComplete: false,
  feedback: null,
});

export const createSavingsPlannerReducer = (config: SavingsGoalConfig) => {
  const problems = validateSavingsGoalConfig(config);
  if (problems.length > 0) {
    throw new Error(`Invalid savings goal config: ${problems.join(' ')}`);
  }

  return (
    state: SavingsPlannerState,
    action: SavingsPlannerAction
  ): SavingsPlannerState => {
    switch (action.type) {
      case 'RESET': {
        return createInitialSavingsState(config);
      }

      case 'REPEAT_INSTRUCTION': {
        if (state.isComplete) {
          return state;
        }
        const remaining = Math.max(0, config.goalAmount - state.walletBalance);
        return {
          ...state,
          feedback: {
            kind: 'instruction',
            text: `Tap helper routines or choose a smart allowance plan to reach ${config.goalAmount} coins (${remaining} more to go).`,
          },
        };
      }

      case 'COMPLETE_TASK': {
        if (state.isComplete || state.completedTaskIds.includes(action.taskId)) {
          return state;
        }

        const task = config.tasks.find((item) => item.id === action.taskId);
        if (!task) {
          return state;
        }

        const nextBalance = Math.max(0, state.walletBalance + task.reward);
        const appliedDelta = nextBalance - state.walletBalance;
        const reachedGoal = nextBalance >= config.goalAmount;

        return {
          ...state,
          walletBalance: nextBalance,
          completedTaskIds: [...state.completedTaskIds, task.id],
          transactions: [
            ...state.transactions,
            { id: task.id, label: task.label, delta: appliedDelta },
          ],
          isComplete: reachedGoal,
          feedback: {
            kind: 'success',
            text: reachedGoal
              ? config.doneSummary
              : `Nice work! "${task.label}" added ${appliedDelta} coins to your sprout.`,
          },
        };
      }

      case 'SELECT_BONUS_CHOICE': {
        if (
          state.isComplete ||
          state.bonusClaimed ||
          state.disabledBonusIds.includes(action.choiceId)
        ) {
          return state;
        }

        const choice = config.bonusChoices.find(
          (item) => item.id === action.choiceId
        );
        if (!choice) {
          return state;
        }

        if (!choice.isSmart) {
          return {
            ...state,
            disabledBonusIds: [...state.disabledBonusIds, choice.id],
            feedback: {
              kind: 'guidance',
              text: choice.feedback,
            },
          };
        }

        const nextBalance = Math.max(0, state.walletBalance + choice.coinDelta);
        const appliedDelta = nextBalance - state.walletBalance;
        const reachedGoal = nextBalance >= config.goalAmount;

        return {
          ...state,
          walletBalance: nextBalance,
          bonusClaimed: true,
          transactions: [
            ...state.transactions,
            { id: choice.id, label: choice.label, delta: appliedDelta },
          ],
          isComplete: reachedGoal,
          feedback: {
            kind: 'success',
            text: reachedGoal ? config.doneSummary : choice.feedback,
          },
        };
      }

      default: {
        const exhaustiveCheck: never = action;
        return exhaustiveCheck;
      }
    }
  };
};
