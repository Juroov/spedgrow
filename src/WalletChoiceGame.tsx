import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import {
  LuArrowRight,
  LuCircleCheck,
  LuCompass,
  LuLightbulb,
  LuRotateCcw,
  LuSprout,
  LuTrendingDown,
  LuTrendingUp,
  LuTrophy,
  LuVolume2,
  LuWallet,
} from 'react-icons/lu';
import {
  CelebrationEmblemSvg,
  SavingsSproutSvg,
} from './components/SpedGrowArtwork';
import { type GameConfig, gameConfig as defaultGameConfig } from './gameConfig';
import {
  type FeedbackKind,
  type GamePhase,
  type GameState,
  createGameReducer,
  createInitialState,
} from './gameReducer';
import {
  notifyGuidance,
  notifyInstruction,
  notifyModeChange,
  notifySmartChoice,
} from './lib/toast';
import './WalletChoiceGame.css';

const STORAGE_KEY = 'budding-life:v1';

const VALID_PHASES: readonly GamePhase[] = [
  'choosing',
  'roundComplete',
  'complete',
];

const VALID_FEEDBACK_KINDS: readonly FeedbackKind[] = [
  'guidance',
  'success',
  'instruction',
];

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidPersistedState(
  value: unknown,
  config: GameConfig
): value is GameState {
  if (!isPlainRecord(value)) {
    return false;
  }

  const {
    roundIndex,
    walletBalance,
    transactions,
    disabledOptionIds,
    phase,
    feedback,
  } = value;

  if (
    typeof roundIndex !== 'number' ||
    !Number.isInteger(roundIndex) ||
    roundIndex < 0 ||
    roundIndex >= config.rounds.length
  ) {
    return false;
  }

  if (
    typeof walletBalance !== 'number' ||
    !Number.isFinite(walletBalance) ||
    walletBalance < 0
  ) {
    return false;
  }

  if (
    typeof phase !== 'string' ||
    !VALID_PHASES.includes(phase as GamePhase)
  ) {
    return false;
  }

  const activeRound = config.rounds[roundIndex];
  const validOptionIds = new Set(activeRound.options.map((opt) => opt.id));

  if (!Array.isArray(disabledOptionIds)) {
    return false;
  }

  for (const id of disabledOptionIds) {
    if (
      typeof id !== 'string' ||
      !validOptionIds.has(id) ||
      id === activeRound.correctOptionId
    ) {
      return false;
    }
  }

  if (
    !Array.isArray(transactions) ||
    transactions.length > config.rounds.length
  ) {
    return false;
  }

  for (const item of transactions) {
    if (!isPlainRecord(item)) {
      return false;
    }
    if (
      typeof item.roundId !== 'string' ||
      typeof item.label !== 'string' ||
      typeof item.delta !== 'number' ||
      !Number.isFinite(item.delta)
    ) {
      return false;
    }
  }

  if (feedback !== null) {
    if (!isPlainRecord(feedback)) {
      return false;
    }
    if (
      typeof feedback.kind !== 'string' ||
      !VALID_FEEDBACK_KINDS.includes(feedback.kind as FeedbackKind) ||
      typeof feedback.text !== 'string'
    ) {
      return false;
    }
  }

  return true;
}

function loadInitialState(config: GameConfig): GameState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createInitialState(config);
    }
    const parsed: unknown = JSON.parse(raw);
    if (isValidPersistedState(parsed, config)) {
      return parsed;
    }
  } catch {
    return createInitialState(config);
  }
  return createInitialState(config);
}

function formatSignedDelta(delta: number): string {
  return delta >= 0 ? `+${delta}` : `${delta}`;
}

export interface WalletChoiceGameProps {
  config?: GameConfig;
}

export function WalletChoiceGame({
  config = defaultGameConfig,
}: WalletChoiceGameProps) {
  const reducer = useMemo(() => createGameReducer(config), [config]);
  const [state, dispatch] = useReducer(reducer, config, loadInitialState);
  const [resetSequence, setResetSequence] = useState(0);

  const hasMountedRef = useRef(false);
  const prevStateRef = useRef(state);
  const prevResetSeqRef = useRef(resetSequence);

  const promptHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const completionHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const continueButtonRef = useRef<HTMLButtonElement | null>(null);
  const optionButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota or privacy-mode errors gracefully.
    }
  }, [state]);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      prevStateRef.current = state;
      prevResetSeqRef.current = resetSequence;
      return;
    }

    const prevState = prevStateRef.current;
    const resetTriggered = resetSequence !== prevResetSeqRef.current;

    prevStateRef.current = state;
    prevResetSeqRef.current = resetSequence;

    if (resetTriggered) {
      promptHeadingRef.current?.focus();
      return;
    }

    if (state.phase === 'complete' && prevState.phase !== 'complete') {
      completionHeadingRef.current?.focus();
      return;
    }

    if (state.phase === 'roundComplete' && prevState.phase !== 'roundComplete') {
      continueButtonRef.current?.focus();
      return;
    }

    if (
      state.phase === 'choosing' &&
      state.roundIndex !== prevState.roundIndex
    ) {
      promptHeadingRef.current?.focus();
      return;
    }

    if (
      state.phase === 'choosing' &&
      state.disabledOptionIds.length > prevState.disabledOptionIds.length
    ) {
      const activeRound = config.rounds[state.roundIndex];
      const firstRemainingOption = activeRound?.options.find(
        (option) => !state.disabledOptionIds.includes(option.id)
      );
      if (firstRemainingOption) {
        optionButtonRefs.current[firstRemainingOption.id]?.focus();
      }
    }
  }, [config.rounds, resetSequence, state]);

  const currentRound = config.rounds[state.roundIndex];
  const totalRounds = config.rounds.length;
  const isLastRound = state.roundIndex >= totalRounds - 1;
  const progressPercent = Math.round(
    ((state.roundIndex + 1) / totalRounds) * 100
  );

  const guidanceCardClassName = state.feedback
    ? `wallet-game__live-region wallet-game__live-region--${state.feedback.kind}`
    : 'wallet-game__live-region wallet-game__live-region--idle';

  const guidanceHeadingLabel =
    state.feedback?.kind === 'success'
      ? 'Smart Choice'
      : state.feedback?.kind === 'instruction'
        ? 'Instruction'
        : 'Calm Guidance';

  const handleSelectOption = (optionId: string) => {
    if (
      state.phase !== 'choosing' ||
      !currentRound ||
      state.disabledOptionIds.includes(optionId)
    ) {
      return;
    }

    dispatch({ type: 'SELECT_OPTION', optionId });

    if (optionId === currentRound.correctOptionId) {
      notifySmartChoice('Smart choice!', currentRound.correctFeedback);
    } else {
      const guidanceText =
        currentRound.wrongFeedback[optionId] ??
        'Not quite this time. Try another choice.';
      notifyGuidance('Try another choice', guidanceText);
    }
  };

  const handleRepeatInstruction = () => {
    if (state.phase !== 'choosing' || !currentRound) {
      return;
    }

    dispatch({ type: 'REPEAT_INSTRUCTION' });
    notifyInstruction('Question repeated', currentRound.prompt);
  };

  const handleReset = () => {
    setResetSequence((count) => count + 1);
    dispatch({ type: 'RESET' });
    notifyModeChange(
      'Fresh start',
      'Wallet and steps are ready from the beginning.'
    );
  };

  return (
    <main id="wallet-game-main" className="wallet-game">
      <h1 className="wallet-game__title">{config.title}</h1>

      {state.phase !== 'complete' && currentRound ? (
        <>
          <header id="tour-wallet-summary" className="wallet-game__header">
            <div id="tour-sprout" className="wallet-game__sprout-wrap">
              <SavingsSproutSvg
                balance={state.walletBalance}
                startingBalance={config.startingBalance}
                isComplete={
                  isLastRound && state.phase === 'roundComplete'
                }
                pulseKey={state.transactions.length}
                className="wallet-game__sprout-svg"
              />
            </div>

            <div className="wallet-game__header-meta">
              <div className="wallet-game__status-row">
                <div className="wallet-game__balance-group">
                  <span
                    className="wallet-game__icon-chip wallet-game__icon-chip--coin"
                    aria-hidden="true"
                  >
                    <LuWallet aria-hidden="true" />
                  </span>
                  <p className="wallet-game__balance tabular">
                    {`Wallet Balance: ${state.walletBalance} coins`}
                  </p>
                </div>

                <div className="wallet-game__step-group">
                  <LuCompass
                    className="wallet-game__step-icon"
                    aria-hidden="true"
                  />
                  <p className="wallet-game__step tabular">
                    {`Step ${state.roundIndex + 1} of ${totalRounds}`}
                  </p>
                </div>
              </div>

              <div
                className="wallet-game__progress-track"
                role="progressbar"
                aria-label="Round progress"
                aria-valuemin={1}
                aria-valuemax={totalRounds}
                aria-valuenow={state.roundIndex + 1}
              >
                <div
                  className="wallet-game__progress-fill"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </header>

          <section
            id="tour-choices"
            className="wallet-game__card"
            aria-labelledby="round-prompt"
          >
            <h2
              id="round-prompt"
              ref={promptHeadingRef}
              tabIndex={-1}
              className="wallet-game__prompt"
            >
              {currentRound.prompt}
            </h2>

            <ul className="wallet-game__options">
              {currentRound.options.map((option) => {
                const isTried = state.disabledOptionIds.includes(option.id);
                const isChosenCorrect =
                  state.phase === 'roundComplete' &&
                  option.id === currentRound.correctOptionId;
                const isDisabled = isTried || state.phase !== 'choosing';

                const buttonClasses = [
                  'wallet-game__btn',
                  'wallet-game__option-btn',
                  'pressable',
                  isTried ? 'wallet-game__option-btn--tried' : '',
                  isChosenCorrect ? 'wallet-game__option-btn--chosen' : '',
                ]
                  .filter(Boolean)
                  .join(' ');

                return (
                  <li key={option.id} className="wallet-game__option-item">
                    <button
                      type="button"
                      ref={(element) => {
                        optionButtonRefs.current[option.id] = element;
                      }}
                      disabled={isDisabled}
                      className={buttonClasses}
                      onClick={() => handleSelectOption(option.id)}
                    >
                      <span
                        className="wallet-game__option-lead"
                        aria-hidden="true"
                      >
                        {isChosenCorrect ? (
                          <LuCircleCheck aria-hidden="true" />
                        ) : (
                          <LuSprout aria-hidden="true" />
                        )}
                      </span>
                      <span className="wallet-game__option-label">
                        {option.label}
                      </span>
                      {isTried && (
                        <span className="wallet-game__option-hint">
                          <LuLightbulb aria-hidden="true" />
                          <span>Try another</span>
                        </span>
                      )}
                      {isChosenCorrect && (
                        <span className="wallet-game__option-tag">
                          <LuCircleCheck aria-hidden="true" />
                          <span>Smart choice</span>
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </>
      ) : (
        <section
          id="tour-choices"
          className="wallet-game__card wallet-game__card--complete"
          aria-labelledby="completion-heading"
        >
          <div className="wallet-game__complete-emblem">
            <CelebrationEmblemSvg className="wallet-game__emblem-svg" />
          </div>

          <h2
            id="completion-heading"
            ref={completionHeadingRef}
            tabIndex={-1}
            className="wallet-game__complete-heading"
          >
            <LuTrophy
              className="wallet-game__trophy-icon"
              aria-hidden="true"
            />
            <span>All done!</span>
          </h2>

          <div className="wallet-game__final-balance-box">
            <span
              className="wallet-game__icon-chip wallet-game__icon-chip--coin"
              aria-hidden="true"
            >
              <LuWallet aria-hidden="true" />
            </span>
            <p className="wallet-game__final-balance tabular">
              {`Final Balance: ${state.walletBalance} coins`}
            </p>
          </div>

          <h3 className="wallet-game__subheading">Your wallet activity</h3>
          <ul className="wallet-game__transactions">
            {state.transactions.map((transaction) => {
              const isPositive = transaction.delta >= 0;
              return (
                <li
                  key={`${transaction.roundId}-${transaction.label}`}
                  className="wallet-game__transaction-item"
                >
                  <span className="wallet-game__transaction-label">
                    {transaction.label}
                  </span>
                  <strong
                    className={
                      isPositive
                        ? 'wallet-game__transaction-delta wallet-game__transaction-delta--gain tabular'
                        : 'wallet-game__transaction-delta wallet-game__transaction-delta--spend tabular'
                    }
                  >
                    {isPositive ? (
                      <LuTrendingUp aria-hidden="true" />
                    ) : (
                      <LuTrendingDown aria-hidden="true" />
                    )}
                    <span>{formatSignedDelta(transaction.delta)}</span>
                  </strong>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div id="tour-feedback" className={guidanceCardClassName}>
        <div className="wallet-game__live-header">
          <span className="wallet-game__live-icon" aria-hidden="true">
            {state.feedback?.kind === 'success' ? (
              <LuCircleCheck aria-hidden="true" />
            ) : state.feedback?.kind === 'instruction' ? (
              <LuVolume2 aria-hidden="true" />
            ) : (
              <LuLightbulb aria-hidden="true" />
            )}
          </span>
          <span className="wallet-game__live-title">
            {guidanceHeadingLabel}
          </span>
        </div>

        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="wallet-game__live-text"
        >
          {state.feedback ? state.feedback.text : ''}
        </div>

        {!state.feedback && (
          <p className="wallet-game__guidance-idle">
            {state.phase === 'complete'
              ? 'All steps complete! Review your wallet activity above or tap Try Again.'
              : 'Pick a choice above — helpful hints and celebrations will appear here.'}
          </p>
        )}
      </div>

      <div id="tour-controls" className="wallet-game__controls">
        {state.phase === 'roundComplete' && (
          <button
            type="button"
            ref={continueButtonRef}
            className="wallet-game__btn wallet-game__btn--primary pressable"
            onClick={() => dispatch({ type: 'CONTINUE' })}
          >
            <span>{isLastRound ? 'See my results' : 'Continue'}</span>
            <LuArrowRight aria-hidden="true" />
          </button>
        )}

        {state.phase !== 'complete' && (
          <button
            type="button"
            disabled={state.phase !== 'choosing'}
            className="wallet-game__btn wallet-game__btn--secondary pressable"
            onClick={handleRepeatInstruction}
          >
            <LuVolume2 aria-hidden="true" />
            <span>Repeat Instruction</span>
          </button>
        )}

        <button
          type="button"
          className="wallet-game__btn wallet-game__btn--secondary pressable"
          onClick={handleReset}
        >
          <LuRotateCcw aria-hidden="true" />
          <span>Try Again</span>
        </button>
      </div>
    </main>
  );
}

export default WalletChoiceGame;
