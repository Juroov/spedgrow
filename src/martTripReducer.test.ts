import { describe, expect, it } from 'vitest';
import {
  martTripConfig,
  martTripScenarios,
  validateMartTripConfig,
} from './martTripConfig';
import {
  createInitialMartTripState,
  createMartTripReducer,
  getBasketTotal,
  getChangeOptions,
} from './martTripReducer';

describe('martTripReducer', () => {
  it('validates config, enforces basket budget, processes coin payment, handles non-ideal change without penalty, and resets cleanly', () => {
    expect(validateMartTripConfig(martTripConfig)).toEqual([]);
    for (const scenario of martTripScenarios) {
      expect(validateMartTripConfig(scenario)).toEqual([]);
    }

    const reducer = createMartTripReducer(martTripConfig);
    let state = createInitialMartTripState(martTripConfig);

    expect(state.stage).toBe(0);
    expect(state.walletBalance).toBe(50);

    // Step 0: Missing needed items stays on stage 0 with calm guidance
    state = reducer(state, { type: 'TOGGLE_ITEM', itemId: 'notebook' });
    state = reducer(state, { type: 'CHECK_BASKET' });
    expect(state.stage).toBe(0);
    expect(state.feedback?.kind).toBe('guidance');
    expect(state.feedback?.text).toBe(martTripConfig.text.missingNeeds);

    // Adding pencil + stickers goes over the 20-coin budget
    state = reducer(state, { type: 'TOGGLE_ITEM', itemId: 'pencil' });
    state = reducer(state, { type: 'TOGGLE_ITEM', itemId: 'stickers' });
    expect(getBasketTotal(martTripConfig, state.basketItemIds)).toBe(30);
    state = reducer(state, { type: 'CHECK_BASKET' });
    expect(state.stage).toBe(0);
    expect(state.feedback?.text).toBe(
      martTripConfig.text.overBudget(martTripConfig.budget)
    );

    // Remove stickers -> notebook (12) + pencil (3) = 15 fits budget -> advance to stage 1
    state = reducer(state, { type: 'TOGGLE_ITEM', itemId: 'stickers' });
    expect(getBasketTotal(martTripConfig, state.basketItemIds)).toBe(15);
    state = reducer(state, { type: 'CHECK_BASKET' });
    expect(state.stage).toBe(1);
    expect(state.feedback?.kind).toBe('success');

    // Step 1: Attempting to add coins beyond wallet cap (50) is blocked with guidance
    state = reducer(state, { type: 'ADD_COIN', value: 20 });
    state = reducer(state, { type: 'ADD_COIN', value: 20 });
    const beforeCap = state;
    const capped = reducer(state, { type: 'ADD_COIN', value: 20 });
    expect(capped.paidCoins).toEqual([20, 20]);
    expect(capped.feedback?.text).toBe(martTripConfig.text.walletCap);
    expect(beforeCap.walletBalance).toBe(50);

    // Undo down to 0, then pay less than 15 -> shortPayment guidance
    state = reducer(capped, { type: 'UNDO_COIN' });
    state = reducer(state, { type: 'UNDO_COIN' });
    state = reducer(state, { type: 'ADD_COIN', value: 10 });
    const shortPay = reducer(state, { type: 'PAY' });
    expect(shortPay.stage).toBe(1);
    expect(shortPay.feedback?.text).toBe(martTripConfig.text.shortPayment(15));

    // Undo 10 and tap 20 -> pay 20 for 15-coin basket -> wallet drops to 30, stage 2
    state = reducer(shortPay, { type: 'UNDO_COIN' });
    state = reducer(state, { type: 'ADD_COIN', value: 20 });
    state = reducer(state, { type: 'PAY' });
    expect(state.stage).toBe(2);
    expect(state.walletBalance).toBe(30);
    expect(state.transactions).toEqual([
      { id: 'pay', label: martTripConfig.text.payLabel, delta: -20 },
    ]);

    // Step 2: Pick a non-ideal change value -> disabled without altering wallet or transactions
    const options = getChangeOptions(15, 20);
    expect(options).toContain(5);
    const nonIdealChange = options.find((val) => val !== 5);
    expect(nonIdealChange).toBeDefined();

    if (nonIdealChange !== undefined) {
      const afterNonIdeal = reducer(state, {
        type: 'SELECT_CHANGE',
        value: nonIdealChange,
      });
      expect(afterNonIdeal.walletBalance).toBe(30);
      expect(afterNonIdeal.transactions).toEqual(state.transactions);
      expect(afterNonIdeal.disabledChangeValues).toEqual([nonIdealChange]);
      expect(afterNonIdeal.isComplete).toBe(false);

      // Re-selecting a disabled change option returns exact same state reference
      const ignored = reducer(afterNonIdeal, {
        type: 'SELECT_CHANGE',
        value: nonIdealChange,
      });
      expect(ignored).toBe(afterNonIdeal);

      // Selecting exact change (5) completes game with final balance 35 and net -15 sum
      const completed = reducer(afterNonIdeal, {
        type: 'SELECT_CHANGE',
        value: 5,
      });
      expect(completed.isComplete).toBe(true);
      expect(completed.walletBalance).toBe(35);
      expect(completed.transactions).toEqual([
        { id: 'pay', label: martTripConfig.text.payLabel, delta: -20 },
        { id: 'change', label: martTripConfig.text.changeLabel, delta: 5 },
      ]);
      const netDelta = completed.transactions.reduce(
        (acc, tx) => acc + tx.delta,
        0
      );
      expect(netDelta).toBe(
        completed.walletBalance - martTripConfig.startingBalance
      );

      // Reset returns fresh initial state
      const resetState = reducer(completed, { type: 'RESET' });
      expect(resetState).toEqual(createInitialMartTripState(martTripConfig));
    }
  });
});
