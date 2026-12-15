import {
  type NeedsWantsCategory,
  type NeedsWantsPack,
  validateNeedsWantsPack,
} from './needsWantsConfig';

export type NeedsWantsPhase = 'sorting' | 'itemComplete' | 'complete';
export type NeedsWantsFeedbackKind = 'guidance' | 'success' | 'instruction';

export interface NeedsWantsTransaction {
  id: string;
  label: string;
  category: NeedsWantsCategory;
  delta: number;
}

export interface NeedsWantsState {
  itemIndex: number;
  walletBalance: number;
  disabledCategories: NeedsWantsCategory[];
  transactions: NeedsWantsTransaction[];
  phase: NeedsWantsPhase;
  feedback: { kind: NeedsWantsFeedbackKind; text: string } | null;
}

export type NeedsWantsAction =
  | { type: 'SELECT_CATEGORY'; category: NeedsWantsCategory }
  | { type: 'NEXT_ITEM' }
  | { type: 'REPEAT_INSTRUCTION' }
  | { type: 'RESET' };

export const createInitialNeedsWantsState = (
  pack: NeedsWantsPack
): NeedsWantsState => ({
  itemIndex: 0,
  walletBalance: Math.max(0, pack.startingBalance),
  disabledCategories: [],
  transactions: [],
  phase: 'sorting',
  feedback: null,
});

export const createNeedsWantsReducer = (pack: NeedsWantsPack) => {
  const problems = validateNeedsWantsPack(pack);
  if (problems.length > 0) {
    throw new Error(`Invalid Needs vs. Wants pack: ${problems.join(' ')}`);
  }

  return (
    state: NeedsWantsState,
    action: NeedsWantsAction
  ): NeedsWantsState => {
    const currentItem = pack.items[state.itemIndex];

    switch (action.type) {
      case 'SELECT_CATEGORY': {
        if (state.phase !== 'sorting' || !currentItem) {
          return state;
        }

        if (state.disabledCategories.includes(action.category)) {
          return state;
        }

        if (action.category !== currentItem.category) {
          return {
            ...state,
            disabledCategories: [...state.disabledCategories, action.category],
            feedback: {
              kind: 'guidance',
              text: currentItem.guidanceText,
            },
          };
        }

        const nextBalance = Math.max(
          0,
          state.walletBalance + pack.rewardPerItem
        );
        const appliedDelta = nextBalance - state.walletBalance;

        return {
          ...state,
          walletBalance: nextBalance,
          transactions: [
            ...state.transactions,
            {
              id: currentItem.id,
              label: currentItem.name,
              category: currentItem.category,
              delta: appliedDelta,
            },
          ],
          phase: 'itemComplete',
          feedback: {
            kind: 'success',
            text: currentItem.successText,
          },
        };
      }

      case 'NEXT_ITEM': {
        if (state.phase !== 'itemComplete') {
          return state;
        }

        const isLast = state.itemIndex >= pack.items.length - 1;
        if (isLast) {
          return {
            ...state,
            phase: 'complete',
            feedback: null,
          };
        }

        return {
          ...state,
          itemIndex: state.itemIndex + 1,
          disabledCategories: [],
          phase: 'sorting',
          feedback: null,
        };
      }

      case 'REPEAT_INSTRUCTION': {
        if (state.phase !== 'sorting' || !currentItem) {
          return state;
        }

        return {
          ...state,
          feedback: {
            kind: 'instruction',
            text: `Is "${currentItem.name}" (${currentItem.hint}) a Need or a Want?`,
          },
        };
      }

      case 'RESET': {
        return createInitialNeedsWantsState(pack);
      }

      default: {
        const exhaustiveCheck: never = action;
        return exhaustiveCheck;
      }
    }
  };
};
