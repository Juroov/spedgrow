export interface ChoiceOption {
  id: string;
  label: string;
  coinDelta: number;
}

export interface GameRound {
  id: string;
  prompt: string;
  options: ChoiceOption[];
  correctOptionId: string;
  wrongFeedback: Record<string, string>;
  correctFeedback: string;
}

export interface GameConfig {
  title: string;
  startingBalance: number;
  rounds: GameRound[];
}

export function validateConfig(config: GameConfig): string[] {
  const problems: string[] = [];

  if (!config.title.trim()) {
    problems.push('Config title must be a non-empty string.');
  }

  if (!Number.isFinite(config.startingBalance) || config.startingBalance < 0) {
    problems.push('startingBalance must be a finite number >= 0.');
  }

  if (config.rounds.length < 1) {
    problems.push('Config must define at least one round.');
  }

  const seenRoundIds = new Set<string>();
  const seenOptionIds = new Set<string>();

  for (const round of config.rounds) {
    const roundTag = round.id.trim() || '(unnamed round)';

    if (!round.id.trim()) {
      problems.push('Every round must have a non-empty id.');
    } else if (seenRoundIds.has(round.id)) {
      problems.push(`Duplicate round id "${round.id}".`);
    } else {
      seenRoundIds.add(round.id);
    }

    if (!round.prompt.trim()) {
      problems.push(`Round "${roundTag}" must have a non-empty prompt.`);
    }

    if (!round.correctFeedback.trim()) {
      problems.push(`Round "${roundTag}" must have non-empty correctFeedback.`);
    }

    if (round.options.length < 2) {
      problems.push(`Round "${roundTag}" must have at least 2 options.`);
    }

    const roundOptionIds = new Set<string>();

    for (const option of round.options) {
      if (!option.id.trim()) {
        problems.push(`Round "${roundTag}" contains an option with an empty id.`);
      } else {
        if (seenOptionIds.has(option.id)) {
          problems.push(`Duplicate option id "${option.id}".`);
        }
        seenOptionIds.add(option.id);
        roundOptionIds.add(option.id);
      }

      if (!option.label.trim()) {
        problems.push(
          `Option "${option.id || '(unnamed)'}" in round "${roundTag}" must have a non-empty label.`
        );
      }

      if (!Number.isFinite(option.coinDelta)) {
        problems.push(
          `Option "${option.id || '(unnamed)'}" in round "${roundTag}" must have a finite coinDelta.`
        );
      }
    }

    if (!roundOptionIds.has(round.correctOptionId)) {
      problems.push(
        `Round "${roundTag}" correctOptionId "${round.correctOptionId}" does not match any option.`
      );
    }

    for (const option of round.options) {
      if (option.id && option.id !== round.correctOptionId) {
        const guidance = round.wrongFeedback[option.id];
        if (typeof guidance !== 'string' || !guidance.trim()) {
          problems.push(
            `Non-correct option "${option.id}" in round "${roundTag}" is missing guidance text.`
          );
        }
      }
    }
  }

  return problems;
}

export const gameConfig: GameConfig = {
  title: 'Budding Life — Smart Wallet Choice',
  startingBalance: 100,
  rounds: [
    {
      id: 'round-1',
      prompt:
        "You finished the recycling challenge at school. What's the smart money move?",
      options: [
        {
          id: 'r1-claim',
          label: 'Claim your 20-coin reward',
          coinDelta: 20,
        },
        {
          id: 'r1-skip',
          label: "Skip it and say you don't need coins",
          coinDelta: 0,
        },
      ],
      correctOptionId: 'r1-claim',
      wrongFeedback: {
        'r1-skip':
          'Not quite this time. You worked hard to earn those coins, and claiming earned rewards helps your wallet grow. Try another choice.',
      },
      correctFeedback:
        'Nice choice! Claiming coins you earned from a challenge helps grow your wallet.',
    },
    {
      id: 'round-2',
      prompt: 'At the Mart you need something for school. Which do you pick?',
      options: [
        {
          id: 'r2-notebook',
          label: 'School notebook (need)',
          coinDelta: -15,
        },
        {
          id: 'r2-toy',
          label: 'Light-up toy (want)',
          coinDelta: -40,
        },
        {
          id: 'r2-stickers',
          label: 'Giant sticker pack (want)',
          coinDelta: -25,
        },
      ],
      correctOptionId: 'r2-notebook',
      wrongFeedback: {
        'r2-toy':
          'Pause and think: a toy is a fun want, but you came for something you need for school. Try another choice.',
        'r2-stickers':
          'Stickers are fun to have, yet a school need comes before a want. Try another choice.',
      },
      correctFeedback:
        'Great thinking! Taking care of a school need first is a smart way to spend.',
    },
    {
      id: 'round-3',
      prompt: "You got 30 coins allowance. What's a smart plan?",
      options: [
        {
          id: 'r3-save',
          label: 'Save 10, keep 20 to use',
          coinDelta: 20,
        },
        {
          id: 'r3-spend',
          label: 'Spend all 30 on snacks today',
          coinDelta: 0,
        },
      ],
      correctOptionId: 'r3-save',
      wrongFeedback: {
        'r3-spend':
          'Spending everything right away leaves nothing saved for later goals. Building a saving habit helps over time. Try another choice.',
      },
      correctFeedback:
        'Awesome plan! Saving part of your allowance builds a strong saving habit.',
    },
  ],
};
