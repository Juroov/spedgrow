---
description: Mandatory project standard enforcing guide.md for "Budding Life — Smart Wallet Choice" (SpedGrow Intern Assessment) on every AI run.
---

# Project Standard: Follow & Verify `guide.md` on Every Run

`guide.md` at the root of this repository is the **authoritative specification** for **"Budding Life — Smart Wallet Choice"**. Every time you assist in this workspace, you **MUST** follow and verify against `guide.md` without exception.

Before creating, refactoring, or reviewing application code, tests, or styles, read [`guide.md`](./guide.md) if it is not already in context. Optimize for **clean state logic, accessibility, and readable code**—deliver complete, runnable files with zero placeholders or `TODO`s.

---

## 1. Non-Negotiable Guardrails (Violating Any Loses Points)
- **No punitive mechanics:** NEVER add countdown timers, lives/hearts, streaks, or coin deductions for non-ideal choices.
- **Calm, guiding language only:** NEVER use harsh words anywhere in UI text, config strings, or ARIA announcements (`"Wrong"`, `"Failed"`, `"Incorrect"`, `"Mistake"`, `"Lose"`). Frame guidance around financial reasoning (need vs. want, earned vs. spent, saving habit).
- **100% data-driven content (`src/gameConfig.ts`):**
  - Keep the exact core interfaces `ChoiceOption`, `GameRound`, and `GameConfig` (extra fields allowed only on `GameConfig`).
  - Export `validateConfig(config): string[]` (empty array = valid).
  - Never hard-code prompts, option labels, answer IDs, or feedback strings inside UI components.
  - Never display `coinDelta` on choice buttons before a choice is made; deltas appear only in the completion transaction history.
- **Pure reducer factory (`src/gameReducer.ts`):**
  - Zero React/DOM imports, zero side effects, zero `Date` or `Math.random`.
  - Export `createInitialState(config)` and `createGameReducer(config)` using a `switch` with an exhaustive `never` check.
  - Picking a non-ideal option NEVER changes `walletBalance` or `transactions`.
  - `walletBalance` NEVER drops below `0`; log the **applied (clamped)** delta (`Math.max(0, balance + delta) - balance`) so transactions always sum to `finalBalance - startingBalance`.
  - Return the **exact same `state` reference** (`prevState`) whenever an action guard is violated.
- **Zero console noise:** No console errors, React `key` warnings, or Testing Library `act()` warnings.

---

## 2. Accessibility & Mobile UX Standard (25% of Assessment Score)
- **Native controls only:** Every interactive control MUST be a native `<button type="button">` (`min-width: 48px; min-height: 48px`; full-width on mobile). Never use clickable `<div>` or `<span>` elements.
- **Visible focus ring:** Keep `:focus-visible { outline: 3px solid #1a56db; outline-offset: 2px; }` visible on all interactive elements; never `outline: none` without a high-contrast replacement.
- **Non-color-only disabled options:** Tried options use the native `disabled` attribute + reduced opacity (`>= 0.6`) + dashed border + a visible `"Try another"` text hint.
- **Persistent polite live region:** Keep `<div role="status" aria-live="polite" aria-atomic="true">` mounted in the DOM at all times (even when empty) for feedback only—never mark the wallet balance as a live region.
- **Programmatic focus management:**
  1. Non-ideal pick → move focus to the first remaining enabled option.
  2. Correct pick → move focus to the `"Continue"` / `"See my results"` button.
  3. `"Continue"` to next round → move focus to the prompt heading (`tabIndex={-1}`).
  4. Completion screen → move focus to the `"All done!"` heading (`tabIndex={-1}`).
  5. `"Try Again"` reset → move focus to the prompt heading (`tabIndex={-1}`).
- **Contrast, motion & 320px responsiveness:**
  - WCAG AA contrast (`>= 4.5:1`) on all text.
  - Wrap transitions/animations in `@media (prefers-reduced-motion: no-preference)` and disable motion under `prefers-reduced-motion: reduce`.
  - Zero horizontal overflow at `320px` viewport width (`box-sizing: border-box`, `min-width: 0`, `overflow-wrap: anywhere`).

---

## 3. Mandatory Verification Gate (Run Before Finishing Any Code Change)
Whenever `src/` files are created or modified, run and pass all of the following checks before giving your final response:

1. **Type-check & production build:** `npm run build` (`tsc --noEmit && vite build` exits `0`).
2. **Automated test suite:** `npm test` (once tests exist, all 3 data-driven tests in `src/gameReducer.test.ts` and `src/WalletChoiceGame.test.tsx` must pass with zero console warnings).
3. **Harsh-wording audit:** Search `src/` case-insensitively for `wrong|fail|incorrect|mistake|lose` and verify zero matches in user-facing UI/config strings (only the spec-mandated `wrongFeedback` property identifier is allowed).
4. **Self-review checklist (`guide.md` §11):**
   - Editing `gameConfig.ts` (labels, deltas, round count) updates the app with zero JSX changes.
   - No hardcoded content strings/IDs in `WalletChoiceGame.tsx`; `gameReducer.ts` has no React imports.
   - Keyboard-only playthrough (`Tab`, `Enter`, `Space`) works end-to-end without dropping focus to `<body>`.
   - `README.md` stays at 3–4 concise bullets as specified in `guide.md` §9.
