import { type GameConfig, validateConfig } from './gameConfig';

export type GamePhase = 'choosing' | 'roundComplete' | 'complete';
export type FeedbackKind = 'guidance' | 'success' | 'instruction';

export interface Transaction {
  roundId: string;
  label: string;
  delta: number;
}

export interface GameState {
  roundIndex: number;
  walletBalance: number;
  transactions: Transaction[];
  disabledOptionIds: string[];
  phase: GamePhase;
  feedback: { kind: FeedbackKind; text: string } | null;
}

export type GameAction =
  | { type: 'SELECT_OPTION'; optionId: string }
  | { type: 'CONTINUE' }
  | { type: 'REPEAT_INSTRUCTION' }
  | { type: 'RESET' };

export const createInitialState = (config: GameConfig): GameState => ({
  roundIndex: 0,
  walletBalance: Math.max(0, config.startingBalance),
  transactions: [],
  disabledOptionIds: [],
  phase: 'choosing',
  feedback: null,
});

export const createGameReducer = (config: GameConfig) => {
  const problems = validateConfig(config);
  if (problems.length > 0) {
    throw new Error(`Invalid game config: ${problems.join(' ')}`);
  }

  return (state: GameState, action: GameAction): GameState => {
    const currentRound = config.rounds[state.roundIndex];

    switch (action.type) {
      case 'SELECT_OPTION': {
        if (state.phase !== 'choosing' || !currentRound) {
          return state;
        }

        const selectedOption = currentRound.options.find(
          (option) => option.id === action.optionId
        );
        if (!selectedOption) {
          return state;
        }

        if (state.disabledOptionIds.includes(selectedOption.id)) {
          return state;
        }

        if (selectedOption.id !== currentRound.correctOptionId) {
          const guidanceText =
            currentRound.wrongFeedback[selectedOption.id] ??
            'Not quite this time. Try another choice.';

          return {
            ...state,
            disabledOptionIds: [...state.disabledOptionIds, selectedOption.id],
            feedback: { kind: 'guidance', text: guidanceText },
          };
        }

        // Clamp balance at 0 and record the applied delta so transactions
        // always sum exactly to (finalBalance - startingBalance).
        const nextBalance = Math.max(
          0,
          state.walletBalance + selectedOption.coinDelta
        );
        const appliedDelta = nextBalance - state.walletBalance;

        return {
          ...state,
          walletBalance: nextBalance,
          transactions: [
            ...state.transactions,
            {
              roundId: currentRound.id,
              label: selectedOption.label,
              delta: appliedDelta,
            },
          ],
          phase: 'roundComplete',
          feedback: { kind: 'success', text: currentRound.correctFeedback },
        };
      }

      case 'CONTINUE': {
        if (state.phase !== 'roundComplete') {
          return state;
        }

        const isLastRound = state.roundIndex >= config.rounds.length - 1;
        if (isLastRound) {
          return {
            ...state,
            phase: 'complete',
            feedback: null,
          };
        }

        return {
          ...state,
          roundIndex: state.roundIndex + 1,
          disabledOptionIds: [],
          phase: 'choosing',
          feedback: null,
        };
      }

      case 'REPEAT_INSTRUCTION': {
        if (state.phase !== 'choosing' || !currentRound) {
          return state;
        }

        return {
          ...state,
          feedback: { kind: 'instruction', text: currentRound.prompt },
        };
      }

      case 'RESET': {
        return createInitialState(config);
      }

      default: {
        const exhaustiveCheck: never = action;
        return exhaustiveCheck;
      }
    }
  };
};
