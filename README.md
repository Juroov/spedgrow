# Budding Life — Smart Wallet Choice

- **How to run:** `npm install` then `npm run dev`.
- **How to test:** `npm test` (or `npm run test:watch`).
- **State design:** pure `createGameReducer(config)` factory with an exhaustive `never` check, identical state reference on ignored actions, and clamped applied deltas so balance never drops below `0`.
- **Accessibility:** native `<button>` controls (`>= 48x48 px`) with `:focus-visible` rings, non-color-only `"Try another"` disabled cues, persistent `aria-live="polite"` feedback, and programmatic focus management across every transition.
