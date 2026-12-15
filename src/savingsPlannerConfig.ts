export type SavingsTaskIconKey =
  | 'book'
  | 'shirt'
  | 'recycle'
  | 'leaf'
  | 'paw'
  | 'package'
  | 'sparkles'
  | 'utensils';

export interface SavingsTask {
  id: string;
  label: string;
  reward: number;
  icon: SavingsTaskIconKey;
  note: string;
}

export interface SavingsBonusChoice {
  id: string;
  label: string;
  coinDelta: number;
  isSmart: boolean;
  feedback: string;
}

export interface SavingsGoalConfig {
  id: string;
  shortLabel: string;
  title: string;
  lede: string;
  startingBalance: number;
  goalAmount: number;
  tasks: SavingsTask[];
  bonusPrompt: string;
  bonusChoices: SavingsBonusChoice[];
  doneSummary: string;
}

export function validateSavingsGoalConfig(config: SavingsGoalConfig): string[] {
  const problems: string[] = [];

  if (!config.id.trim()) {
    problems.push('Savings goal id must be non-empty.');
  }

  if (!config.shortLabel.trim()) {
    problems.push('Savings goal shortLabel must be non-empty.');
  }

  if (!config.title.trim()) {
    problems.push('Savings goal title must be non-empty.');
  }

  if (!Number.isFinite(config.startingBalance) || config.startingBalance < 0) {
    problems.push('startingBalance must be >= 0.');
  }

  if (
    !Number.isFinite(config.goalAmount) ||
    config.goalAmount <= config.startingBalance
  ) {
    problems.push('goalAmount must be greater than startingBalance.');
  }

  if (config.tasks.length < 2) {
    problems.push('Savings goal must include at least 2 helper tasks.');
  }

  const seenTaskIds = new Set<string>();
  let totalTaskCoins = 0;

  for (const task of config.tasks) {
    if (!task.id.trim()) {
      problems.push('Every task must have a non-empty id.');
    } else if (seenTaskIds.has(task.id)) {
      problems.push(`Duplicate task id "${task.id}".`);
    } else {
      seenTaskIds.add(task.id);
    }

    if (!task.label.trim()) {
      problems.push(`Task "${task.id || '(unnamed)'}" must have a label.`);
    }

    if (!Number.isFinite(task.reward) || task.reward <= 0) {
      problems.push(`Task "${task.id || '(unnamed)'}" reward must be > 0.`);
    } else {
      totalTaskCoins += task.reward;
    }
  }

  if (config.bonusChoices.length < 2) {
    problems.push('Savings goal must include at least 2 bonus choices.');
  }

  const seenBonusIds = new Set<string>();
  let smartBonusCoins = 0;
  let smartCount = 0;

  for (const choice of config.bonusChoices) {
    if (!choice.id.trim()) {
      problems.push('Every bonus choice must have a non-empty id.');
    } else if (seenBonusIds.has(choice.id)) {
      problems.push(`Duplicate bonus choice id "${choice.id}".`);
    } else {
      seenBonusIds.add(choice.id);
    }

    if (!choice.label.trim() || !choice.feedback.trim()) {
      problems.push(
        `Bonus choice "${choice.id || '(unnamed)'}" needs label and feedback.`
      );
    }

    if (choice.isSmart) {
      smartCount += 1;
      smartBonusCoins += Math.max(0, choice.coinDelta);
    }
  }

  if (smartCount < 1) {
    problems.push('Savings goal must define at least 1 smart bonus choice.');
  }

  if (
    config.startingBalance + totalTaskCoins + smartBonusCoins <
    config.goalAmount
  ) {
    problems.push('Tasks and smart bonus cannot reach the goalAmount.');
  }

  return problems;
}

export const savingsGoalConfigs: readonly SavingsGoalConfig[] = [
  {
    id: 'first-100',
    shortLabel: 'My First 100',
    title: 'Savings Sprout',
    lede: 'Finish tasks and grow to 100 coins.',
    startingBalance: 30,
    goalAmount: 100,
    tasks: [
      {
        id: 'sg-pack-bag',
        label: 'Pack school bag',
        reward: 10,
        icon: 'book',
        note: 'Ready for class',
      },
      {
        id: 'sg-fold-clothes',
        label: 'Fold laundry',
        reward: 15,
        icon: 'shirt',
        note: 'Home helper',
      },
      {
        id: 'sg-recycle',
        label: 'Sort recycling',
        reward: 20,
        icon: 'recycle',
        note: 'Clean bins',
      },
      {
        id: 'sg-water-plants',
        label: 'Water plants',
        reward: 15,
        icon: 'leaf',
        note: 'Daily care',
      },
      {
        id: 'sg-wipe-table',
        label: 'Wipe table',
        reward: 15,
        icon: 'utensils',
        note: 'After dinner',
      },
    ],
    bonusPrompt: 'Weekly allowance: 30 coins. Your plan?',
    bonusChoices: [
      {
        id: 'sg-bonus-save',
        label: 'Save 20 coins, keep 10 to spend',
        coinDelta: 20,
        isSmart: true,
        feedback: 'Awesome! Saving part of your allowance grows your goal.',
      },
      {
        id: 'sg-bonus-spend',
        label: 'Spend all 30 coins on snacks now',
        coinDelta: 0,
        isSmart: false,
        feedback: 'Try saving part of your allowance for the 100-coin goal.',
      },
    ],
    doneSummary: 'Hooray! Savings Sprout reached 100 coins!',
  },
  {
    id: 'art-kit-80',
    shortLabel: 'Art Kit (80)',
    title: 'Art Kit Goal',
    lede: 'Save up 80 coins for art supplies.',
    startingBalance: 20,
    goalAmount: 80,
    tasks: [
      {
        id: 'ak-feed-pet',
        label: 'Refill pet bowl',
        reward: 10,
        icon: 'paw',
        note: 'Pet care',
      },
      {
        id: 'ak-sort-toys',
        label: 'Box up crafts',
        reward: 15,
        icon: 'package',
        note: 'Tidy desk',
      },
      {
        id: 'ak-sweep',
        label: 'Sweep study mat',
        reward: 15,
        icon: 'sparkles',
        note: 'Clean space',
      },
      {
        id: 'ak-dishes',
        label: 'Put cups away',
        reward: 10,
        icon: 'utensils',
        note: 'Kitchen help',
      },
      {
        id: 'ak-read',
        label: 'Read with family',
        reward: 15,
        icon: 'book',
        note: 'Evening habit',
      },
    ],
    bonusPrompt: 'Grandma gifted 20 coins! What next?',
    bonusChoices: [
      {
        id: 'ak-bonus-save',
        label: 'Save 15 coins, spend 5 for a treat',
        coinDelta: 15,
        isSmart: true,
        feedback: 'Balanced plan! Saving most of a gift builds your goal.',
      },
      {
        id: 'ak-bonus-spend',
        label: 'Spend all 20 coins right away',
        coinDelta: 0,
        isSmart: false,
        feedback: 'Try keeping most of the gift for your art kit goal.',
      },
    ],
    doneSummary: 'Saved enough for your Art Kit goal!',
  },
];
