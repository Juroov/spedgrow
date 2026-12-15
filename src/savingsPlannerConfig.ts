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
    title: 'Savings Sprout Goal',
    lede: 'Complete everyday helper routines at home and make a smart allowance plan to grow your Savings Sprout all the way to 100 coins!',
    startingBalance: 30,
    goalAmount: 100,
    tasks: [
      {
        id: 'sg-pack-bag',
        label: 'Pack school bag for tomorrow',
        reward: 10,
        icon: 'book',
        note: 'Ready for a calm morning',
      },
      {
        id: 'sg-fold-clothes',
        label: 'Fold clean laundry neatly',
        reward: 15,
        icon: 'shirt',
        note: 'Everyday home helper',
      },
      {
        id: 'sg-recycle',
        label: 'Sort recycling bins',
        reward: 20,
        icon: 'recycle',
        note: 'Caring for our neighbourhood',
      },
      {
        id: 'sg-water-plants',
        label: 'Water balcony plants',
        reward: 15,
        icon: 'leaf',
        note: 'Growing habits daily',
      },
      {
        id: 'sg-wipe-table',
        label: 'Clear and wipe dining table',
        reward: 15,
        icon: 'utensils',
        note: 'Helping after dinner',
      },
    ],
    bonusPrompt: 'You received 30 coins of weekly allowance. What helps your sprout reach 100?',
    bonusChoices: [
      {
        id: 'sg-bonus-save',
        label: 'Put 20 coins in your sprout jar, keep 10 to spend',
        coinDelta: 20,
        isSmart: true,
        feedback:
          'Awesome saving habit! Setting aside part of your allowance grows your goal steadily.',
      },
      {
        id: 'sg-bonus-spend',
        label: 'Spend all 30 coins on snacks right now',
        coinDelta: 0,
        isSmart: false,
        feedback:
          'Snacks disappear quickly and leave nothing for your 100-coin goal. Try saving part of your allowance.',
      },
    ],
    doneSummary: 'Hooray! Your Savings Sprout bloomed to 100 coins!',
  },
  {
    id: 'art-kit-80',
    shortLabel: 'Art Kit (80)',
    title: 'Savings Sprout — Art Kit Goal',
    lede: 'Practise steady saving toward an 80-coin sketchbook & colour-pencil kit through helpful routines and smart saving choices.',
    startingBalance: 20,
    goalAmount: 80,
    tasks: [
      {
        id: 'ak-feed-pet',
        label: 'Refill water bowl & tidy corner',
        reward: 10,
        icon: 'paw',
        note: 'Kind daily care',
      },
      {
        id: 'ak-sort-toys',
        label: 'Put craft supplies back in box',
        reward: 15,
        icon: 'package',
        note: 'Organised study space',
      },
      {
        id: 'ak-sweep',
        label: 'Sweep the study mat',
        reward: 15,
        icon: 'sparkles',
        note: 'Fresh space to learn',
      },
      {
        id: 'ak-dishes',
        label: 'Put washed cups away',
        reward: 10,
        icon: 'utensils',
        note: 'Kitchen teamwork',
      },
      {
        id: 'ak-read',
        label: 'Read a story with family',
        reward: 15,
        icon: 'book',
        note: 'Calm evening routine',
      },
    ],
    bonusPrompt: 'Grandma gifted you 20 coins! What keeps your Art Kit plan on track?',
    bonusChoices: [
      {
        id: 'ak-bonus-save',
        label: 'Save 15 coins for the art kit, enjoy 5 for a small treat',
        coinDelta: 15,
        isSmart: true,
        feedback:
          'Balanced plan! Saving most of a gift while enjoying a little lets your goal grow.',
      },
      {
        id: 'ak-bonus-spend',
        label: 'Spend all 20 coins at the arcade today',
        coinDelta: 0,
        isSmart: false,
        feedback:
          'Spending the whole gift leaves your art kit jar empty. Try keeping most of it toward your goal.',
      },
    ],
    doneSummary: 'Wonderful! You saved enough for your Art Kit goal!',
  },
];
