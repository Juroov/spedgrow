export type NeedsWantsCategory = 'need' | 'want';

export type NeedsWantsIconKey =
  | 'shirt'
  | 'sparkles'
  | 'water'
  | 'star'
  | 'bus'
  | 'keychain'
  | 'meal'
  | 'icecream'
  | 'umbrella'
  | 'sun'
  | 'heart'
  | 'candy';

export interface NeedsWantsItem {
  id: string;
  name: string;
  hint: string;
  category: NeedsWantsCategory;
  icon: NeedsWantsIconKey;
  guidanceText: string;
  successText: string;
}

export interface NeedsWantsPack {
  id: string;
  shortLabel: string;
  title: string;
  lede: string;
  startingBalance: number;
  rewardPerItem: number;
  items: NeedsWantsItem[];
}

export function validateNeedsWantsPack(pack: NeedsWantsPack): string[] {
  const problems: string[] = [];

  if (!pack.id.trim()) {
    problems.push('Pack id must be a non-empty string.');
  }

  if (!pack.shortLabel.trim()) {
    problems.push('Pack shortLabel must be a non-empty string.');
  }

  if (!pack.title.trim()) {
    problems.push('Pack title must be a non-empty string.');
  }

  if (!Number.isFinite(pack.startingBalance) || pack.startingBalance < 0) {
    problems.push('startingBalance must be a finite number >= 0.');
  }

  if (!Number.isFinite(pack.rewardPerItem) || pack.rewardPerItem <= 0) {
    problems.push('rewardPerItem must be > 0.');
  }

  if (pack.items.length < 2) {
    problems.push('Pack must contain at least 2 sorting items.');
  }

  const seenIds = new Set<string>();
  for (const item of pack.items) {
    if (!item.id.trim()) {
      problems.push('Every sorting item must have a non-empty id.');
    } else if (seenIds.has(item.id)) {
      problems.push(`Duplicate sorting item id "${item.id}".`);
    } else {
      seenIds.add(item.id);
    }

    if (!item.name.trim()) {
      problems.push(`Item "${item.id || '(unnamed)'}" must have a name.`);
    }

    if (!item.guidanceText.trim() || !item.successText.trim()) {
      problems.push(
        `Item "${item.id || '(unnamed)'}" must have guidance and success text.`
      );
    }
  }

  return problems;
}

export const needsWantsPacks: readonly NeedsWantsPack[] = [
  {
    id: 'school-home',
    shortLabel: 'School & Home',
    title: 'Needs vs. Wants',
    lede: 'Sort daily needs from fun extras.',
    startingBalance: 20,
    rewardPerItem: 5,
    items: [
      {
        id: 'nw-uniform',
        name: 'Clean school shirt',
        hint: 'Daily school wear',
        category: 'need',
        icon: 'shirt',
        guidanceText: 'You rely on a clean shirt for class. Try the other group.',
        successText: 'Smart sort! School clothes are a daily need.',
      },
      {
        id: 'nw-stickers',
        name: 'Glitter sticker book',
        hint: 'Fun stickers',
        category: 'want',
        icon: 'sparkles',
        guidanceText: 'Stickers are fun, not needed for class. Try the other group.',
        successText: 'Nice! Stickers are a fun extra want.',
      },
      {
        id: 'nw-water',
        name: 'Refillable water bottle',
        hint: 'Daily hydration',
        category: 'need',
        icon: 'water',
        guidanceText: 'Water keeps you healthy all day. Try the other group.',
        successText: 'Spot on! Drinking water is an everyday need.',
      },
      {
        id: 'nw-keychain',
        name: 'Sparkly bag keychain',
        hint: 'Bag charm',
        category: 'want',
        icon: 'keychain',
        guidanceText: 'Your bag works well without a charm. Try the other group.',
        successText: 'Great call! Bag charms are a cheerful want.',
      },
      {
        id: 'nw-bus',
        name: 'School bus fare',
        hint: 'Travel to class',
        category: 'need',
        icon: 'bus',
        guidanceText: 'Safe travel to school is a daily need. Try the other group.',
        successText: 'Well sorted! Bus fare is a practical need.',
      },
      {
        id: 'nw-candy',
        name: 'Rainbow lollipop',
        hint: 'Sweet treat',
        category: 'want',
        icon: 'candy',
        guidanceText: 'Candy is a treat rather than a need. Try the other group.',
        successText: 'Awesome! Treats are an optional want.',
      },
    ],
  },
  {
    id: 'family-outing',
    shortLabel: 'Family Outing',
    title: 'Weekend Outing',
    lede: 'Sort outing needs from fun extras.',
    startingBalance: 25,
    rewardPerItem: 5,
    items: [
      {
        id: 'fo-umbrella',
        name: 'Foldable umbrella',
        hint: 'Rain cover',
        category: 'need',
        icon: 'umbrella',
        guidanceText: 'Staying dry protects your health in rain. Try the other group.',
        successText: 'Smart sort! An umbrella keeps you safe and dry.',
      },
      {
        id: 'fo-icecream',
        name: 'Double-scoop ice cream',
        hint: 'Sweet dessert',
        category: 'want',
        icon: 'icecream',
        guidanceText: 'Ice cream is a sweet treat, not essential. Try the other group.',
        successText: 'Great thinking! Dessert is a fun extra want.',
      },
      {
        id: 'fo-meal',
        name: 'Warm rice & veggies',
        hint: 'Energy lunch',
        category: 'need',
        icon: 'meal',
        guidanceText: 'Nourishing food fuels your body all day. Try the other group.',
        successText: 'Right on! A nourishing meal is an everyday need.',
      },
      {
        id: 'fo-star',
        name: 'Light-up star wand',
        hint: 'Glowing toy',
        category: 'want',
        icon: 'star',
        guidanceText: 'Glowing toys are optional extras. Try the other group.',
        successText: 'Nice sort! Souvenir toys are a want.',
      },
      {
        id: 'fo-sun',
        name: 'Sunscreen lotion',
        hint: 'Sun care',
        category: 'need',
        icon: 'sun',
        guidanceText: 'Sunscreen protects your skin outdoors. Try the other group.',
        successText: 'Good eye! Sun care protects your health.',
      },
      {
        id: 'fo-plush',
        name: 'Mini souvenir plush',
        hint: 'Park keepsake',
        category: 'want',
        icon: 'heart',
        guidanceText: 'Plushies are cute keepsakes, not required. Try the other group.',
        successText: 'Well done! Keepsakes are an optional want.',
      },
    ],
  },
];
