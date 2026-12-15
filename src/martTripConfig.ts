export type MartItemIconKey =
  | 'notebook'
  | 'pencil'
  | 'stickers'
  | 'candy'
  | 'juice'
  | 'meal'
  | 'water'
  | 'apple'
  | 'icecream'
  | 'coffee'
  | 'transit'
  | 'umbrella'
  | 'keychain'
  | 'snack'
  | 'map'
  | 'piggy'
  | 'gift'
  | 'plush'
  | 'balloon'
  | 'ribbon';

export type MartScenarioIconKey = 'mart' | 'lunch' | 'transit' | 'savings';

export interface MartItem {
  id: string;
  name: string;
  price: number;
  icon: MartItemIconKey;
  isNeed: boolean;
}

export interface MartTripConfig {
  id: string;
  shortLabel: string;
  scenarioIcon: MartScenarioIconKey;
  title: string;
  lede: string;
  startingBalance: number;
  budget: number;
  needs: string[];
  listText: string;
  coins: number[];
  items: MartItem[];
  text: {
    missingNeeds: string;
    overBudget: (budget: number) => string;
    basketReady: (total: number) => string;
    shortPayment: (total: number) => string;
    walletCap: string;
    paidCounter: string;
    changeHint: (total: number, paid: number) => string;
    payLabel: string;
    changeLabel: string;
    doneSummary: string;
  };
  prompts: {
    basket: (listText: string, budget: number) => string;
    pay: (total: number) => string;
    change: (paid: number, total: number) => string;
  };
}

export function validateMartTripConfig(config: MartTripConfig): string[] {
  const problems: string[] = [];

  if (!config.id.trim()) {
    problems.push('Mart Trip scenario id must be a non-empty string.');
  }

  if (!config.shortLabel.trim()) {
    problems.push('Mart Trip shortLabel must be a non-empty string.');
  }

  if (!config.title.trim()) {
    problems.push('Mart Trip title must be a non-empty string.');
  }

  if (!Number.isFinite(config.startingBalance) || config.startingBalance < 0) {
    problems.push('startingBalance must be a finite number >= 0.');
  }

  if (!Number.isFinite(config.budget) || config.budget <= 0) {
    problems.push('budget must be a finite number > 0.');
  }

  if (config.coins.length < 1) {
    problems.push('Config must define at least one coin value.');
  } else {
    for (const coin of config.coins) {
      if (!Number.isFinite(coin) || !Number.isInteger(coin) || coin <= 0) {
        problems.push(`Coin value "${coin}" must be a positive integer.`);
      }
    }
  }

  if (config.items.length < 2) {
    problems.push('Config must define at least 2 shelf items.');
  }

  const seenIds = new Set<string>();
  const itemById = new Map<string, MartItem>();

  for (const item of config.items) {
    if (!item.id.trim()) {
      problems.push('Every shelf item must have a non-empty id.');
    } else if (seenIds.has(item.id)) {
      problems.push(`Duplicate shelf item id "${item.id}".`);
    } else {
      seenIds.add(item.id);
      itemById.set(item.id, item);
    }

    if (!item.name.trim()) {
      problems.push(
        `Item "${item.id || '(unnamed)'}" must have a non-empty name.`
      );
    }

    if (!Number.isFinite(item.price) || item.price <= 0) {
      problems.push(`Item "${item.id || '(unnamed)'}" price must be > 0.`);
    }
  }

  if (config.needs.length < 1) {
    problems.push('Config must specify at least one needed item.');
  } else {
    let needsSum = 0;
    for (const needId of config.needs) {
      const matched = itemById.get(needId);
      if (!matched) {
        problems.push(`Needed item "${needId}" does not exist in items.`);
      } else {
        needsSum += matched.price;
      }
    }
    if (needsSum > config.budget) {
      problems.push('Total price of needed items exceeds the budget.');
    }
  }

  return problems;
}

const SHARED_PROMPTS: MartTripConfig['prompts'] = {
  basket: (listText, budget) =>
    `Fill your basket with ${listText}. Stay within ${budget} coins.`,
  pay: (total) =>
    `Pay at the counter. Your total is ${total} coins. Tap coins to hand them over.`,
  change: (paid, total) =>
    `You handed over ${paid} coins for ${total} coins. How many coins come back?`,
};

const SHARED_TEXT: MartTripConfig['text'] = {
  missingNeeds: 'Check your list. What else do you need?',
  overBudget: (budget) =>
    `That is over your ${budget} coin budget. Put one item back.`,
  basketReady: (total) =>
    `Nice! Your basket fits the budget. The total is ${total} coins.`,
  shortPayment: (total) => `Add a few more coins to reach ${total}.`,
  walletCap: 'That is every coin in your wallet.',
  paidCounter: 'Thank you! Now check your change.',
  changeHint: (total, paid) =>
    `Count up from ${total} to ${paid}. How many coins is that?`,
  payLabel: 'Paid at the counter',
  changeLabel: 'Change back',
  doneSummary: 'Great! You shopped, paid, and checked your change.',
};

export const martTripScenarios: readonly MartTripConfig[] = [
  {
    id: 'school-mart',
    shortLabel: 'School Mart',
    scenarioIcon: 'mart',
    title: 'Smart Wallet Choice',
    lede: 'Take a Mart trip with your play-coin wallet. Shop for school supplies, pay at the counter, and check your change. Take all the time you need.',
    startingBalance: 50,
    budget: 20,
    needs: ['notebook', 'pencil'],
    listText: 'a notebook and a pencil',
    coins: [1, 5, 10, 20],
    items: [
      {
        id: 'notebook',
        name: 'Notebook',
        price: 12,
        icon: 'notebook',
        isNeed: true,
      },
      {
        id: 'pencil',
        name: 'Pencil',
        price: 3,
        icon: 'pencil',
        isNeed: true,
      },
      {
        id: 'stickers',
        name: 'Sticker pack',
        price: 15,
        icon: 'stickers',
        isNeed: false,
      },
      {
        id: 'candy',
        name: 'Candy bundle',
        price: 8,
        icon: 'candy',
        isNeed: false,
      },
      {
        id: 'juice',
        name: 'Juice box',
        price: 6,
        icon: 'juice',
        isNeed: false,
      },
    ],
    text: SHARED_TEXT,
    prompts: SHARED_PROMPTS,
  },
  {
    id: 'food-court',
    shortLabel: 'Food Court',
    scenarioIcon: 'lunch',
    title: 'Smart Wallet Choice — Food Court',
    lede: 'Practise choosing a balanced hawker meal and drink within your lunch budget, paying with coins, and counting change.',
    startingBalance: 45,
    budget: 18,
    needs: ['meal', 'water'],
    listText: 'a chicken rice meal and drinking water',
    coins: [1, 5, 10, 20],
    items: [
      {
        id: 'meal',
        name: 'Chicken rice',
        price: 9,
        icon: 'meal',
        isNeed: true,
      },
      {
        id: 'water',
        name: 'Drinking water',
        price: 3,
        icon: 'water',
        isNeed: true,
      },
      {
        id: 'apple',
        name: 'Apple slices',
        price: 4,
        icon: 'apple',
        isNeed: false,
      },
      {
        id: 'icecream',
        name: 'Ice cream cone',
        price: 10,
        icon: 'icecream',
        isNeed: false,
      },
      {
        id: 'tea',
        name: 'Sweet iced tea',
        price: 11,
        icon: 'coffee',
        isNeed: false,
      },
    ],
    text: SHARED_TEXT,
    prompts: SHARED_PROMPTS,
  },
  {
    id: 'transit-trip',
    shortLabel: 'MRT Commute',
    scenarioIcon: 'transit',
    title: 'Smart Wallet Choice — MRT Commute',
    lede: 'Get ready for a safe bus and MRT journey. Pick your travel essentials first, stay on budget, and check your counter change.',
    startingBalance: 50,
    budget: 20,
    needs: ['transit', 'umbrella'],
    listText: 'a transit card top-up and an umbrella',
    coins: [1, 5, 10, 20],
    items: [
      {
        id: 'transit',
        name: 'Transit top-up',
        price: 10,
        icon: 'transit',
        isNeed: true,
      },
      {
        id: 'umbrella',
        name: 'Pocket umbrella',
        price: 6,
        icon: 'umbrella',
        isNeed: true,
      },
      {
        id: 'keychain',
        name: 'Train keychain',
        price: 9,
        icon: 'keychain',
        isNeed: false,
      },
      {
        id: 'snack',
        name: 'Cracker pack',
        price: 7,
        icon: 'snack',
        isNeed: false,
      },
      {
        id: 'map',
        name: 'Station map',
        price: 4,
        icon: 'map',
        isNeed: false,
      },
    ],
    text: SHARED_TEXT,
    prompts: SHARED_PROMPTS,
  },
  {
    id: 'savings-gift',
    shortLabel: 'Savings Plan',
    scenarioIcon: 'savings',
    title: 'Smart Wallet Choice — Savings Plan',
    lede: 'Practise setting aside coins for your savings jar before picking a thoughtful card for a friend.',
    startingBalance: 60,
    budget: 25,
    needs: ['piggy', 'gift'],
    listText: 'a savings jar deposit and a birthday card',
    coins: [1, 5, 10, 20],
    items: [
      {
        id: 'piggy',
        name: 'Savings deposit',
        price: 15,
        icon: 'piggy',
        isNeed: true,
      },
      {
        id: 'gift',
        name: 'Birthday card',
        price: 5,
        icon: 'gift',
        isNeed: true,
      },
      {
        id: 'plush',
        name: 'Mini plushie',
        price: 16,
        icon: 'plush',
        isNeed: false,
      },
      {
        id: 'balloon',
        name: 'Party balloons',
        price: 9,
        icon: 'balloon',
        isNeed: false,
      },
      {
        id: 'ribbon',
        name: 'Gift ribbon',
        price: 4,
        icon: 'ribbon',
        isNeed: false,
      },
    ],
    text: SHARED_TEXT,
    prompts: SHARED_PROMPTS,
  },
];

export const martTripConfig: MartTripConfig = martTripScenarios[0];
