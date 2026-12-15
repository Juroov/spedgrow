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
      title: 'Welcome!',
      description: 'Play calm money games. No timers or coin deductions.',
    },
  },
  {
    element: '#tour-game-switcher',
    popover: {
      title: 'Switch Games',
      description:
        'Pick Smart Wallet, Mart, Needs / Wants, or Savings anytime.',
      side: 'bottom',
      align: 'center',
    },
  },
  {
    element: '#tour-scenarios',
    popover: {
      title: 'Scenarios',
      description: 'Tap any scenario pill to switch trips or goals.',
      side: 'bottom',
      align: 'center',
    },
  },
  {
    element: '#tour-wallet-summary',
    popover: {
      title: 'Wallet & Steps',
      description: 'Track your coins and progress as you play.',
      side: 'bottom',
      align: 'center',
    },
  },
  {
    element: '#tour-game-summary',
    popover: {
      title: 'Wallet & Steps',
      description: 'Track your coins and step dots as you play.',
      side: 'bottom',
      align: 'center',
    },
  },
  {
    element: '#tour-choices',
    popover: {
      title: 'Choices',
      description: 'Pick an option to earn coins or learn with calm tips.',
      side: 'top',
      align: 'center',
    },
  },
  {
    element: '#tour-game-work',
    popover: {
      title: 'Tap to Play',
      description: 'Tap items, coins, or tasks here to play.',
      side: 'top',
      align: 'center',
    },
  },
  {
    element: '#tour-feedback',
    popover: {
      title: 'Helpful Hints',
      description: 'Calm tips and celebrations appear in this box.',
      side: 'top',
      align: 'center',
    },
  },
  {
    element: '#tour-game-feedback',
    popover: {
      title: 'Helpful Hints',
      description: 'Calm tips and celebrations appear in this box.',
      side: 'top',
      align: 'center',
    },
  },
  {
    element: '#tour-controls',
    popover: {
      title: 'Controls',
      description: 'Repeat instructions or start fresh anytime.',
      side: 'top',
      align: 'center',
    },
  },
  {
    element: '#tour-controls-bar',
    popover: {
      title: 'Tour & Calm Mode',
      description: 'Pause motion or replay this tour anytime.',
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
    if (!target) {
      return false;
    }
    const rect = target.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  });
}

export function createWalletTour(options: WalletTourOptions = {}): Driver {
  const calmMotion = shouldDisableAnimation(options.calmMode);
  const activeSteps = getVisibleTourSteps();
  const isCompactViewport =
    typeof window !== 'undefined' && window.innerWidth <= 480;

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
    stagePadding: isCompactViewport ? 6 : 8,
    stageRadius: 16,
    onDestroyed: () => {
      options.onCompleteOrDismiss?.();
    },
  };

  return driver(config);
}
