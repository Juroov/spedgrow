import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import {
  LuApple,
  LuArrowRight,
  LuBookOpen,
  LuCandy,
  LuCheck,
  LuCircleCheck,
  LuClock,
  LuCoffee,
  LuCoins,
  LuCupSoda,
  LuDroplets,
  LuGift,
  LuHeart,
  LuIceCreamCone,
  LuKeyboard,
  LuLightbulb,
  LuMap,
  LuPackage,
  LuPencil,
  LuPiggyBank,
  LuRotateCcw,
  LuSandwich,
  LuShoppingBasket,
  LuSparkles,
  LuStar,
  LuTag,
  LuTrainFront,
  LuTrophy,
  LuUmbrella,
  LuUndo2,
  LuUtensils,
  LuVolume2,
} from 'react-icons/lu';
import {
  notifyGuidance,
  notifyInstruction,
  notifyModeChange,
  notifySmartChoice,
} from '../lib/toast';
import {
  type MartItemIconKey,
  type MartScenarioIconKey,
  type MartTripConfig,
  martTripScenarios,
} from '../martTripConfig';
import {
  type MartTripFeedbackKind,
  type MartTripStage,
  type MartTripState,
  createInitialMartTripState,
  createMartTripReducer,
  getBasketTotal,
  getChangeOptions,
  getCurrentPrompt,
  getPaidTotal,
} from '../martTripReducer';
import {
  CelebrationEmblemSvg,
  SavingsSproutSvg,
  SmilingCoinSvg,
} from './SpedGrowArtwork';
import './MartTripGame.css';

const STORAGE_PREFIX = 'budding-life-mart-trip:v1:';
const COMPLETED_STORAGE_KEY = 'budding-life-mart-completed:v1';

const VALID_STAGES: readonly MartTripStage[] = [0, 1, 2];
const VALID_FEEDBACK_KINDS: readonly MartTripFeedbackKind[] = [
  'guidance',
  'success',
  'instruction',
];

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidPersistedMartTripState(
  value: unknown,
  config: MartTripConfig
): value is MartTripState {
  if (!isPlainRecord(value)) {
    return false;
  }

  const {
    stage,
    walletBalance,
    basketItemIds,
    paidCoins,
    transactions,
    disabledChangeValues,
    isComplete,
    feedback,
  } = value;

  if (
    typeof stage !== 'number' ||
    !VALID_STAGES.includes(stage as MartTripStage)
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

  const validItemIds = new Set(config.items.map((item) => item.id));
  if (!Array.isArray(basketItemIds)) {
    return false;
  }
  for (const id of basketItemIds) {
    if (typeof id !== 'string' || !validItemIds.has(id)) {
      return false;
    }
  }

  const validCoins = new Set(config.coins);
  if (!Array.isArray(paidCoins)) {
    return false;
  }
  for (const coin of paidCoins) {
    if (typeof coin !== 'number' || !validCoins.has(coin)) {
      return false;
    }
  }

  if (!Array.isArray(transactions) || transactions.length > 2) {
    return false;
  }
  for (const item of transactions) {
    if (!isPlainRecord(item)) {
      return false;
    }
    if (
      typeof item.id !== 'string' ||
      typeof item.label !== 'string' ||
      typeof item.delta !== 'number' ||
      !Number.isFinite(item.delta)
    ) {
      return false;
    }
  }

  if (!Array.isArray(disabledChangeValues)) {
    return false;
  }
  for (const changeVal of disabledChangeValues) {
    if (typeof changeVal !== 'number' || !Number.isFinite(changeVal)) {
      return false;
    }
  }

  if (typeof isComplete !== 'boolean') {
    return false;
  }

  if (feedback !== null) {
    if (!isPlainRecord(feedback)) {
      return false;
    }
    if (
      typeof feedback.kind !== 'string' ||
      !VALID_FEEDBACK_KINDS.includes(feedback.kind as MartTripFeedbackKind) ||
      typeof feedback.text !== 'string'
    ) {
      return false;
    }
  }

  return true;
}

function loadInitialMartTripState(config: MartTripConfig): MartTripState {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${config.id}`);
    if (!raw) {
      return createInitialMartTripState(config);
    }
    const parsed: unknown = JSON.parse(raw);
    if (isValidPersistedMartTripState(parsed, config)) {
      return parsed;
    }
  } catch {
    return createInitialMartTripState(config);
  }
  return createInitialMartTripState(config);
}

function loadCompletedIds(): string[] {
  try {
    const raw = localStorage.getItem(COMPLETED_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === 'string');
    }
  } catch {
    return [];
  }
  return [];
}

function coinWord(count: number): string {
  return count === 1 ? '1 coin' : `${count} coins`;
}

function formatSignedDelta(delta: number): string {
  return delta >= 0 ? `+${delta}` : `${delta}`;
}

function renderScenarioIcon(iconKey: MartScenarioIconKey): ReactNode {
  switch (iconKey) {
    case 'mart':
      return <LuShoppingBasket aria-hidden="true" size={16} />;
    case 'lunch':
      return <LuUtensils aria-hidden="true" size={16} />;
    case 'transit':
      return <LuTrainFront aria-hidden="true" size={16} />;
    case 'savings':
      return <LuPiggyBank aria-hidden="true" size={16} />;
    default: {
      const exhaustiveCheck: never = iconKey;
      return exhaustiveCheck;
    }
  }
}

function renderItemIcon(iconKey: MartItemIconKey): ReactNode {
  switch (iconKey) {
    case 'notebook':
      return <LuBookOpen aria-hidden="true" size={20} />;
    case 'pencil':
      return <LuPencil aria-hidden="true" size={20} />;
    case 'stickers':
      return <LuSparkles aria-hidden="true" size={20} />;
    case 'candy':
      return <LuCandy aria-hidden="true" size={20} />;
    case 'juice':
      return <LuCupSoda aria-hidden="true" size={20} />;
    case 'meal':
      return <LuUtensils aria-hidden="true" size={20} />;
    case 'water':
      return <LuDroplets aria-hidden="true" size={20} />;
    case 'apple':
      return <LuApple aria-hidden="true" size={20} />;
    case 'icecream':
      return <LuIceCreamCone aria-hidden="true" size={20} />;
    case 'coffee':
      return <LuCoffee aria-hidden="true" size={20} />;
    case 'transit':
      return <LuTrainFront aria-hidden="true" size={20} />;
    case 'umbrella':
      return <LuUmbrella aria-hidden="true" size={20} />;
    case 'keychain':
      return <LuTag aria-hidden="true" size={20} />;
    case 'snack':
      return <LuSandwich aria-hidden="true" size={20} />;
    case 'map':
      return <LuMap aria-hidden="true" size={20} />;
    case 'piggy':
      return <LuPiggyBank aria-hidden="true" size={20} />;
    case 'gift':
      return <LuGift aria-hidden="true" size={20} />;
    case 'plush':
      return <LuHeart aria-hidden="true" size={20} />;
    case 'balloon':
      return <LuStar aria-hidden="true" size={20} />;
    case 'ribbon':
      return <LuPackage aria-hidden="true" size={20} />;
    default: {
      const exhaustiveCheck: never = iconKey;
      return exhaustiveCheck;
    }
  }
}

interface MartTripSessionProps {
  config: MartTripConfig;
  scenarios: readonly MartTripConfig[];
  completedIds: readonly string[];
  onSelectScenario: (scenarioId: string) => void;
  onScenarioComplete: (scenarioId: string) => void;
  onNextScenario: () => void;
}

function MartTripSession({
  config,
  scenarios,
  completedIds,
  onSelectScenario,
  onScenarioComplete,
  onNextScenario,
}: MartTripSessionProps) {
  const reducer = useMemo(() => createMartTripReducer(config), [config]);
  const [state, dispatch] = useReducer(
    reducer,
    config,
    loadInitialMartTripState
  );
  const [resetSequence, setResetSequence] = useState(0);
  const [bumpActive, setBumpActive] = useState(false);

  const hasMountedRef = useRef(false);
  const prevStateRef = useRef(state);
  const prevResetSeqRef = useRef(resetSequence);
  const lastPressedCoinRef = useRef<number | null>(null);

  const promptHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const doneHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const payButtonRef = useRef<HTMLButtonElement | null>(null);
  const coinButtonRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const changeButtonRefs = useRef<Record<number, HTMLButtonElement | null>>({});

  useEffect(() => {
    try {
      localStorage.setItem(
        `${STORAGE_PREFIX}${config.id}`,
        JSON.stringify(state)
      );
    } catch {
      // Ignore storage quota or privacy-mode errors gracefully.
    }
  }, [config.id, state]);

  useEffect(() => {
    if (state.isComplete) {
      onScenarioComplete(config.id);
    }
  }, [config.id, onScenarioComplete, state.isComplete]);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      prevStateRef.current = state;
      prevResetSeqRef.current = resetSequence;
      return;
    }

    const prevState = prevStateRef.current;
    const resetTriggered = resetSequence !== prevResetSeqRef.current;
    const balanceChanged = state.walletBalance !== prevState.walletBalance;

    prevStateRef.current = state;
    prevResetSeqRef.current = resetSequence;

    if (balanceChanged && !state.isComplete) {
      setBumpActive(true);
    }

    if (resetTriggered) {
      lastPressedCoinRef.current = null;
      promptHeadingRef.current?.focus();
      return;
    }

    if (state.isComplete && !prevState.isComplete) {
      doneHeadingRef.current?.focus();
      return;
    }

    if (state.stage !== prevState.stage) {
      lastPressedCoinRef.current = null;
      promptHeadingRef.current?.focus();
      return;
    }

    if (
      state.stage === 2 &&
      state.disabledChangeValues.length > prevState.disabledChangeValues.length
    ) {
      const basketTotal = getBasketTotal(config, state.basketItemIds);
      const paidTotal = getPaidTotal(state.paidCoins);
      const options = getChangeOptions(basketTotal, paidTotal);
      const firstEnabled = options.find(
        (value) => !state.disabledChangeValues.includes(value)
      );
      if (firstEnabled !== undefined) {
        changeButtonRefs.current[firstEnabled]?.focus();
      }
      return;
    }

    if (
      state.stage === 1 &&
      state.paidCoins.length > prevState.paidCoins.length &&
      lastPressedCoinRef.current !== null
    ) {
      const paidTotal = getPaidTotal(state.paidCoins);
      const pressedCoinStillEnabled =
        paidTotal + lastPressedCoinRef.current <= state.walletBalance;
      if (!pressedCoinStillEnabled) {
        const nextEnabledCoin = config.coins.find(
          (coinValue) => paidTotal + coinValue <= state.walletBalance
        );
        if (nextEnabledCoin !== undefined) {
          coinButtonRefs.current[nextEnabledCoin]?.focus();
        } else {
          payButtonRef.current?.focus();
        }
      }
    }
  }, [config, resetSequence, state]);

  const basketTotal = getBasketTotal(config, state.basketItemIds);
  const paidTotal = getPaidTotal(state.paidCoins);
  const changeOptions = getChangeOptions(basketTotal, paidTotal);
  const currentPrompt = getCurrentPrompt(config, state);
  const isOverBudget = basketTotal > config.budget;
  const meterPercent = Math.min(
    100,
    Math.round((basketTotal / config.budget) * 100)
  );

  const feedbackClassName = state.feedback
    ? `mart-feedback mart-feedback--${state.feedback.kind}`
    : 'mart-feedback mart-feedback--idle';

  const feedbackHeadingLabel =
    state.feedback?.kind === 'success'
      ? 'Smart Step'
      : state.feedback?.kind === 'instruction'
        ? 'Instruction'
        : 'Calm Guidance';

  const feedbackCard = (
    <div id="tour-game-feedback" className={feedbackClassName}>
      <div className="mart-feedback-header">
        <span className="mart-feedback-icon" aria-hidden="true">
          {state.feedback?.kind === 'success' ? (
            <LuCircleCheck aria-hidden="true" size={16} />
          ) : state.feedback?.kind === 'instruction' ? (
            <LuVolume2 aria-hidden="true" size={16} />
          ) : (
            <LuLightbulb aria-hidden="true" size={16} />
          )}
        </span>
        <span className="mart-feedback-title">{feedbackHeadingLabel}</span>
      </div>

      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="mart-feedback-text"
      >
        {state.feedback ? state.feedback.text : ''}
      </div>

      {!state.feedback && (
        <p className="mart-feedback-idle">
          Follow the step above — helpful hints and updates will appear here.
        </p>
      )}
    </div>
  );

  const handleCheckBasket = () => {
    dispatch({ type: 'CHECK_BASKET' });
    const hasAllNeeds = config.needs.every((needId) =>
      state.basketItemIds.includes(needId)
    );
    if (!hasAllNeeds) {
      notifyGuidance('Check your list', config.text.missingNeeds);
      return;
    }
    if (basketTotal > config.budget) {
      notifyGuidance('Over budget', config.text.overBudget(config.budget));
      return;
    }
    notifySmartChoice('Basket ready!', config.text.basketReady(basketTotal));
  };

  const handleAddCoin = (value: number) => {
    lastPressedCoinRef.current = value;
    dispatch({ type: 'ADD_COIN', value });
    if (paidTotal + value > state.walletBalance) {
      notifyGuidance('Wallet limit reached', config.text.walletCap);
    }
  };

  const handlePay = () => {
    dispatch({ type: 'PAY' });
    if (paidTotal < basketTotal) {
      notifyGuidance('Add more coins', config.text.shortPayment(basketTotal));
      return;
    }
    notifySmartChoice('Paid at the counter!', config.text.paidCounter);
  };

  const handleSelectChange = (value: number) => {
    if (state.stage !== 2 || state.disabledChangeValues.includes(value)) {
      return;
    }
    dispatch({ type: 'SELECT_CHANGE', value });
    const exactChange = Math.max(0, paidTotal - basketTotal);
    if (value !== exactChange) {
      notifyGuidance(
        'Try another option',
        config.text.changeHint(basketTotal, paidTotal)
      );
      return;
    }
    notifySmartChoice('Scenario complete!', config.text.doneSummary);
  };

  const handleRepeatInstruction = () => {
    dispatch({ type: 'REPEAT_INSTRUCTION' });
    notifyInstruction('Instruction repeated', currentPrompt);
  };

  const handleReset = () => {
    setResetSequence((count) => count + 1);
    dispatch({ type: 'RESET' });
    notifyModeChange(
      `${config.shortLabel} reset`,
      `Your basket and ${coinWord(config.startingBalance)} wallet are ready again.`
    );
  };

  return (
    <section className="mart-section" aria-labelledby="mart-trip-title">
      <div className="mart-cover">
        <div className="mart-intro">
          <div>
            <span className="mart-kicker">
              <LuShoppingBasket aria-hidden="true" />
              <span>Budding Life · Mart &amp; Counter</span>
            </span>
            <h1 id="mart-trip-title" className="mart-intro-title">
              {config.title}
            </h1>
            <p className="mart-intro-lede">{config.lede}</p>
          </div>

          <div
            id="tour-scenarios"
            className="sg-scenario-bar"
            role="group"
            aria-label="Choose a Mart scenario"
          >
            {scenarios.map((scenario) => {
              const isSelected = scenario.id === config.id;
              const isDone = completedIds.includes(scenario.id);
              return (
                <button
                  key={scenario.id}
                  type="button"
                  aria-pressed={isSelected}
                  className={`sg-scenario-pill pressable${
                    isSelected ? ' is-selected' : ''
                  }`}
                  onClick={() => onSelectScenario(scenario.id)}
                >
                  {renderScenarioIcon(scenario.scenarioIcon)}
                  <span>{scenario.shortLabel}</span>
                  {isDone && (
                    <LuCircleCheck
                      aria-hidden="true"
                      className="sg-scenario-done-icon"
                      size={15}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div id="tour-sprout" className="mart-sprout-card">
            <SavingsSproutSvg
              balance={state.walletBalance}
              startingBalance={config.startingBalance}
              isComplete={state.isComplete}
              pulseKey={state.transactions.length}
              className="mart-sprout-svg"
            />
            <div className="mart-sprout-meta">
              <span className="mart-sprout-label">Savings Sprout</span>
              <p className="mart-sprout-note tabular">
                {`${coinWord(state.walletBalance)} in your wallet`}
              </p>
            </div>
          </div>

          <ul className="mart-facts">
            <li className="mart-fact-item">
              <span className="mart-fact-icon" aria-hidden="true">
                <LuClock aria-hidden="true" size={18} />
              </span>
              <span>
                <strong>No timers, no pressure</strong>
                No countdowns, no lives, no streaks to protect.
              </span>
            </li>
            <li className="mart-fact-item">
              <span className="mart-fact-icon" aria-hidden="true">
                <LuCircleCheck aria-hidden="true" size={18} />
              </span>
              <span>
                <strong>Gentle guidance</strong>
                A hint never deducts your coins. You just try again.
              </span>
            </li>
            <li className="mart-fact-item">
              <span className="mart-fact-icon" aria-hidden="true">
                <LuKeyboard aria-hidden="true" size={18} />
              </span>
              <span>
                <strong>Keyboard friendly</strong>
                Tab to move, Enter or Space to choose.
              </span>
            </li>
          </ul>
        </div>

        <div className="mart-stage">
          <div className="mart-card">
            {!state.isComplete ? (
              <div>
                <header id="tour-game-summary" className="mart-top">
                  <p
                    className={`mart-balance tabular${
                      bumpActive ? ' is-bump' : ''
                    }`}
                    onAnimationEnd={() => setBumpActive(false)}
                  >
                    <SmilingCoinSvg />
                    <span>{coinWord(state.walletBalance)}</span>
                  </p>

                  <div className="mart-step-wrap">
                    <p className="mart-step-text tabular">
                      {`Step ${state.stage + 1} of 3`}
                    </p>
                    <div className="mart-dots" aria-hidden="true">
                      {[0, 1, 2].map((dotIndex) => (
                        <i
                          key={dotIndex}
                          className={`mart-dot${
                            dotIndex <= state.stage ? ' is-on' : ''
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </header>

                <h2
                  id="mart-prompt"
                  ref={promptHeadingRef}
                  tabIndex={-1}
                  className="mart-prompt"
                >
                  {currentPrompt}
                </h2>

                <div id="tour-game-work">
                  {state.stage === 0 && (
                    <div>
                      <div className="mart-shelf">
                        {config.items.map((item) => {
                          const inBasket = state.basketItemIds.includes(
                            item.id
                          );
                          return (
                            <button
                              key={item.id}
                              type="button"
                              className="mart-btn mart-item pressable"
                              aria-pressed={inBasket}
                              onClick={() =>
                                dispatch({
                                  type: 'TOGGLE_ITEM',
                                  itemId: item.id,
                                })
                              }
                            >
                              <span
                                className="mart-item-icon"
                                aria-hidden="true"
                              >
                                {renderItemIcon(item.icon)}
                              </span>
                              <span className="mart-item-name">
                                {inBasket && (
                                  <LuCheck aria-hidden="true" size={16} />
                                )}
                                <span>{item.name}</span>
                              </span>
                              <span className="mart-item-price tabular">
                                {coinWord(item.price)}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="mart-basket">
                        <div className="mart-basket-head">
                          <p className="mart-basket-text tabular">
                            {`Basket: ${basketTotal} of ${config.budget} coins`}
                          </p>
                          {isOverBudget && (
                            <span className="mart-over-pill">Over budget</span>
                          )}
                        </div>
                        <div
                          className={`mart-meter${
                            isOverBudget ? ' is-over' : ''
                          }`}
                          aria-hidden="true"
                        >
                          <i
                            className="mart-meter-fill"
                            style={{ width: `${meterPercent}%` }}
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        className="mart-btn mart-opt pressable"
                        onClick={handleCheckBasket}
                      >
                        <LuShoppingBasket aria-hidden="true" size={18} />
                        <span>Check Basket</span>
                      </button>
                    </div>
                  )}

                  {state.stage === 1 && (
                    <div>
                      <div className="mart-tray">
                        {config.coins.map((value) => {
                          const isOverWallet =
                            paidTotal + value > state.walletBalance;
                          return (
                            <button
                              key={value}
                              type="button"
                              ref={(element) => {
                                coinButtonRefs.current[value] = element;
                              }}
                              disabled={isOverWallet}
                              aria-label={`Add ${coinWord(value)}`}
                              className="mart-btn mart-coin-btn pressable"
                              onClick={() => handleAddCoin(value)}
                            >
                              {value}
                            </button>
                          );
                        })}
                      </div>

                      <div className="mart-counter" aria-hidden="true">
                        {state.paidCoins.length === 0 ? (
                          <span className="mart-counter-empty">
                            Tap coins above to place them on the counter
                          </span>
                        ) : (
                          state.paidCoins.map((value, idx) => (
                            <span
                              key={`${value}-${idx}`}
                              className="mart-counter-coin"
                            >
                              {value}
                            </span>
                          ))
                        )}
                      </div>

                      <p className="mart-paid-line tabular">
                        {`Handed over: ${coinWord(paidTotal)}`}
                      </p>

                      <div className="mart-pay-row">
                        <button
                          type="button"
                          disabled={state.paidCoins.length === 0}
                          className="mart-btn mart-ghost pressable"
                          onClick={() => dispatch({ type: 'UNDO_COIN' })}
                        >
                          <LuUndo2 aria-hidden="true" size={17} />
                          <span>Take Back Last Coin</span>
                        </button>

                        <button
                          type="button"
                          ref={payButtonRef}
                          className="mart-btn mart-opt pressable"
                          onClick={handlePay}
                        >
                          <LuCoins aria-hidden="true" size={18} />
                          <span>Pay Now</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {state.stage === 2 && (
                    <div className="mart-change-options">
                      {changeOptions.map((value) => {
                        const isTried =
                          state.disabledChangeValues.includes(value);
                        return (
                          <button
                            key={value}
                            type="button"
                            ref={(element) => {
                              changeButtonRefs.current[value] = element;
                            }}
                            disabled={isTried}
                            className={`mart-btn mart-opt mart-change-btn pressable${
                              isTried ? ' is-tried' : ''
                            }`}
                            onClick={() => handleSelectChange(value)}
                          >
                            <span className="mart-change-label">
                              {value === 0 ? 'No coins' : coinWord(value)}
                            </span>
                            {isTried && (
                              <span className="mart-tried-pill">
                                <LuLightbulb aria-hidden="true" size={14} />
                                <span>Try another</span>
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {feedbackCard}

                <div id="tour-game-controls" className="mart-controls">
                  <button
                    type="button"
                    className="mart-btn mart-ghost pressable"
                    onClick={handleRepeatInstruction}
                  >
                    <LuVolume2 aria-hidden="true" size={17} />
                    <span>Repeat Instruction</span>
                  </button>
                  <button
                    type="button"
                    className="mart-btn mart-ghost pressable"
                    onClick={handleReset}
                  >
                    <LuRotateCcw aria-hidden="true" size={17} />
                    <span>Try Again</span>
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div className="mart-done-emblem">
                  <CelebrationEmblemSvg />
                </div>

                <h2
                  id="mart-done-heading"
                  ref={doneHeadingRef}
                  tabIndex={-1}
                  className="mart-done-heading"
                >
                  <LuTrophy aria-hidden="true" size={24} />
                  <span>All done!</span>
                </h2>

                {feedbackCard}

                <p className="mart-final-pill tabular">
                  {`Final balance: ${coinWord(state.walletBalance)}`}
                </p>

                <h3 className="mart-tx-heading">Your transactions</h3>
                <ul className="mart-tx-list">
                  {state.transactions.map((transaction) => (
                    <li key={transaction.id} className="mart-tx-item">
                      <span>{transaction.label}</span>
                      <strong className="mart-tx-delta tabular">
                        {formatSignedDelta(transaction.delta)}
                      </strong>
                    </li>
                  ))}
                </ul>

                <div className="sg-done-actions">
                  {scenarios.length > 1 && (
                    <button
                      type="button"
                      className="mart-btn mart-opt pressable"
                      onClick={onNextScenario}
                    >
                      <span>Next Scenario</span>
                      <LuArrowRight aria-hidden="true" size={18} />
                    </button>
                  )}
                  <button
                    type="button"
                    className="mart-btn mart-ghost pressable"
                    onClick={handleReset}
                  >
                    <LuRotateCcw aria-hidden="true" size={18} />
                    <span>Try Again</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export interface MartTripGameProps {
  config?: MartTripConfig;
}

export function MartTripGame({ config }: MartTripGameProps) {
  const scenarios = useMemo(
    () => (config ? [config] : martTripScenarios),
    [config]
  );
  const [selectedId, setSelectedId] = useState(() => scenarios[0].id);
  const [completedIds, setCompletedIds] = useState<string[]>(loadCompletedIds);

  const activeScenario =
    scenarios.find((item) => item.id === selectedId) ?? scenarios[0];

  const handleScenarioComplete = useCallback((scenarioId: string) => {
    setCompletedIds((prev) => {
      if (prev.includes(scenarioId)) {
        return prev;
      }
      const next = [...prev, scenarioId];
      try {
        localStorage.setItem(COMPLETED_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors gracefully.
      }
      return next;
    });
  }, []);

  const handleSelectScenario = (scenarioId: string) => {
    if (scenarioId === activeScenario.id) {
      return;
    }
    const nextScenario = scenarios.find((item) => item.id === scenarioId);
    setSelectedId(scenarioId);
    if (nextScenario) {
      notifyModeChange(
        nextScenario.shortLabel,
        `Loaded ${nextScenario.shortLabel} with ${coinWord(nextScenario.startingBalance)}.`
      );
    }
  };

  const handleNextScenario = () => {
    const currentIndex = scenarios.findIndex(
      (item) => item.id === activeScenario.id
    );
    const nextIndex = (currentIndex + 1) % scenarios.length;
    handleSelectScenario(scenarios[nextIndex].id);
  };

  return (
    <MartTripSession
      key={activeScenario.id}
      config={activeScenario}
      scenarios={scenarios}
      completedIds={completedIds}
      onSelectScenario={handleSelectScenario}
      onScenarioComplete={handleScenarioComplete}
      onNextScenario={handleNextScenario}
    />
  );
}
