import {
  type Config,
  type DriveStep,
  type Driver,
  driver,
} from 'driver.js';

export interface WalletTourOptions {
  calmMode?: boolean;
  onCompleteOrDismiss?: () => void;
}

const TOUR_STEPS: readonly DriveStep[] = [
  {
    popover: {
      title: 'Welcome to Smart Wallet Choice!',
      description:
        'Explore 3 calm money games and everyday Singapore scenarios—from Mart shopping and counting change to sorting Needs vs. Wants and growing your Savings Sprout. No timers and no coin deductions!',
    },
  },
  {
    element: '#tour-game-switcher',
    popover: {
      title: 'Choose From 3 Calm Games',
      description:
        'Switch anytime between Mart & Counter (4 scenarios), Needs vs. Wants (2 packs), and Savings Sprout (2 goals).',
      side: 'bottom',
      align: 'center',
    },
  },
  {
    element: '#tour-scenarios',
    popover: {
      title: 'Switch Everyday Scenarios',
      description:
        'Pick a scenario pill like School Mart, Food Court, MRT Commute, or Savings Plan—completed ones earn a checkmark.',
      side: 'bottom',
      align: 'center',
    },
  },
  {
    element: '#tour-game-summary',
    popover: {
      title: 'Your Wallet & Progress',
      description:
        'See your smiling coin balance and step progress. Take all the time you need.',
      side: 'bottom',
      align: 'center',
    },
  },
  {
    element: '#tour-game-work',
    popover: {
      title: 'Hands-On Play Area',
      description:
        'Tap shelf items, gold play coins, sorting groups, or helper routines right here to practise real-world money choices.',
      side: 'top',
      align: 'center',
    },
  },
  {
    element: '#tour-game-feedback',
    popover: {
      title: 'Calm Guidance Card',
      description:
        'Helpful hints, celebrations, and repeated instructions appear right here whenever you need a hand.',
      side: 'top',
      align: 'center',
    },
  },
  {
    element: '#tour-controls-bar',
    popover: {
      title: 'Calm Mode & Reading Font',
      description:
        'Turn on Calm Mode to pause motion, switch to the Lexend font for easier reading, or replay this tour anytime.',
      side: 'bottom',
      align: 'end',
    },
  },
];

function shouldDisableAnimation(calmMode?: boolean): boolean {
  if (calmMode) {
    return true;
  }
  if (
    typeof document !== 'undefined' &&
    document.documentElement.classList.contains('calm-mode')
  ) {
    return true;
  }
  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function'
  ) {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  return false;
}

function getVisibleTourSteps(): DriveStep[] {
  if (typeof document === 'undefined') {
    return [];
  }

  return TOUR_STEPS.filter((step) => {
    if (step.element === undefined) {
      return true;
    }
    if (typeof step.element !== 'string') {
      return false;
    }
    const target = document.querySelector<HTMLElement>(step.element);
    return target !== null && target.getClientRects().length > 0;
  });
}

export function createWalletTour(options: WalletTourOptions = {}): Driver {
  const calmMotion = shouldDisableAnimation(options.calmMode);
  const activeSteps = getVisibleTourSteps();

  const config: Config = {
    steps: activeSteps,
    animate: !calmMotion,
    smoothScroll: !calmMotion,
    allowClose: true,
    showProgress: true,
    progressText: 'Step {{current}} of {{total}}',
    nextBtnText: 'Next',
    prevBtnText: 'Back',
    doneBtnText: 'Start Playing',
    popoverClass: 'spedgrow-tour-popover',
    overlayColor: '#112A20',
    overlayOpacity: 0.45,
    stagePadding: 8,
    stageRadius: 16,
    onDestroyed: () => {
      options.onCompleteOrDismiss?.();
    },
  };

  return driver(config);
}
