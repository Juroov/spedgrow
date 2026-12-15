# Build Guide: "Budding Life — Smart Wallet Choice" (SpedGrow Intern Assessment)

## 0. Role and Goal
You are a senior front-end engineer building a **3-round, single-screen financial-literacy mini-game** as a hiring assessment. Reviewers score four equal categories (25% each):
1. Data-driven config
2. Wallet & state logic
3. Accessibility & mobile UX
4. Code quality & tests

Optimize for **clean state logic, accessibility, and readable code**, not graphics. Deliver complete, runnable files. No placeholders, no "TODO", no "rest of code here".

---

## 1. Hard Guardrails (Violating Any Loses Points)
- **NO** countdown timers, lives/hearts, streaks, or point deductions for wrong answers.
- **NO** harsh words anywhere in UI or config (`"Wrong!"`, `"Failed!"`, `"Incorrect"`, `"Mistake"`, `"Lose"`). Use calm, guiding language (e.g., `"Not quite this time. Ask yourself: is this a need or a want? Try another choice."`).
- **NO** hard-coded answers, option labels, prompts, or feedback strings in UI components. All game content lives in `gameConfig.ts`. All state transitions live in `gameReducer.ts`.
- Picking a wrong option **NEVER** changes the wallet.
- Balance **NEVER** goes below `0`.
- **NO** console errors or warnings (including React key warnings and `act()` warnings in tests).

---

## 2. Tech Stack and Setup
- **React 18** (pin `react@18`, `react-dom@18`), **TypeScript** with `"strict": true`, **Vite**, **Vitest**, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `jsdom`.
- Scripts in `package.json`: `dev`, `build`, `test` (`vitest run`), `test:watch`.
- `vite.config.ts` must include:
  ```ts
  test: { environment: 'jsdom', globals: true, setupFiles: './src/test/setup.ts' }
  ```
- `src/test/setup.ts`:
  ```ts
  import '@testing-library/jest-dom/vitest';
  afterEach(() => { cleanup(); localStorage.clear(); });
  ```
- Include `<meta name="viewport" content="width=device-width, initial-scale=1">` and `<html lang="en">` in `index.html`.
- Add `"types": ["vitest/globals", "@testing-library/jest-dom"]` to `tsconfig.json` if needed so tests type-check.

---

## 3. File Structure
```text
/
├─ index.html
├─ package.json
├─ vite.config.ts
├─ tsconfig.json
├─ README.md                    (3–4 bullets, see section 9)
└─ src/
   ├─ main.tsx
   ├─ gameConfig.ts             (types + 3 rounds of content)
   ├─ gameReducer.ts            (pure logic, no React imports)
   ├─ WalletChoiceGame.tsx      (UI only)
   ├─ WalletChoiceGame.css      (mobile-first styles)
   ├─ gameReducer.test.ts       (Test 1)
   ├─ WalletChoiceGame.test.tsx (Tests 2 and 3)
   └─ test/
      └─ setup.ts
```

---

## 4. Task A: `src/gameConfig.ts`

### 4.1 Types
Use these exact core interfaces (extra fields allowed only on `GameConfig`):

```ts
export interface ChoiceOption {
  id: string;
  label: string;
  coinDelta: number;
}

export interface GameRound {
  id: string;
  prompt: string;
  options: ChoiceOption[];               // 2–3 options
  correctOptionId: string;
  wrongFeedback: Record<string, string>; // key = wrong option id -> calm guidance
  correctFeedback: string;
}

export interface GameConfig {
  title: string;
  startingBalance: number;               // 100
  rounds: GameRound[];                   // exactly 3 for this assessment
}
```

### 4.2 Content Rules
- Every option has a unique `id` (unique across the whole config is simplest, e.g. `r1-claim`).
- `correctOptionId` must match exactly one option.
- Every NON-correct option has an entry in `wrongFeedback`.
- Wrong-feedback text should name the *reasoning* (need vs want, earned vs spent, saving habit), not say the child failed.
- Do **NOT** show coin deltas on buttons before a choice is made (it would give away the answer). Deltas appear only in the transaction history.
- Option labels double as transaction-log labels, so write them as short noun phrases that read well in a list (e.g. `"School notebook (need)"`).
- Export a small `validateConfig(config): string[]` helper that returns a list of problems (empty = valid). It is used by the reducer factory in dev (throw on invalid) and proves swap-ability.

### 4.3 Sample Content (Calm & Kid-Friendly)
- **Round 1 (earning from a challenge):** `"You finished the recycling challenge at school. What's the smart money move?"`
  - Correct `r1-claim`: `"Claim your 20-coin reward"` (`+20`)
  - Wrong `r1-skip`: `"Skip it and say you don't need coins"` (`0`)
- **Round 2 (need vs want at the Mart):** `"At the Mart you need something for school. Which do you pick?"`
  - Correct `r2-notebook`: `"School notebook (need)"` (`-15`)
  - Wrong `r2-toy`: `"Light-up toy (want)"` (`-40`)
  - Wrong `r2-stickers`: `"Giant sticker pack (want)"` (`-25`)
- **Round 3 (saving part of allowance):** `"You got 30 coins allowance. What's a smart plan?"`
  - Correct `r3-save`: `"Save 10, keep 20 to use"` (`+20`, net wallet change)
  - Wrong `r3-spend`: `"Spend all 30 on snacks today"` (`0`)
- **Expected final balance with defaults:** `100 + 20 - 15 + 20 = 125`.

---

## 5. Task A: `src/gameReducer.ts` (Pure, No React, No Side Effects, No Date/Random)

### 5.1 Design: Reducer Factory (Config-Independent)
```ts
export type GamePhase = 'choosing' | 'roundComplete' | 'complete';
export type FeedbackKind = 'guidance' | 'success' | 'instruction';

export interface Transaction {
  roundId: string;
  label: string;
  delta: number;
}

export interface GameState {
  roundIndex: number;               // 0-based
  walletBalance: number;
  transactions: Transaction[];
  disabledOptionIds: string[];      // only for the CURRENT round
  phase: GamePhase;
  feedback: { kind: FeedbackKind; text: string } | null;
}

export type GameAction =
  | { type: 'SELECT_OPTION'; optionId: string }
  | { type: 'CONTINUE' }
  | { type: 'REPEAT_INSTRUCTION' }
  | { type: 'RESET' };

export const createInitialState = (config: GameConfig): GameState => ({ ... });
export const createGameReducer = (config: GameConfig) =>
  (state: GameState, action: GameAction): GameState => { ... };
```

### 5.2 Transition Rules
Implement with a `switch` statement and an exhaustive `never` check:

| Action | Guard (return the SAME `state` object if violated) | Result |
|---|---|---|
| `SELECT_OPTION` (wrong id) | `phase === 'choosing'`; id exists in current round; id not already disabled | Add id to `disabledOptionIds`; `feedback = { kind: 'guidance', text: wrongFeedback[id] }`; wallet, transactions, `roundIndex` unchanged |
| `SELECT_OPTION` (correct id) | same guards | `applied = max(0, balance + delta) - balance`; new balance = `max(0, balance + delta)`; append `{ roundId, label, delta: applied }`; `phase = 'roundComplete'`; `feedback = { kind: 'success', text: correctFeedback }` |
| `CONTINUE` | `phase === 'roundComplete'` | If last round -> `phase = 'complete'`, `feedback = null`. Else `roundIndex + 1`, `disabledOptionIds = []`, `phase = 'choosing'`, `feedback = null` |
| `REPEAT_INSTRUCTION` | `phase === 'choosing'` | `feedback = { kind: 'instruction', text: currentRound.prompt }` (no other change) |
| `RESET` | none | `createInitialState(config)` |

**Notes:**
- The transaction records the **applied** delta (after clamping), so the log always sums to the balance change. Document this in a comment.
- Returning the identical `state` reference for ignored actions lets tests assert `toBe(prevState)`.
- Never mutate arrays or objects; use spreads.

---

## 6. Task B: `src/WalletChoiceGame.tsx` (UI Only)

### 6.1 Props and Wiring
```tsx
interface Props { config?: GameConfig } // defaults to gameConfig
const reducer = useMemo(() => createGameReducer(config), [config]);
const [state, dispatch] = useReducer(reducer, config, createInitialState);
```
The component must contain no game content strings other than UI chrome (button captions like `"Continue"`, `"Try Again"`, headings like `"Your wallet"`).

### 6.2 Layout (Single Screen, One Column, Mobile-First)
1. `<main>` with `<h1>` (`config.title`).
2. **Header card:** `"Wallet Balance: N coins"` and `"Step X of 3"` (derive `3` from `config.rounds.length`). Optionally a simple CSS progress bar with `role="progressbar"` and `aria-valuenow/min/max`. No timers or scores.
3. **Prompt:** current round prompt in an `<h2>` or `<p id="prompt">`.
4. **Options:** `<ul>` of `<button type="button">`. Each option is a real `<button>`. Disabled options use the real `disabled` attribute plus a visual treatment that does not rely on color alone (reduced opacity >= 0.6, dashed border, a `"Try another"` text hint).
5. **Live region:** `<div role="status" aria-live="polite" aria-atomic="true">` that is **ALWAYS** in the DOM (even when empty), rendered before any message appears. Shows `state.feedback.text`.
6. **Controls:** `"Repeat Instruction"` (dispatch `REPEAT_INSTRUCTION`) and `"Try Again"` (dispatch `RESET`). When `phase === 'roundComplete'`, show a `"Continue"` button (label `"See my results"` on the last round) in place of option interactivity (options become disabled).
7. **Completion screen** (`phase === 'complete'`): heading (`"All done!"`), final balance, a `<ul>` or table of transactions (`label` and signed delta such as `"+20"` / `"-15"`), and a `"Try Again"` button. Hide the round UI.

### 6.3 Accessibility Requirements (25% of Grade)
- Every interactive element has `min-width: 48px; min-height: 48px` (use `min-height: 3rem` for options; make buttons full width on mobile).
- Visible focus ring on all buttons:
  ```css
  :focus-visible { outline: 3px solid #1a56db; outline-offset: 2px; }
  ```
  Never `outline: none` without a replacement.
- Fully operable with `Tab`, `Enter`, and `Space` (native `<button>` elements only; no clickable `<div>`s).
- **Focus management:**
  - After a **wrong** pick: the clicked button becomes disabled and would drop focus to `<body>`. Move focus to the first remaining enabled option (use refs + `useEffect` keyed on `disabledOptionIds.length`).
  - After a **correct** pick: move focus to the `"Continue"` button.
  - After **Continue** to a new round: move focus to the prompt heading (`tabIndex={-1}`) so screen-reader users hear the new question.
  - On the **completion** screen: focus the completion heading (`tabIndex={-1}`).
  - After **Try Again**: focus the prompt heading.
- Do not mark the wallet balance as a live region (too chatty); the polite region carries feedback only.
- Contrast: text >= 4.5:1 against its background (WCAG AA). Use dark text on light surfaces.
- Use semantic landmarks (`main`, headings in order, lists for options and transactions).
- Respect `prefers-reduced-motion: reduce` (disable transitions and animations).

### 6.4 CSS (Mobile-First, 320px Safe)
- `box-sizing: border-box` globally; container `width: 100%; max-width: 32rem; margin: 0 auto; padding: 1rem`.
- No fixed pixel widths; use `min-width: 0` on flex children and `overflow-wrap: anywhere` on long text.
- Test at `320px`: `document.documentElement.scrollWidth <= 320` (zero horizontal scroll).
- Use CSS custom properties for colors and spacing (ready to integrate with Brandbook tokens). Calm palette (soft blues and greens; no red "error" styling for wrong choices — use a neutral or amber tone).
- Transitions only inside `@media (prefers-reduced-motion: no-preference)`.

---

## 7. Task C: Tests (3 Required Suites)
General rules: use `userEvent.setup()` and `await`; query by role and name; **derive option labels and ids from the config instead of typing strings** (proves the UI is data-driven); no `console` noise.

### Test 1: `src/gameReducer.test.ts` — Wallet & Reducer Logic
- Build a tiny custom config (e.g. `startingBalance: 10`, one round whose correct option has `coinDelta: -15`, plus one wrong option).
- Dispatch `SELECT_OPTION` with the correct id -> expect `walletBalance === 0` (never negative), one transaction appended with `delta === -10` (the applied delta), `phase === 'roundComplete'`.
- With default config: a correct option with a positive delta increases the balance and appends `{ label, delta }`.
- Assert ignored actions (re-selecting a disabled id) return the identical state reference (`toBe`).

### Test 2: `src/WalletChoiceGame.test.tsx` — Wrong Choice Behavior
- Render `<WalletChoiceGame />`. Find a wrong option for round 1 from config. Click its button.
- Expect: that button `toBeDisabled()`; displayed balance equals `startingBalance`; live region (`getByRole('status')`) contains that option's `wrongFeedback` text; `"Step 1 of 3"` still visible; the correct option still enabled.

### Test 3: `src/WalletChoiceGame.test.tsx` — Completion & Reset
- Loop over `config.rounds`: click the option whose id is `correctOptionId` (find by its label from config), then click `"Continue"` / `"See my results"`.
- Expect the completion screen to show the final balance (computed from config: start + sum of correct deltas) and one list item per transaction.
- Click `"Try Again"` -> expect `"Step 1 of 3"`, the starting balance, and no transaction list.

Verify `npm test` passes cleanly and `npm run build` type-checks.

---

## 8. Bonus (After Core Is Green and Tested)
- `320px` layout with zero horizontal overflow (covered in 6.4).
- Persist state in `localStorage` under a versioned key (e.g. `budding-life:v1`) via a small `usePersistedReducer` hook or effect. Wrap every access in `try/catch`. On load, validate the parsed shape (numbers, arrays, known phase) and fall back to `createInitialState` if invalid. `RESET` clears or overwrites the key. The test setup clears `localStorage` after each test so persistence cannot leak between tests.
- `prefers-reduced-motion` is respected (6.3).

---

## 9. `README.md` (Exactly 3–4 Bullets)
- **How to run:** `npm install` then `npm run dev`.
- **How to test:** `npm test`.
- **Accessibility choice:** e.g. real `disabled` buttons with programmatic focus moved to the next enabled option so keyboard users never lose their place; calm `aria-live="polite"` guidance.
- **State-design choice:** e.g. reducer factory `createGameReducer(config)` keeps logic pure and config-independent; ignored actions return the same state reference; transactions log the applied (clamped) delta.

---

## 10. Order of Work
1. Scaffold, config, `validateConfig`.
2. Reducer plus Test 1 (get green before any UI).
3. UI with plain CSS (incorporating Brandbook tokens), then focus management.
4. Tests 2 and 3.
5. Bonus items (`localStorage` persistence, `320px` check, `prefers-reduced-motion`).
6. `README.md`.
7. Run the final self-review checklist and fix anything that fails.

---

## 11. Final Self-Review Checklist
- [ ] Changing `gameConfig.ts` (labels, deltas, rounds count) changes the game with zero JSX edits.
- [ ] No answer ids or content strings in `WalletChoiceGame.tsx`; reducer has no React imports.
- [ ] Wrong pick: no coin change, option disabled, calm message in the live region, focus lands on a usable control.
- [ ] Balance can't go below `0`; transaction log sums correctly to balance minus start.
- [ ] Entire game playable with keyboard only (`Tab`, `Enter`, `Space`); focus ring always visible.
- [ ] Every button >= `48x48 px`; no horizontal scroll at `320px`.
- [ ] No timers, lives, streaks, or harsh wording (search the code for `"wrong"`, `"fail"`, `"incorrect"`, `"lose"`).
- [ ] 3 tests pass; `npm run build` has no TypeScript errors; no console errors or warnings.
- [ ] `README.md` has 3–4 bullets as specified.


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
