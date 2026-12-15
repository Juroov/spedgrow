# AI Build Spec: Smart Wallet Choice

> **How to use this file:** put it in the project root (as `AGENTS.md` or `CLAUDE.md`, or paste it into your AI tool) and say:
> *"Read the spec fully, then build the project phase by phase. Run every verification command and do not move on until it passes."*

---

## 0. Your role and the goal

You are building **one small web game** for a developer assessment. It is a **single-screen, 3-round financial-literacy mini-game** with a play-coin wallet inside it.

- It is **not** a full app. No login, backend, database, payments, routing, or multiple games.
- Coins are play coins held in React state.
- The graders care about: typed config, pure state logic, accessibility, code quality, and 3 passing tests. They do **not** care about graphics.

Optimize for **clarity and correctness**, not features. If something is not in this spec, do not build it.

---

## 1. Hard rules (never break these)

### Forbidden in the product
1. No countdown timers, `setTimeout`/`setInterval` used for game pressure, lives, hearts, streak losses, or point deductions.
2. A wrong choice **never** changes the wallet balance.
3. No harsh words in any player-facing text. Never use: `wrong`, `failed`, `fail`, `incorrect`, `mistake`, `lose`, `lost`, `penalty`, `bad`, `stupid`. Guidance must steer the player toward the smart choice (e.g., "Try another option").
4. No game content (prompts, option labels, feedback, correct answers, coin amounts) hard-coded in any `.tsx` component. All content comes from `src/gameConfig.ts`.
5. No game logic in components. All state transitions happen in `src/gameReducer.ts`.
6. No `console.log`, `console.error`, or React warnings in the browser or in test output.
7. No `any` types. No `// @ts-ignore`. TypeScript `strict` stays on.

### Required in the product
1. Header with wallet balance and `Step X of 3`.
2. Every button at least **48 x 48 px**, with a visible focus ring.
3. Full keyboard use: Tab to move, Enter or Space to activate (use real `<button>` elements).
4. Wrong-answer flow: option disabled and faded, balance unchanged, calm guidance in an `aria-live="polite"` region, focus kept usable.
5. **Repeat Instruction** button.
6. **Try Again** button (resets wallet, transactions, and step).
7. **Completion screen** showing final balance and transaction history.
8. Exactly **3 tests** (see section 8).
9. A **README** with 3 to 4 bullets.

### Scope control
- Allowed dependencies: `react`, `react-dom`, `vite`, `@vitejs/plugin-react`, `typescript`, `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`.
- Do **not** add any other package (no UI kits, no CSS frameworks, no state libraries, no icon packs, no animation libraries).
- Plain CSS in one file. No CSS-in-JS.

---

## 2. Tech stack

React 18 + TypeScript + Vite, tested with Vitest and Testing Library. Use **npm** unless the user says Bun.

---

## 3. Final file tree (create exactly these)

```
smart-wallet/
  package.json
  vite.config.ts
  tsconfig.json (and tsconfig.app.json / tsconfig.node.json from the Vite template)
  index.html
  README.md
  src/
    main.tsx
    App.tsx
    gameConfig.ts
    gameReducer.ts
    WalletChoiceGame.tsx
    WalletChoiceGame.css
    setupTests.ts
    gameReducer.test.ts
    WalletChoiceGame.test.tsx
```

Delete leftover Vite template files you do not use (`App.css`, `index.css`, `assets/`, etc.) and remove their imports.

---

## 4. Phase 1: Scaffold

1. Create the project: `npm create vite@latest smart-wallet -- --template react-ts`, then `npm install`.
2. Install dev dependencies: `npm install -D vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event`.
3. `vite.config.ts` must import `defineConfig` from `vitest/config` and include:
   `test: { environment: 'jsdom', globals: true, setupFiles: './src/setupTests.ts' }`.
4. `src/setupTests.ts` contains one line: `import '@testing-library/jest-dom/vitest';`
5. Add to `package.json` scripts: `"test": "vitest run"`.
6. Add `"types": ["vitest/globals"]` to `compilerOptions` in the TypeScript config used by `src/`.
7. Ensure `main.tsx` renders `<App />`, and `App.tsx` renders only `<WalletChoiceGame />`.

**Gate 1 (must pass):** `npm run build` succeeds, and `npm run dev` starts without errors.

---

## 5. Phase 2: `src/gameConfig.ts` (content)

Export these **exact** interfaces:

```ts
export interface ChoiceOption { id: string; label: string; coinDelta: number; }
export interface GameRound {
  id: string;
  prompt: string;
  options: ChoiceOption[];
  correctOptionId: string;
  wrongFeedback: Record<string, string>;
  correctFeedback: string;
}
```

Also export `STARTING_BALANCE = 100` and `rounds: GameRound[]`.

Use **exactly** this data (tests depend on it):

| Round | Prompt | Options (id: label, coinDelta) | Correct | wrongFeedback | correctFeedback |
|---|---|---|---|---|---|
| `r1` | You finished a helpful challenge. What do you do? | `a`: Claim your 20 coin reward, +20 / `b`: Skip the reward, 0 | `a` | `b`: Rewards are yours to earn. Try claiming it! | Nice! Earning coins from challenges grows your wallet. |
| `r2` | At the Mart, you need a notebook for school. What do you pick? | `a`: Game sticker pack (-30), -30 / `b`: School notebook (-15), -15 / `c`: Candy bundle (-10), -10 | `b` | `a`: That one is a want. What do you need for school? / `c`: Tasty, but a need comes first. Try another option. | Great! Needs come before wants. |
| `r3` | You got 30 coins of allowance. What is a smart move? | `a`: Spend it all today, 0 / `b`: Save half (+15 kept in savings), +15 | `b` | `a`: Spending it all leaves nothing for later. Try saving some. | Saving a part of your allowance builds good habits. |

Expected play-through: 100, then 120, then 105, then 120 final.

Rules for the config:
- 3 rounds, 2 to 3 options each, exactly one correct option per round.
- Every wrong option id has an entry in `wrongFeedback`.
- No forbidden words (section 1, rule 3).

**Gate 2 (must pass):** `npx tsc --noEmit` has no errors.

---

## 6. Phase 3: `src/gameReducer.ts` (pure logic)

### Types to export
```ts
export interface Transaction { label: string; delta: number; }

export interface GameState {
  roundIndex: number;            // 0-based
  walletBalance: number;
  transactions: Transaction[];
  disabledOptionIds: string[];   // wrong options disabled in the CURRENT round
  isComplete: boolean;
  feedback: string;              // text for the aria-live region
}

export type GameAction =
  | { type: 'SELECT_OPTION'; optionId: string }
  | { type: 'REPEAT_INSTRUCTION' }
  | { type: 'RESET' };
```

### Functions to export
- `createInitialState(): GameState` returns `{ roundIndex: 0, walletBalance: STARTING_BALANCE, transactions: [], disabledOptionIds: [], isComplete: false, feedback: '' }`.
- `gameReducer(state: GameState, action: GameAction, rounds: GameRound[] = defaultRounds): GameState`. The `rounds` parameter lets the config be swapped, and it defaults to the config import.

### Transition rules (apply in this order)

| # | Condition | Result |
|---|---|---|
| 1 | action is `RESET` | return `createInitialState()` |
| 2 | `state.isComplete` is true | return `state` unchanged |
| 3 | action is `REPEAT_INSTRUCTION` | return `{ ...state, feedback: currentRound.prompt }` |
| 4 | action is `SELECT_OPTION` and option id not in the current round | return `state` unchanged |
| 5 | option id is in `disabledOptionIds` | return `state` unchanged |
| 6 | option is **not** the correct one | add its id to `disabledOptionIds`; `feedback` = `wrongFeedback[id]` (fallback: `'Try another option.'`); balance, transactions, and round **unchanged** |
| 7 | option **is** the correct one | `newBalance = Math.max(0, walletBalance + coinDelta)`; `appliedDelta = newBalance - walletBalance`; append `{ label: option.label, delta: appliedDelta }`; set `feedback` = `correctFeedback`; clear `disabledOptionIds`; if it was the last round set `isComplete: true` and keep `roundIndex` on the last round, otherwise increment `roundIndex` |

### Purity requirements
- No mutation: never `push`, `splice`, or assign into the existing state. Use spread and new arrays.
- No `Math.random`, `Date.now`, `localStorage`, or any I/O inside this file.
- Same inputs always give the same output.

**Gate 3 (must pass):** `npx tsc --noEmit` passes. Then do Phase 4 before moving on.

---

## 7. Phase 4: Reducer test (Test 1)

Create `src/gameReducer.test.ts` with **one** `it(...)` that:
1. Dispatches `SELECT_OPTION` with `'a'` on the initial state. Asserts `walletBalance === 120` and `transactions.length === 1`.
2. Builds a low-balance state `{ ...createInitialState(), walletBalance: 5, roundIndex: 1 }`, dispatches `SELECT_OPTION` with `'b'` (a -15 option). Asserts `walletBalance === 0` (never negative).

**Gate 4 (must pass):** `npm test` shows this test passing.

---

## 8. Phase 5: UI `src/WalletChoiceGame.tsx` + `WalletChoiceGame.css`

### Component behavior
- Default export `WalletChoiceGame`, no props.
- Uses `useReducer` with a module-level wrapper `(s, a) => gameReducer(s, a, rounds)` and `createInitialState` as the initializer.
- Imports `rounds` from `./gameConfig`. Contains **no** content strings other than the structural UI labels listed below.

### Allowed UI strings (structural labels only)
`Repeat Instruction`, `Try Again`, `All done!`, `Final balance: N coins`, `Your transactions`, `N coins`, `Step X of Y`. Everything else comes from config or state.

### Playing screen: DOM contract
```
<main class="game">
  <header class="top">
    <p class="balance">{N} coins</p>              <- one text node, e.g. "100 coins"
    <p>Step {X} of {total}</p>                    <- one text node, e.g. "Step 1 of 3"
  </header>
  <h1 class="prompt">{round.prompt}</h1>
  <div class="options">  <button type="button">{option.label}</button> ... </div>
  <div class="feedback" role="status" aria-live="polite">{state.feedback}</div>
  <div class="controls">
    <button type="button">Repeat Instruction</button>
    <button type="button">Try Again</button>
  </div>
</main>
```
- Build `Step X of Y` and `N coins` with **template strings** so each is a single text node (tests rely on this).
- The feedback region is **always in the DOM**, even when empty.
- Option buttons use the real `disabled` attribute for disabled options.
- Option buttons come from `.map()` over `round.options`. No hard-coded options.

### Completion screen: DOM contract
```
<main class="game">
  <h1>All done!</h1>
  <p role="status" aria-live="polite">{state.feedback}</p>
  <p class="big">Final balance: {N} coins</p>     <- one text node
  <h2>Your transactions</h2>
  <ul class="tx"> <li><span>{label}</span><strong>{+20 | -15}</strong></li> ... </ul>
  <button type="button">Try Again</button>
</main>
```
- Show a `+` sign for zero or positive deltas.
- The completion screen shows the final balance **once** (no second `N coins` element), so text queries stay unambiguous.

### Buttons call only these actions
`SELECT_OPTION`, `REPEAT_INSTRUCTION`, `RESET`. No other logic in handlers.

### Focus management
Add a `useEffect` that, after the first render (skip the initial mount with a ref), moves focus to the **first enabled option button** (`button:not(:disabled)` inside the options container) whenever `disabledOptionIds.length` or `roundIndex` changes. This stops focus from being lost when a button becomes disabled.

### CSS requirements (`WalletChoiceGame.css`)
- Mobile-first. Container `max-width: 480px`, centered, `padding: 16px`, `overflow-wrap: anywhere`.
- `box-sizing: border-box` globally. No fixed widths wider than 100% of the viewport.
- Works at **320 px** wide with **no horizontal scrollbar**.
- `.btn`: `min-width: 48px; min-height: 48px; padding: 12px 16px;` thick visible border, readable font size (at least 16px).
- `:focus-visible`: `outline: 3px solid #1d4ed8; outline-offset: 3px;`
- `:disabled`: `opacity: 0.5` and `cursor: not-allowed`.
- Text-to-background contrast at least **4.5:1**. Suggested palette: background `#fffbee`, text `#3b2a12`, button `#ffc93c`.
- `@media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }`
- No animation is required. If you add any, keep it subtle and non-flashing.

**Gate 5 (must pass):** `npm run build` succeeds, and the game plays through all 3 rounds in the browser (`npm run dev`).

---

## 9. Phase 6: UI tests (Tests 2 and 3)

Create `src/WalletChoiceGame.test.tsx` with **two** tests, using `userEvent.setup()`.

### Test 2: wrong choice behavior
1. Render the game.
2. Click the button named `/skip the reward/i`.
3. Assert: that button `toBeDisabled()`; text `100 coins` is still present; text matching `/try claiming it/i` is present; text `Step 1 of 3` is present.

### Test 3: completion and reset
1. Render the game.
2. Click, in order: `/claim your 20 coin reward/i`, `/school notebook/i`, `/save half/i`.
3. Assert: text matching `/final balance: 120 coins/i`; `getAllByRole('listitem')` has length 3.
4. Click the button named `/try again/i`.
5. Assert: `Step 1 of 3` and `100 coins` are present.

**Gate 6 (must pass):** `npm test` shows **3 tests passing**, 0 failing, with no console errors or warnings.

---

## 10. Phase 7: Self-audit (do this before finishing)

Run these and fix anything that fails:

```bash
npx tsc --noEmit                        # no type errors
npm test                                # 3 passed
npm run build                           # builds cleanly
grep -rniE "wrong|failed|incorrect|penalty|lose|lost" src --include=*.ts --include=*.tsx \
  --exclude=*.test.ts --exclude=*.test.tsx   # must return nothing in player-facing text
grep -rn "console\." src                # must return nothing
grep -rn "any" src --include=*.ts --include=*.tsx | grep -E ": any|<any>|as any"   # must return nothing
```

Note: variable names like `wrongFeedback` in code are fine. The grep is a prompt for you to check player-facing strings, so read any matches and confirm none are shown to the player.

Manual checks (describe what you verified in your final report):
- [ ] Tab reaches every button in a logical order; Enter and Space activate them
- [ ] Focus ring is visible on every button
- [ ] After a wrong pick, focus moves to the next enabled option
- [ ] Balance never changes after a wrong pick
- [ ] A disabled option cannot be activated again
- [ ] Balance never goes below 0 (reducer test covers it)
- [ ] All buttons measure at least 48 x 48 px
- [ ] No horizontal scrollbar at 320 px wide
- [ ] Swapping the contents of `gameConfig.ts` changes the game without editing any `.tsx` file
- [ ] Try Again works on both the playing screen and the completion screen

---

## 11. Optional bonus (only after every gate above passes)

Do these **only** if the core is finished and passing. Do not break any test.

1. **320 px layout:** already required in CSS. Just verify.
2. **Reduced motion:** already in CSS. Just verify.
3. **Persistence:** save the full `GameState` to `localStorage` under the key `smart-wallet-state` from a `useEffect` in the component (not in the reducer). Load it with a lazy initializer wrapped in `try/catch` that falls back to `createInitialState()`. In tests, call `localStorage.clear()` in `beforeEach` so tests stay independent. Re-run all gates afterward.

---

## 12. README.md (exactly 3 to 4 bullets)

```md
# Smart Wallet Choice

- **Run the app:** `npm install && npm run dev`
- **Run the tests:** `npm test`
- **State design:** the reducer is pure and takes the rounds as a parameter, so swapping `gameConfig.ts` changes the game without touching any JSX.
- **Accessibility:** wrong answers disable the option, announce calm guidance in an `aria-live="polite"` region, and move focus to the next enabled option.
```

---

## 13. Behavior when you are unsure

- If this spec and your habits conflict, **follow the spec**.
- If a gate fails, fix the cause and re-run it. Do not skip the gate or weaken a test to make it pass.
- If a requirement seems impossible or contradictory, **stop and ask** instead of guessing.
- Do not add features, files, or dependencies that this spec does not list.
- Keep functions small, names descriptive, and comments rare and useful.

---

## 14. Final report format

When finished, reply with exactly:

1. **Status:** done or blocked, with one sentence.
2. **Gates:** a list of Gate 1 to 6 with pass or fail.
3. **Audit output:** the result of each command in section 10 (short).
4. **Manual checks:** which items you verified, and how.
5. **Deviations:** anything you did differently from this spec, and why (write "none" if none).
6. **Files created:** the list of files.
