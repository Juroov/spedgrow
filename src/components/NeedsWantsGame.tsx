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
  LuArrowRight,
  LuBus,
  LuCandy,
  LuCircleCheck,
  LuClock,
  LuHeart,
  LuIceCreamCone,
  LuKeyboard,
  LuLayers,
  LuLightbulb,
  LuRotateCcw,
  LuScale,
  LuShirt,
  LuSparkles,
  LuStar,
  LuSun,
  LuTag,
  LuTrophy,
  LuUmbrella,
  LuUtensils,
  LuDroplets,
  LuVolume2,
} from 'react-icons/lu';
import {
  notifyGuidance,
  notifyInstruction,
  notifyModeChange,
  notifySmartChoice,
} from '../lib/toast';
import {
  type NeedsWantsCategory,
  type NeedsWantsIconKey,
  type NeedsWantsPack,
  needsWantsPacks,
} from '../needsWantsConfig';
import {
  type NeedsWantsFeedbackKind,
  type NeedsWantsPhase,
  type NeedsWantsState,
  createInitialNeedsWantsState,
  createNeedsWantsReducer,
} from '../needsWantsReducer';
import {
  CelebrationEmblemSvg,
  SavingsSproutSvg,
  SmilingCoinSvg,
} from './SpedGrowArtwork';
import './MartTripGame.css';
import './GameArcade.css';

const STORAGE_PREFIX = 'budding-life-needs-wants:v1:';
const COMPLETED_STORAGE_KEY = 'budding-life-needs-completed:v1';

const VALID_PHASES: readonly NeedsWantsPhase[] = [
  'sorting',
  'itemComplete',
  'complete',
];
const VALID_FEEDBACK_KINDS: readonly NeedsWantsFeedbackKind[] = [
  'guidance',
  'success',
  'instruction',
];
const VALID_CATEGORIES: readonly NeedsWantsCategory[] = ['need', 'want'];

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidPersistedState(
  value: unknown,
  pack: NeedsWantsPack
): value is NeedsWantsState {
  if (!isPlainRecord(value)) {
    return false;
  }

  const {
    itemIndex,
    walletBalance,
    disabledCategories,
    transactions,
    phase,
    feedback,
  } = value;

  if (
    typeof itemIndex !== 'number' ||
    !Number.isInteger(itemIndex) ||
    itemIndex < 0 ||
    itemIndex >= pack.items.length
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

  if (!Array.isArray(disabledCategories)) {
    return false;
  }
  for (const cat of disabledCategories) {
    if (
      typeof cat !== 'string' ||
      !VALID_CATEGORIES.includes(cat as NeedsWantsCategory)
    ) {
      return false;
    }
  }

  if (!Array.isArray(transactions) || transactions.length > pack.items.length) {
    return false;
  }
  for (const tx of transactions) {
    if (!isPlainRecord(tx)) {
      return false;
    }
    if (
      typeof tx.id !== 'string' ||
      typeof tx.label !== 'string' ||
      typeof tx.category !== 'string' ||
      !VALID_CATEGORIES.includes(tx.category as NeedsWantsCategory) ||
      typeof tx.delta !== 'number' ||
      !Number.isFinite(tx.delta)
    ) {
      return false;
    }
  }

  if (
    typeof phase !== 'string' ||
    !VALID_PHASES.includes(phase as NeedsWantsPhase)
  ) {
    return false;
  }

  if (feedback !== null) {
    if (!isPlainRecord(feedback)) {
      return false;
    }
    if (
      typeof feedback.kind !== 'string' ||
      !VALID_FEEDBACK_KINDS.includes(feedback.kind as NeedsWantsFeedbackKind) ||
      typeof feedback.text !== 'string'
    ) {
      return false;
    }
  }

  return true;
}

function loadInitialState(pack: NeedsWantsPack): NeedsWantsState {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${pack.id}`);
    if (!raw) {
      return createInitialNeedsWantsState(pack);
    }
    const parsed: unknown = JSON.parse(raw);
    if (isValidPersistedState(parsed, pack)) {
      return parsed;
    }
  } catch {
    return createInitialNeedsWantsState(pack);
  }
  return createInitialNeedsWantsState(pack);
}

function loadCompletedPackIds(): string[] {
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

function renderItemIcon(iconKey: NeedsWantsIconKey): ReactNode {
  switch (iconKey) {
    case 'shirt':
      return <LuShirt aria-hidden="true" size={24} />;
    case 'sparkles':
      return <LuSparkles aria-hidden="true" size={24} />;
    case 'water':
      return <LuDroplets aria-hidden="true" size={24} />;
    case 'star':
      return <LuStar aria-hidden="true" size={24} />;
    case 'bus':
      return <LuBus aria-hidden="true" size={24} />;
    case 'keychain':
      return <LuTag aria-hidden="true" size={24} />;
    case 'meal':
      return <LuUtensils aria-hidden="true" size={24} />;
    case 'icecream':
      return <LuIceCreamCone aria-hidden="true" size={24} />;
    case 'umbrella':
      return <LuUmbrella aria-hidden="true" size={24} />;
    case 'sun':
      return <LuSun aria-hidden="true" size={24} />;
    case 'heart':
      return <LuHeart aria-hidden="true" size={24} />;
    case 'candy':
      return <LuCandy aria-hidden="true" size={24} />;
    default: {
      const exhaustiveCheck: never = iconKey;
      return exhaustiveCheck;
    }
  }
}

interface NeedsWantsSessionProps {
  pack: NeedsWantsPack;
  packs: readonly NeedsWantsPack[];
  completedIds: readonly string[];
  onSelectPack: (packId: string) => void;
  onPackComplete: (packId: string) => void;
  onNextPack: () => void;
}

function NeedsWantsSession({
  pack,
  packs,
  completedIds,
  onSelectPack,
  onPackComplete,
  onNextPack,
}: NeedsWantsSessionProps) {
  const reducer = useMemo(() => createNeedsWantsReducer(pack), [pack]);
  const [state, dispatch] = useReducer(reducer, pack, loadInitialState);
  const [resetSequence, setResetSequence] = useState(0);
  const [bumpActive, setBumpActive] = useState(false);

  const hasMountedRef = useRef(false);
  const prevStateRef = useRef(state);
  const prevResetSeqRef = useRef(resetSequence);

  const promptHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const doneHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const nextButtonRef = useRef<HTMLButtonElement | null>(null);
  const needButtonRef = useRef<HTMLButtonElement | null>(null);
  const wantButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(`${STORAGE_PREFIX}${pack.id}`, JSON.stringify(state));
    } catch {
      // Ignore storage errors gracefully.
    }
  }, [pack.id, state]);

  useEffect(() => {
    if (state.phase === 'complete') {
      onPackComplete(pack.id);
    }
  }, [onPackComplete, pack.id, state.phase]);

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

    if (balanceChanged && state.phase !== 'complete') {
      setBumpActive(true);
    }

    if (resetTriggered) {
      promptHeadingRef.current?.focus();
      return;
    }

    if (state.phase === 'complete' && prevState.phase !== 'complete') {
      doneHeadingRef.current?.focus();
      return;
    }

    if (state.phase === 'itemComplete' && prevState.phase !== 'itemComplete') {
      nextButtonRef.current?.focus();
      return;
    }

    if (state.phase === 'sorting' && state.itemIndex !== prevState.itemIndex) {
      promptHeadingRef.current?.focus();
      return;
    }

    if (
      state.phase === 'sorting' &&
      state.disabledCategories.length > prevState.disabledCategories.length
    ) {
      if (!state.disabledCategories.includes('need')) {
        needButtonRef.current?.focus();
      } else if (!state.disabledCategories.includes('want')) {
        wantButtonRef.current?.focus();
      }
    }
  }, [resetSequence, state]);

  const currentItem = pack.items[state.itemIndex];
  const totalItems = pack.items.length;
  const isLastItem = state.itemIndex >= totalItems - 1;

  const feedbackClassName = state.feedback
    ? `mart-feedback mart-feedback--${state.feedback.kind}`
    : 'mart-feedback mart-feedback--idle';

  const feedbackHeadingLabel =
    state.feedback?.kind === 'success'
      ? 'Smart Sort'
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
          Choose Need or Want above — calm explanations appear right here.
        </p>
      )}
    </div>
  );

  const handleSelectCategory = (category: NeedsWantsCategory) => {
    if (
      state.phase !== 'sorting' ||
      !currentItem ||
      state.disabledCategories.includes(category)
    ) {
      return;
    }
    dispatch({ type: 'SELECT_CATEGORY', category });
    if (category === currentItem.category) {
      notifySmartChoice(
        `+${pack.rewardPerItem} coins!`,
        currentItem.successText
      );
    } else {
      notifyGuidance('Try the other group', currentItem.guidanceText);
    }
  };

  const handleRepeatInstruction = () => {
    if (state.phase !== 'sorting' || !currentItem) {
      return;
    }
    dispatch({ type: 'REPEAT_INSTRUCTION' });
    notifyInstruction(
      'Instruction repeated',
      `Is "${currentItem.name}" a Need or a Want?`
    );
  };

  const handleReset = () => {
    setResetSequence((count) => count + 1);
    dispatch({ type: 'RESET' });
    notifyModeChange(
      `${pack.shortLabel} reset`,
      'Your sorting cards and play wallet are ready again.'
    );
  };

  return (
    <section className="mart-section" aria-labelledby="needs-game-title">
      <div className="mart-cover">
        <div className="mart-intro">
          <div>
            <span className="mart-kicker">
              <LuScale aria-hidden="true" />
              <span>Budding Life · Needs vs. Wants</span>
            </span>
            <h1 id="needs-game-title" className="mart-intro-title">
              {pack.title}
            </h1>
            <p className="mart-intro-lede">{pack.lede}</p>
          </div>

          <div
            id="tour-scenarios"
            className="sg-scenario-bar"
            role="group"
            aria-label="Choose a sorting pack"
          >
            {packs.map((entry) => {
              const isSelected = entry.id === pack.id;
              const isDone = completedIds.includes(entry.id);
              return (
                <button
                  key={entry.id}
                  type="button"
                  aria-pressed={isSelected}
                  className={`sg-scenario-pill pressable${
                    isSelected ? ' is-selected' : ''
                  }`}
                  onClick={() => onSelectPack(entry.id)}
                >
                  <LuLayers aria-hidden="true" size={16} />
                  <span>{entry.shortLabel}</span>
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
              startingBalance={pack.startingBalance}
              isComplete={state.phase === 'complete'}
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
                <strong>Calm pace</strong>
                Sort one clear everyday item at a time without countdowns.
              </span>
            </li>
            <li className="mart-fact-item">
              <span className="mart-fact-icon" aria-hidden="true">
                <LuCircleCheck aria-hidden="true" size={18} />
              </span>
              <span>
                <strong>Reasoning over guessing</strong>
                Helpful hints explain why something is a need or a want.
              </span>
            </li>
            <li className="mart-fact-item">
              <span className="mart-fact-icon" aria-hidden="true">
                <LuKeyboard aria-hidden="true" size={18} />
              </span>
              <span>
                <strong>Keyboard friendly</strong>
                Tab, Enter, and Space move focus smoothly across every step.
              </span>
            </li>
          </ul>
        </div>

        <div className="mart-stage">
          <div className="mart-card">
            {state.phase !== 'complete' && currentItem ? (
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
                      {`Item ${state.itemIndex + 1} of ${totalItems}`}
                    </p>
                    <div className="mart-dots" aria-hidden="true">
                      {pack.items.map((entry, idx) => (
                        <i
                          key={entry.id}
                          className={`mart-dot${
                            idx <= state.itemIndex ? ' is-on' : ''
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </header>

                <h2
                  id="needs-prompt"
                  ref={promptHeadingRef}
                  tabIndex={-1}
                  className="mart-prompt"
                >
                  Is this item a Need or a Want?
                </h2>

                <div id="tour-game-work">
                  <div className="nw-item-card">
                    <span className="nw-item-icon" aria-hidden="true">
                      {renderItemIcon(currentItem.icon)}
                    </span>
                    <div className="nw-item-meta">
                      <p className="nw-item-name">{currentItem.name}</p>
                      <p className="nw-item-hint">{currentItem.hint}</p>
                    </div>
                  </div>

                  <div className="nw-category-grid">
                    {(
                      [
                        {
                          category: 'need',
                          title: 'Need',
                          sub: 'Helps daily health or school',
                        },
                        {
                          category: 'want',
                          title: 'Want',
                          sub: 'Fun extra for after needs',
                        },
                      ] as const
                    ).map((choice) => {
                      const isTried = state.disabledCategories.includes(
                        choice.category
                      );
                      const isChosen =
                        state.phase === 'itemComplete' &&
                        currentItem.category === choice.category;
                      const isDisabled = isTried || state.phase !== 'sorting';

                      return (
                        <button
                          key={choice.category}
                          type="button"
                          ref={
                            choice.category === 'need'
                              ? needButtonRef
                              : wantButtonRef
                          }
                          disabled={isDisabled}
                          className={`mart-btn nw-category-btn pressable${
                            isTried ? ' is-tried' : ''
                          }${isChosen ? ' is-chosen' : ''}`}
                          onClick={() => handleSelectCategory(choice.category)}
                        >
                          <div className="nw-category-top">
                            <span className="nw-category-title">
                              {choice.title}
                            </span>
                            {isTried && (
                              <span className="mart-tried-pill">
                                <LuLightbulb aria-hidden="true" size={14} />
                                <span>Try another</span>
                              </span>
                            )}
                            {isChosen && (
                              <LuCircleCheck aria-hidden="true" size={18} />
                            )}
                          </div>
                          <span className="nw-category-sub">{choice.sub}</span>
                        </button>
                      );
                    })}
                  </div>

                  {state.phase === 'itemComplete' && (
                    <button
                      type="button"
                      ref={nextButtonRef}
                      className="mart-btn mart-opt nw-next-btn pressable"
                      onClick={() => dispatch({ type: 'NEXT_ITEM' })}
                    >
                      <span>{isLastItem ? 'See Results' : 'Next Item'}</span>
                      <LuArrowRight aria-hidden="true" size={18} />
                    </button>
                  )}
                </div>

                {feedbackCard}

                <div id="tour-game-controls" className="mart-controls">
                  <button
                    type="button"
                    disabled={state.phase !== 'sorting'}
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
                  id="needs-done-heading"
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

                <h3 className="mart-tx-heading">Sorted items</h3>
                <ul className="mart-tx-list">
                  {state.transactions.map((transaction) => (
                    <li key={transaction.id} className="mart-tx-item">
                      <span>{`${transaction.label} (${transaction.category})`}</span>
                      <strong className="mart-tx-delta tabular">
                        {`+${transaction.delta}`}
                      </strong>
                    </li>
                  ))}
                </ul>

                <div className="sg-done-actions">
                  {packs.length > 1 && (
                    <button
                      type="button"
                      className="mart-btn mart-opt pressable"
                      onClick={onNextPack}
                    >
                      <span>Next Pack</span>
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

export function NeedsWantsGame() {
  const [selectedId, setSelectedId] = useState(() => needsWantsPacks[0].id);
  const [completedIds, setCompletedIds] = useState<string[]>(
    loadCompletedPackIds
  );

  const activePack =
    needsWantsPacks.find((item) => item.id === selectedId) ??
    needsWantsPacks[0];

  const handlePackComplete = useCallback((packId: string) => {
    setCompletedIds((prev) => {
      if (prev.includes(packId)) {
        return prev;
      }
      const next = [...prev, packId];
      try {
        localStorage.setItem(COMPLETED_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors gracefully.
      }
      return next;
    });
  }, []);

  const handleSelectPack = (packId: string) => {
    if (packId === activePack.id) {
      return;
    }
    const nextPack = needsWantsPacks.find((item) => item.id === packId);
    setSelectedId(packId);
    if (nextPack) {
      notifyModeChange(
        nextPack.shortLabel,
        `Loaded ${nextPack.shortLabel} sorting pack.`
      );
    }
  };

  const handleNextPack = () => {
    const currentIndex = needsWantsPacks.findIndex(
      (item) => item.id === activePack.id
    );
    const nextIndex = (currentIndex + 1) % needsWantsPacks.length;
    handleSelectPack(needsWantsPacks[nextIndex].id);
  };

  return (
    <NeedsWantsSession
      key={activePack.id}
      pack={activePack}
      packs={needsWantsPacks}
      completedIds={completedIds}
      onSelectPack={handleSelectPack}
      onPackComplete={handlePackComplete}
      onNextPack={handleNextPack}
    />
  );
}
