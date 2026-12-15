import { describe, expect, it } from 'vitest';
import {
  needsWantsPacks,
  validateNeedsWantsPack,
} from './needsWantsConfig';
import {
  createInitialNeedsWantsState,
  createNeedsWantsReducer,
} from './needsWantsReducer';

describe('needsWantsReducer', () => {
  it('validates all packs, disables non-ideal category without coin change, guards duplicate picks, and completes a pack', () => {
    for (const pack of needsWantsPacks) {
      expect(validateNeedsWantsPack(pack)).toEqual([]);
    }

    const pack = needsWantsPacks[0];
    const reducer = createNeedsWantsReducer(pack);
    let state = createInitialNeedsWantsState(pack);

    const firstItem = pack.items[0];
    const oppositeCategory = firstItem.category === 'need' ? 'want' : 'need';

    const afterNonIdeal = reducer(state, {
      type: 'SELECT_CATEGORY',
      category: oppositeCategory,
    });
    expect(afterNonIdeal.walletBalance).toBe(pack.startingBalance);
    expect(afterNonIdeal.transactions).toEqual([]);
    expect(afterNonIdeal.disabledCategories).toEqual([oppositeCategory]);
    expect(afterNonIdeal.phase).toBe('sorting');

    // Re-selecting a disabled category returns identical state reference
    const ignored = reducer(afterNonIdeal, {
      type: 'SELECT_CATEGORY',
      category: oppositeCategory,
    });
    expect(ignored).toBe(afterNonIdeal);

    state = afterNonIdeal;
    for (let index = 0; index < pack.items.length; index += 1) {
      const item = pack.items[index];
      state = reducer(state, {
        type: 'SELECT_CATEGORY',
        category: item.category,
      });
      expect(state.phase).toBe('itemComplete');
      state = reducer(state, { type: 'NEXT_ITEM' });
    }

    expect(state.phase).toBe('complete');
    expect(state.walletBalance).toBe(
      pack.startingBalance + pack.items.length * pack.rewardPerItem
    );
    expect(state.transactions).toHaveLength(pack.items.length);

    const resetState = reducer(state, { type: 'RESET' });
    expect(resetState).toEqual(createInitialNeedsWantsState(pack));
  });
});
