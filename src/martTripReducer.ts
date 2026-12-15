import {
  type MartTripConfig,
  validateMartTripConfig,
} from './martTripConfig';

export type MartTripStage = 0 | 1 | 2;
export type MartTripFeedbackKind = 'guidance' | 'success' | 'instruction';

export interface MartTripTransaction {
  id: string;
  label: string;
  delta: number;
}

export interface MartTripState {
  stage: MartTripStage;
  walletBalance: number;
  basketItemIds: string[];
  paidCoins: number[];
  transactions: MartTripTransaction[];
  disabledChangeValues: number[];
  isComplete: boolean;
  feedback: { kind: MartTripFeedbackKind; text: string } | null;
}

export type MartTripAction =
  | { type: 'TOGGLE_ITEM'; itemId: string }
  | { type: 'CHECK_BASKET' }
  | { type: 'ADD_COIN'; value: number }
  | { type: 'UNDO_COIN' }
  | { type: 'PAY' }
  | { type: 'SELECT_CHANGE'; value: number }
  | { type: 'REPEAT_INSTRUCTION' }
  | { type: 'RESET' };

export function getBasketTotal(
  config: MartTripConfig,
  basketItemIds: readonly string[]
): number {
  let sum = 0;
  for (const id of basketItemIds) {
    const found = config.items.find((item) => item.id === id);
    if (found) {
      sum += found.price;
    }
  }
  return sum;
}

export function getPaidTotal(paidCoins: readonly number[]): number {
  let sum = 0;
  for (const value of paidCoins) {
    sum += value;
  }
  return sum;
}

export function getChangeOptions(total: number, paid: number): number[] {
  const exactChange = Math.max(0, paid - total);
  if (exactChange === 0) {
    return [0, 2, 5];
  }
  if (exactChange === 1) {
    return [0, 1, 3];
  }
  if (exactChange >= 4 && exactChange % 2 === 0) {
    return [exactChange - 3, exactChange - 1, exactChange];
  }
  return [exactChange - 2, exactChange, exactChange + 3];
}

export function getCurrentPrompt(
  config: MartTripConfig,
  state: MartTripState
): string {
  const basketTotal = getBasketTotal(config, state.basketItemIds);
  if (state.stage === 0) {
    return config.prompts.basket(config.listText, config.budget);
  }
  if (state.stage === 1) {
    return config.prompts.pay(basketTotal);
  }
  const paidTotal = getPaidTotal(state.paidCoins);
  return config.prompts.change(paidTotal, basketTotal);
}

export const createInitialMartTripState = (
  config: MartTripConfig
): MartTripState => ({
  stage: 0,
  walletBalance: Math.max(0, config.startingBalance),
  basketItemIds: [],
  paidCoins: [],
  transactions: [],
  disabledChangeValues: [],
  isComplete: false,
  feedback: null,
});

export const createMartTripReducer = (config: MartTripConfig) => {
  const problems = validateMartTripConfig(config);
  if (problems.length > 0) {
    throw new Error(`Invalid Mart Trip config: ${problems.join(' ')}`);
  }

  return (state: MartTripState, action: MartTripAction): MartTripState => {
    if (action.type === 'RESET') {
      return createInitialMartTripState(config);
    }

    if (state.isComplete) {
      return state;
    }

    const basketTotal = getBasketTotal(config, state.basketItemIds);
    const paidTotal = getPaidTotal(state.paidCoins);

    switch (action.type) {
      case 'REPEAT_INSTRUCTION': {
        return {
          ...state,
          feedback: {
            kind: 'instruction',
            text: getCurrentPrompt(config, state),
          },
        };
      }

      case 'TOGGLE_ITEM': {
        if (state.stage !== 0) {
          return state;
        }

        const itemExists = config.items.some((item) => item.id === action.itemId);
        if (!itemExists) {
          return state;
        }

        const inBasket = state.basketItemIds.includes(action.itemId);
        const nextBasket = inBasket
          ? state.basketItemIds.filter((id) => id !== action.itemId)
          : [...state.basketItemIds, action.itemId];

        return {
          ...state,
          basketItemIds: nextBasket,
          feedback: null,
        };
      }

      case 'CHECK_BASKET': {
        if (state.stage !== 0) {
          return state;
        }

        const hasAllNeeds = config.needs.every((needId) =>
          state.basketItemIds.includes(needId)
        );
        if (!hasAllNeeds) {
          return {
            ...state,
            feedback: {
              kind: 'guidance',
              text: config.text.missingNeeds,
            },
          };
        }

        if (basketTotal > config.budget) {
          return {
            ...state,
            feedback: {
              kind: 'guidance',
              text: config.text.overBudget(config.budget),
            },
          };
        }

        return {
          ...state,
          stage: 1,
          feedback: {
            kind: 'success',
            text: config.text.basketReady(basketTotal),
          },
        };
      }

      case 'ADD_COIN': {
        if (state.stage !== 1 || !config.coins.includes(action.value)) {
          return state;
        }

        if (paidTotal + action.value > state.walletBalance) {
          return {
            ...state,
            feedback: {
              kind: 'guidance',
              text: config.text.walletCap,
            },
          };
        }

        return {
          ...state,
          paidCoins: [...state.paidCoins, action.value],
          feedback: null,
        };
      }

      case 'UNDO_COIN': {
        if (state.stage !== 1 || state.paidCoins.length === 0) {
          return state;
        }

        return {
          ...state,
          paidCoins: state.paidCoins.slice(0, -1),
          feedback: null,
        };
      }

      case 'PAY': {
        if (state.stage !== 1) {
          return state;
        }

        if (paidTotal < basketTotal) {
          return {
            ...state,
            feedback: {
              kind: 'guidance',
              text: config.text.shortPayment(basketTotal),
            },
          };
        }

        // Clamp balance at 0 and record the applied delta so transactions sum cleanly.
        const nextBalance = Math.max(0, state.walletBalance - paidTotal);
        const appliedDelta = nextBalance - state.walletBalance;

        return {
          ...state,
          stage: 2,
          walletBalance: nextBalance,
          disabledChangeValues: [],
          transactions: [
            ...state.transactions,
            {
              id: 'pay',
              label: config.text.payLabel,
              delta: appliedDelta,
            },
          ],
          feedback: {
            kind: 'success',
            text: config.text.paidCounter,
          },
        };
      }

      case 'SELECT_CHANGE': {
        if (state.stage !== 2) {
          return state;
        }

        const options = getChangeOptions(basketTotal, paidTotal);
        if (
          !options.includes(action.value) ||
          state.disabledChangeValues.includes(action.value)
        ) {
          return state;
        }

        const exactChange = Math.max(0, paidTotal - basketTotal);
        if (action.value !== exactChange) {
          return {
            ...state,
            disabledChangeValues: [...state.disabledChangeValues, action.value],
            feedback: {
              kind: 'guidance',
              text: config.text.changeHint(basketTotal, paidTotal),
            },
          };
        }

        const nextBalance = state.walletBalance + exactChange;
        const nextTransactions =
          exactChange > 0
            ? [
                ...state.transactions,
                {
                  id: 'change',
                  label: config.text.changeLabel,
                  delta: exactChange,
                },
              ]
            : state.transactions;

        return {
          ...state,
          walletBalance: nextBalance,
          transactions: nextTransactions,
          isComplete: true,
          feedback: {
            kind: 'success',
            text: config.text.doneSummary,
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
