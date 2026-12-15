import { type ReactNode, useState } from 'react';
import {
  LuPiggyBank,
  LuScale,
  LuShoppingBasket,
  LuWallet,
} from 'react-icons/lu';
import { gameConfig } from '../gameConfig';
import { notifyModeChange } from '../lib/toast';
import { WalletChoiceGame } from '../WalletChoiceGame';
import { MartTripGame } from './MartTripGame';
import { NeedsWantsGame } from './NeedsWantsGame';
import { SavingsPlannerGame } from './SavingsPlannerGame';
import './GameArcade.css';

export type ArcadeGameId = 'wallet' | 'mart' | 'needs-wants' | 'savings';

interface ArcadeGameMeta {
  id: ArcadeGameId;
  label: string;
  countLabel: string;
  description: string;
  icon: ReactNode;
}

const ARCADE_GAMES: readonly ArcadeGameMeta[] = [
  {
    id: 'wallet',
    label: 'Smart Wallet',
    countLabel: String(gameConfig.rounds.length),
    description: 'Make everyday smart wallet choices.',
    icon: <LuWallet aria-hidden="true" size={18} />,
  },
  {
    id: 'mart',
    label: 'Mart',
    countLabel: '4',
    description: 'Shop, pay, and count change.',
    icon: <LuShoppingBasket aria-hidden="true" size={18} />,
  },
  {
    id: 'needs-wants',
    label: 'Needs / Wants',
    countLabel: '2',
    description: 'Sort daily needs from wants.',
    icon: <LuScale aria-hidden="true" size={18} />,
  },
  {
    id: 'savings',
    label: 'Savings',
    countLabel: '2',
    description: 'Earn coins to grow your sprout.',
    icon: <LuPiggyBank aria-hidden="true" size={18} />,
  },
];

export function GameArcade() {
  const [activeGame, setActiveGame] = useState<ArcadeGameId>('wallet');

  const handleSelectGame = (game: ArcadeGameMeta) => {
    if (game.id === activeGame) {
      return;
    }
    setActiveGame(game.id);
    notifyModeChange(game.label, game.description);
  };

  return (
    <div className="arcade-main">
      <div className="arcade-switcher-bar">
        <div className="arcade-switcher-inner">
          <div
            id="tour-game-switcher"
            className="arcade-tabs"
            role="group"
            aria-label="Financial literacy games"
          >
            {ARCADE_GAMES.map((game) => {
              const isSelected = game.id === activeGame;
              return (
                <button
                  key={game.id}
                  type="button"
                  aria-label={`${game.label}, ${game.countLabel} ${
                    game.id === 'wallet' ? 'rounds' : 'games'
                  }`}
                  aria-pressed={isSelected}
                  className="arcade-tab pressable"
                  onClick={() => handleSelectGame(game)}
                >
                  {game.icon}
                  <span>{game.label}</span>
                  <span className="arcade-tab-count tabular" aria-hidden="true">
                    {game.countLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {activeGame === 'wallet' ? (
        <div key="wallet" className="sg-stage-enter">
          <WalletChoiceGame />
        </div>
      ) : (
        <main id="wallet-game-main" key={activeGame} className="sg-stage-enter">
          {activeGame === 'mart' && <MartTripGame />}
          {activeGame === 'needs-wants' && <NeedsWantsGame />}
          {activeGame === 'savings' && <SavingsPlannerGame />}
        </main>
      )}
    </div>
  );
}
