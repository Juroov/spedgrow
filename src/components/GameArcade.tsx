import { type ReactNode, useState } from 'react';
import {
  LuGamepad2,
  LuPiggyBank,
  LuScale,
  LuShoppingBasket,
} from 'react-icons/lu';
import { notifyModeChange } from '../lib/toast';
import { MartTripGame } from './MartTripGame';
import { NeedsWantsGame } from './NeedsWantsGame';
import { SavingsPlannerGame } from './SavingsPlannerGame';
import './GameArcade.css';

export type ArcadeGameId = 'mart' | 'needs-wants' | 'savings';

interface ArcadeGameMeta {
  id: ArcadeGameId;
  label: string;
  countLabel: string;
  description: string;
  icon: ReactNode;
}

const ARCADE_GAMES: readonly ArcadeGameMeta[] = [
  {
    id: 'mart',
    label: 'Mart & Counter',
    countLabel: '4 Scenarios',
    description: 'Shop within budget, pay with coins, and check your change.',
    icon: <LuShoppingBasket aria-hidden="true" size={18} />,
  },
  {
    id: 'needs-wants',
    label: 'Needs vs. Wants',
    countLabel: '2 Packs',
    description: 'Practise sorting everyday needs from fun extras.',
    icon: <LuScale aria-hidden="true" size={18} />,
  },
  {
    id: 'savings',
    label: 'Savings Sprout',
    countLabel: '2 Goals',
    description: 'Complete helper routines and grow your coin sprout goal.',
    icon: <LuPiggyBank aria-hidden="true" size={18} />,
  },
];

export function GameArcade() {
  const [activeGame, setActiveGame] = useState<ArcadeGameId>('mart');

  const handleSelectGame = (game: ArcadeGameMeta) => {
    if (game.id === activeGame) {
      return;
    }
    setActiveGame(game.id);
    notifyModeChange(game.label, game.description);
  };

  return (
    <main id="wallet-game-main" className="arcade-main">
      <div className="arcade-switcher-bar">
        <div className="arcade-switcher-inner">
          <span className="arcade-switcher-label">
            <LuGamepad2 aria-hidden="true" size={18} />
            <span>Choose a Game</span>
          </span>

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
                  aria-pressed={isSelected}
                  className="arcade-tab pressable"
                  onClick={() => handleSelectGame(game)}
                >
                  {game.icon}
                  <span>{game.label}</span>
                  <span className="arcade-tab-count">{game.countLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {activeGame === 'mart' && <MartTripGame />}
      {activeGame === 'needs-wants' && <NeedsWantsGame />}
      {activeGame === 'savings' && <SavingsPlannerGame />}
    </main>
  );
}
