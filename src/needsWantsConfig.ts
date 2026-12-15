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
    title: 'Needs vs. Wants Sorter',
    lede: 'Sort everyday items into Needs (things you use to stay well and ready for school) or Wants (fun extras). Earn 5 coins for each smart sort.',
    startingBalance: 20,
    rewardPerItem: 5,
    items: [
      {
        id: 'nw-uniform',
        name: 'Clean school shirt',
        hint: 'Worn every day for class',
        category: 'need',
        icon: 'shirt',
        guidanceText:
          'Think about daily school routines: you rely on a clean shirt for class. Try the other group.',
        successText:
          'Smart sort! Everyday school clothes are a helpful need.',
      },
      {
        id: 'nw-stickers',
        name: 'Glitter sticker book',
        hint: 'Fun to collect with friends',
        category: 'want',
        icon: 'sparkles',
        guidanceText:
          'Stickers are joyful to collect, yet you can get through school without them. Try the other group.',
        successText:
          'Nice thinking! Stickers are a fun want for after your needs are met.',
      },
      {
        id: 'nw-water',
        name: 'Refillable water bottle',
        hint: 'Keeps you hydrated all day',
        category: 'need',
        icon: 'water',
        guidanceText:
          'Staying hydrated keeps you healthy and focused at school. Try the other group.',
        successText:
          'Spot on! Drinking water throughout the day is an essential need.',
      },
      {
        id: 'nw-keychain',
        name: 'Sparkly bag keychain',
        hint: 'Cute decoration for your backpack',
        category: 'want',
        icon: 'keychain',
        guidanceText:
          'Your backpack works great even without a decoration. Try the other group.',
        successText:
          'Great call! Backpack charms are a cheerful want.',
      },
      {
        id: 'nw-bus',
        name: 'School bus fare',
        hint: 'Helps you travel safely to class',
        category: 'need',
        icon: 'bus',
        guidanceText:
          'Getting to and from school safely is part of your daily routine. Try the other group.',
        successText:
          'Well sorted! Travel fare to get to school is a practical need.',
      },
      {
        id: 'nw-candy',
        name: 'Rainbow lollipop',
        hint: 'Sweet snack treat for later',
        category: 'want',
        icon: 'candy',
        guidanceText:
          'A sweet treat is nice once in a while, not something your day depends on. Try the other group.',
        successText:
          'Awesome! Treats are a want you can plan for after essentials.',
      },
    ],
  },
  {
    id: 'family-outing',
    shortLabel: 'Family Outing',
    title: 'Needs vs. Wants — Weekend Outing',
    lede: 'Plan a calm family day out in Singapore. Decide which items are everyday needs and which are optional extras.',
    startingBalance: 25,
    rewardPerItem: 5,
    items: [
      {
        id: 'fo-umbrella',
        name: 'Foldable umbrella',
        hint: 'Keeps you dry in sudden rain',
        category: 'need',
        icon: 'umbrella',
        guidanceText:
          'Sudden tropical showers happen often, so staying dry protects your health. Try the other group.',
        successText:
          'Smart sort! An umbrella keeps you safe and dry when weather shifts.',
      },
      {
        id: 'fo-icecream',
        name: 'Double-scoop ice cream',
        hint: 'Cool dessert after lunch',
        category: 'want',
        icon: 'icecream',
        guidanceText:
          'Dessert is a yummy bonus after a meal rather than an essential. Try the other group.',
        successText:
          'Great thinking! Ice cream is a fun treat when your budget has room.',
      },
      {
        id: 'fo-meal',
        name: 'Warm rice & veggies',
        hint: 'Nutritious lunch for energy',
        category: 'need',
        icon: 'meal',
        guidanceText:
          'Balanced food fuels your body for learning and walking around. Try the other group.',
        successText:
          'Right on! A nourishing meal is an everyday need.',
      },
      {
        id: 'fo-star',
        name: 'Light-up star wand',
        hint: 'Glowing toy from the gift shop',
        category: 'want',
        icon: 'star',
        guidanceText:
          'Glowing toys are exciting to look at, yet you can enjoy the trip without buying one. Try the other group.',
        successText:
          'Nice sort! Souvenir toys are an optional want.',
      },
      {
        id: 'fo-sun',
        name: 'Sunscreen lotion',
        hint: 'Protects skin outdoors',
        category: 'need',
        icon: 'sun',
        guidanceText:
          'Protecting your skin in bright sunshine helps keep you well outdoors. Try the other group.',
        successText:
          'Good eye! Sun protection cares for your health outdoors.',
      },
      {
        id: 'fo-plush',
        name: 'Mini souvenir plush',
        hint: 'Soft keepsake from the park',
        category: 'want',
        icon: 'heart',
        guidanceText:
          'A souvenir plush is sweet to have, not something you require for the trip. Try the other group.',
        successText:
          'Well done! Keepsakes are a want you can save toward.',
      },
    ],
  },
];
