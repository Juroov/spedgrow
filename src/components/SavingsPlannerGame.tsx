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
  LuBookOpen,
  LuCheck,
  LuCircleCheck,
  LuClock,
  LuKeyboard,
  LuLeaf,
  LuLightbulb,
  LuPackage,
  LuPawPrint,
  LuPiggyBank,
  LuRecycle,
  LuRotateCcw,
  LuShirt,
  LuSparkles,
  LuSprout,
  LuTarget,
  LuTrophy,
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
  type SavingsGoalConfig,
  type SavingsTaskIconKey,
  savingsGoalConfigs,
} from '../savingsPlannerConfig';
import {
  type SavingsFeedbackKind,
  type SavingsPlannerState,
  createInitialSavingsState,
  createSavingsPlannerReducer,
} from '../savingsPlannerReducer';
import {
  CelebrationEmblemSvg,
  SavingsSproutSvg,
  SmilingCoinSvg,
} from './SpedGrowArtwork';
import './MartTripGame.css';
import './GameArcade.css';

const STORAGE_PREFIX = 'budding-life-savings-goal:v1:';
const COMPLETED_STORAGE_KEY = 'budding-life-savings-completed:v1';

const VALID_FEEDBACK_KINDS: readonly SavingsFeedbackKind[] = [
  'guidance',
  'success',
  'instruction',
];

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidPersistedState(
  value: unknown,
  config: SavingsGoalConfig
): value is SavingsPlannerState {
  if (!isPlainRecord(value)) {
    return false;
  }

  const {
    walletBalance,
    completedTaskIds,
    disabledBonusIds,
    bonusClaimed,
    transactions,
    isComplete,
    feedback,
  } = value;

  if (
    typeof walletBalance !== 'number' ||
    !Number.isFinite(walletBalance) ||
    walletBalance < 0
  ) {
    return false;
  }

  const validTaskIds = new Set(config.tasks.map((task) => task.id));
  if (!Array.isArray(completedTaskIds)) {
    return false;
  }
  for (const id of completedTaskIds) {
    if (typeof id !== 'string' || !validTaskIds.has(id)) {
      return false;
    }
  }

  const validBonusIds = new Set(config.bonusChoices.map((c) => c.id));
  if (!Array.isArray(disabledBonusIds)) {
    return false;
  }
  for (const id of disabledBonusIds) {
    if (typeof id !== 'string' || !validBonusIds.has(id)) {
      return false;
    }
  }

  if (typeof bonusClaimed !== 'boolean' || typeof isComplete !== 'boolean') {
    return false;
  }

  if (!Array.isArray(transactions) || transactions.length > config.tasks.length + 1) {
    return false;
  }
  for (const tx of transactions) {
    if (!isPlainRecord(tx)) {
      return false;
    }
    if (
      typeof tx.id !== 'string' ||
      typeof tx.label !== 'string' ||
      typeof tx.delta !== 'number' ||
      !Number.isFinite(tx.delta)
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
      !VALID_FEEDBACK_KINDS.includes(feedback.kind as SavingsFeedbackKind) ||
      typeof feedback.text !== 'string'
    ) {
      return false;
    }
  }

  return true;
}

function loadInitialState(config: SavingsGoalConfig): SavingsPlannerState {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${config.id}`);
    if (!raw) {
      return createInitialSavingsState(config);
    }
    const parsed: unknown = JSON.parse(raw);
    if (isValidPersistedState(parsed, config)) {
      return parsed;
    }
  } catch {
    return createInitialSavingsState(config);
  }
  return createInitialSavingsState(config);
}

function loadCompletedGoalIds(): string[] {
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

function renderTaskIcon(iconKey: SavingsTaskIconKey): ReactNode {
  switch (iconKey) {
    case 'book':
      return <LuBookOpen aria-hidden="true" size={18} />;
    case 'shirt':
      return <LuShirt aria-hidden="true" size={18} />;
    case 'recycle':
      return <LuRecycle aria-hidden="true" size={18} />;
    case 'leaf':
      return <LuLeaf aria-hidden="true" size={18} />;
    case 'paw':
      return <LuPawPrint aria-hidden="true" size={18} />;
    case 'package':
      return <LuPackage aria-hidden="true" size={18} />;
    case 'sparkles':
      return <LuSparkles aria-hidden="true" size={18} />;
    case 'utensils':
      return <LuUtensils aria-hidden="true" size={18} />;
    default: {
      const exhaustiveCheck: never = iconKey;
      return exhaustiveCheck;
    }
  }
}

interface SavingsSessionProps {
  config: SavingsGoalConfig;
  goals: readonly SavingsGoalConfig[];
  completedIds: readonly string[];
  onSelectGoal: (goalId: string) => void;
  onGoalComplete: (goalId: string) => void;
  onNextGoal: () => void;
}

function SavingsSession({
  config,
  goals,
  completedIds,
  onSelectGoal,
  onGoalComplete,
  onNextGoal,
}: SavingsSessionProps) {
  const reducer = useMemo(() => createSavingsPlannerReducer(config), [config]);
  const [state, dispatch] = useReducer(reducer, config, loadInitialState);
  const [resetSequence, setResetSequence] = useState(0);
  const [bumpActive, setBumpActive] = useState(false);

  const hasMountedRef = useRef(false);
  const prevStateRef = useRef(state);
  const prevResetSeqRef = useRef(resetSequence);

  const promptHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const doneHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const taskButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const bonusButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    try {
      localStorage.setItem(
        `${STORAGE_PREFIX}${config.id}`,
        JSON.stringify(state)
      );
    } catch {
      // Ignore storage errors gracefully.
    }
  }, [config.id, state]);

  useEffect(() => {
    if (state.isComplete) {
      onGoalComplete(config.id);
    }
  }, [config.id, onGoalComplete, state.isComplete]);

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
      promptHeadingRef.current?.focus();
      return;
    }

    if (state.isComplete && !prevState.isComplete) {
      doneHeadingRef.current?.focus();
      return;
    }

    if (state.completedTaskIds.length > prevState.completedTaskIds.length) {
      const nextTask = config.tasks.find(
        (task) => !state.completedTaskIds.includes(task.id)
      );
      if (nextTask) {
        taskButtonRefs.current[nextTask.id]?.focus();
      } else {
        const nextBonus = config.bonusChoices.find(
          (choice) => !state.disabledBonusIds.includes(choice.id)
        );
        if (nextBonus) {
          bonusButtonRefs.current[nextBonus.id]?.focus();
        }
      }
      return;
    }

    if (state.disabledBonusIds.length > prevState.disabledBonusIds.length) {
      const nextBonus = config.bonusChoices.find(
        (choice) => !state.disabledBonusIds.includes(choice.id)
      );
      if (nextBonus) {
        bonusButtonRefs.current[nextBonus.id]?.focus();
      }
    }
  }, [config, resetSequence, state]);

  const remaining = Math.max(0, config.goalAmount - state.walletBalance);
  const progressPercent = Math.min(
    100,
    Math.round((state.walletBalance / config.goalAmount) * 100)
  );

  const feedbackClassName = state.feedback
    ? `mart-feedback mart-feedback--${state.feedback.kind}`
    : 'mart-feedback mart-feedback--idle';

  const feedbackHeadingLabel =
    state.feedback?.kind === 'success'
      ? 'Sprout Growth'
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
          Complete helper routines or choose a saving plan above to grow your sprout.
        </p>
      )}
    </div>
  );

  const handleCompleteTask = (taskId: string) => {
    if (state.isComplete || state.completedTaskIds.includes(taskId)) {
      return;
    }
    const task = config.tasks.find((item) => item.id === taskId);
    if (!task) {
      return;
    }
    dispatch({ type: 'COMPLETE_TASK', taskId });
    const willReach = state.walletBalance + task.reward >= config.goalAmount;
    notifySmartChoice(
      willReach ? 'Goal reached!' : `+${task.reward} coins saved!`,
      willReach ? config.doneSummary : `${task.label} helped grow your sprout.`
    );
  };

  const handleSelectBonus = (choiceId: string) => {
    if (
      state.isComplete ||
      state.bonusClaimed ||
      state.disabledBonusIds.includes(choiceId)
    ) {
      return;
    }
    const choice = config.bonusChoices.find((item) => item.id === choiceId);
    if (!choice) {
      return;
    }
    dispatch({ type: 'SELECT_BONUS_CHOICE', choiceId });
    if (choice.isSmart) {
      const willReach =
        state.walletBalance + choice.coinDelta >= config.goalAmount;
      notifySmartChoice(
        willReach ? 'Goal reached!' : `+${choice.coinDelta} coins saved!`,
        willReach ? config.doneSummary : choice.feedback
      );
    } else {
      notifyGuidance('Try another saving plan', choice.feedback);
    }
  };

  const handleRepeatInstruction = () => {
    if (state.isComplete) {
      return;
    }
    dispatch({ type: 'REPEAT_INSTRUCTION' });
    notifyInstruction(
      'Goal reminder',
      `Reach ${config.goalAmount} coins (${remaining} more to go).`
    );
  };

  const handleReset = () => {
    setResetSequence((count) => count + 1);
    dispatch({ type: 'RESET' });
    notifyModeChange(
      `${config.shortLabel} reset`,
      `Your sprout is ready at ${coinWord(config.startingBalance)}.`
    );
  };

  return (
    <section className="mart-section" aria-labelledby="savings-game-title">
      <div className="mart-cover">
        <div className="mart-intro">
          <div>
            <span className="mart-kicker">
              <LuPiggyBank aria-hidden="true" />
              <span>Budding Life · Savings Sprout</span>
            </span>
            <h1 id="savings-game-title" className="mart-intro-title">
              {config.title}
            </h1>
            <p className="mart-intro-lede">{config.lede}</p>
          </div>

          <div
            id="tour-scenarios"
            className="sg-scenario-bar"
            role="group"
            aria-label="Choose a savings goal"
          >
            {goals.map((goal) => {
              const isSelected = goal.id === config.id;
              const isDone = completedIds.includes(goal.id);
              return (
                <button
                  key={goal.id}
                  type="button"
                  aria-pressed={isSelected}
                  className={`sg-scenario-pill pressable${
                    isSelected ? ' is-selected' : ''
                  }`}
                  onClick={() => onSelectGoal(goal.id)}
                >
                  <LuTarget aria-hidden="true" size={16} />
                  <span>{goal.shortLabel}</span>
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
              <span className="mart-sprout-label">Growing Coin Sprout</span>
              <p className="mart-sprout-note tabular">
                {`${state.walletBalance} / ${config.goalAmount} coins`}
              </p>
            </div>
          </div>

          <ul className="mart-facts">
            <li className="mart-fact-item">
              <span className="mart-fact-icon" aria-hidden="true">
                <LuClock aria-hidden="true" size={18} />
              </span>
              <span>
                <strong>Step-by-step progress</strong>
                Small everyday routines add up steadily toward big goals.
              </span>
            </li>
            <li className="mart-fact-item">
              <span className="mart-fact-icon" aria-hidden="true">
                <LuSprout aria-hidden="true" size={18} />
              </span>
              <span>
                <strong>Visual sprout growth</strong>
                Watch your coin sprout bloom taller with every helper task.
              </span>
            </li>
            <li className="mart-fact-item">
              <span className="mart-fact-icon" aria-hidden="true">
                <LuKeyboard aria-hidden="true" size={18} />
              </span>
              <span>
                <strong>Keyboard friendly</strong>
                Every routine and allowance choice works with Tab, Enter, or Space.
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
                      {`${state.completedTaskIds.length} of ${config.tasks.length} routines`}
                    </p>
                    <div className="mart-dots" aria-hidden="true">
                      {config.tasks.map((task) => (
                        <i
                          key={task.id}
                          className={`mart-dot${
                            state.completedTaskIds.includes(task.id)
                              ? ' is-on'
                              : ''
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </header>

                <h2
                  id="savings-prompt"
                  ref={promptHeadingRef}
                  tabIndex={-1}
                  className="mart-prompt"
                >
                  {`Grow your sprout to ${coinWord(config.goalAmount)}`}
                </h2>

                <div id="tour-game-work">
                  <div className="sg-goal-box">
                    <div className="sg-goal-head tabular">
                      <span>{`${state.walletBalance} of ${config.goalAmount} coins`}</span>
                      <span className="sg-goal-note">
                        {remaining === 0
                          ? 'Goal reached!'
                          : `${remaining} more to go!`}
                      </span>
                    </div>
                    <div
                      className="mart-meter"
                      role="progressbar"
                      aria-label="Savings goal progress"
                      aria-valuemin={0}
                      aria-valuemax={config.goalAmount}
                      aria-valuenow={Math.min(
                        config.goalAmount,
                        state.walletBalance
                      )}
                    >
                      <i
                        className="mart-meter-fill"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                  </div>

                  <div className="sg-task-list">
                    {config.tasks.map((task) => {
                      const isDone = state.completedTaskIds.includes(task.id);
                      return (
                        <button
                          key={task.id}
                          type="button"
                          ref={(el) => {
                            taskButtonRefs.current[task.id] = el;
                          }}
                          disabled={isDone}
                          className={`mart-btn sg-task-btn pressable${
                            isDone ? ' is-done' : ''
                          }`}
                          onClick={() => handleCompleteTask(task.id)}
                        >
                          <div className="sg-task-left">
                            <span className="sg-task-icon" aria-hidden="true">
                              {isDone ? (
                                <LuCheck aria-hidden="true" size={18} />
                              ) : (
                                renderTaskIcon(task.icon)
                              )}
                            </span>
                            <span className="sg-task-text">
                              <span className="sg-task-label">{task.label}</span>
                              <span className="sg-task-note">{task.note}</span>
                            </span>
                          </div>
                          <span className="sg-reward-pill tabular">
                            {isDone ? 'Saved' : `+${task.reward}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="sg-bonus-block">
                    <p className="sg-bonus-prompt">{config.bonusPrompt}</p>
                    <div className="sg-bonus-list">
                      {config.bonusChoices.map((choice) => {
                        const isTried = state.disabledBonusIds.includes(
                          choice.id
                        );
                        const isChosen = state.bonusClaimed && choice.isSmart;
                        const isDisabled = isTried || state.bonusClaimed;

                        return (
                          <button
                            key={choice.id}
                            type="button"
                            ref={(el) => {
                              bonusButtonRefs.current[choice.id] = el;
                            }}
                            disabled={isDisabled}
                            className={`mart-btn sg-bonus-btn pressable${
                              isTried ? ' is-tried' : ''
                            }${isChosen ? ' is-chosen' : ''}`}
                            onClick={() => handleSelectBonus(choice.id)}
                          >
                            <span className="sg-bonus-label">
                              {choice.label}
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
                          </button>
                        );
                      })}
                    </div>
                  </div>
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
                  id="savings-done-heading"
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

                <h3 className="mart-tx-heading">Savings history</h3>
                <ul className="mart-tx-list">
                  {state.transactions.map((transaction) => (
                    <li key={transaction.id} className="mart-tx-item">
                      <span>{transaction.label}</span>
                      <strong className="mart-tx-delta tabular">
                        {`+${transaction.delta}`}
                      </strong>
                    </li>
                  ))}
                </ul>

                <div className="sg-done-actions">
                  {goals.length > 1 && (
                    <button
                      type="button"
                      className="mart-btn mart-opt pressable"
                      onClick={onNextGoal}
                    >
                      <span>Next Goal</span>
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

export function SavingsPlannerGame() {
  const [selectedId, setSelectedId] = useState(
    () => savingsGoalConfigs[0].id
  );
  const [completedIds, setCompletedIds] = useState<string[]>(
    loadCompletedGoalIds
  );

  const activeGoal =
    savingsGoalConfigs.find((item) => item.id === selectedId) ??
    savingsGoalConfigs[0];

  const handleGoalComplete = useCallback((goalId: string) => {
    setCompletedIds((prev) => {
      if (prev.includes(goalId)) {
        return prev;
      }
      const next = [...prev, goalId];
      try {
        localStorage.setItem(COMPLETED_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors gracefully.
      }
      return next;
    });
  }, []);

  const handleSelectGoal = (goalId: string) => {
    if (goalId === activeGoal.id) {
      return;
    }
    const nextGoal = savingsGoalConfigs.find((item) => item.id === goalId);
    setSelectedId(goalId);
    if (nextGoal) {
      notifyModeChange(
        nextGoal.shortLabel,
        `Loaded ${nextGoal.shortLabel} (${nextGoal.goalAmount} coins target).`
      );
    }
  };

  const handleNextGoal = () => {
    const currentIndex = savingsGoalConfigs.findIndex(
      (item) => item.id === activeGoal.id
    );
    const nextIndex = (currentIndex + 1) % savingsGoalConfigs.length;
    handleSelectGoal(savingsGoalConfigs[nextIndex].id);
  };

  return (
    <SavingsSession
      key={activeGoal.id}
      config={activeGoal}
      goals={savingsGoalConfigs}
      completedIds={completedIds}
      onSelectGoal={handleSelectGoal}
      onGoalComplete={handleGoalComplete}
      onNextGoal={handleNextGoal}
    />
  );
}
