import { type MouseEvent, useState } from 'react';
import { useLenis } from 'lenis/react';
import { LuCompass, LuMenu, LuType, LuWind, LuX } from 'react-icons/lu';
import { SpedGrowLogo } from './SpedGrowArtwork';
import './Shell.css';

export interface TopBarProps {
  calmMode: boolean;
  lexendMode: boolean;
  onStartTour: () => void;
  onToggleCalmMode: () => void;
  onToggleLexendMode: () => void;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function TopBar({
  calmMode,
  lexendMode,
  onStartTour,
  onToggleCalmMode,
  onToggleLexendMode,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const lenis = useLenis();

  const handleAnchorClick = (
    event: MouseEvent<HTMLAnchorElement>,
    targetSelector: string
  ) => {
    setMenuOpen(false);
    if (typeof document === 'undefined') {
      return;
    }

    const target = document.querySelector<HTMLElement>(targetSelector);
    if (!target) {
      return;
    }

    const immediate = calmMode || prefersReducedMotion();
    if (lenis) {
      event.preventDefault();
      lenis.scrollTo(target, { offset: -76, immediate });
    }
  };

  const handleStartTour = () => {
    setMenuOpen(false);
    onStartTour();
  };

  return (
    <header className="sg-topbar">
      <div className="sg-topbar-inner">
        <a
          href="#wallet-game-main"
          className="sg-brand-link"
          aria-label="SpedGrow Budding Life Home"
          onClick={(event) => handleAnchorClick(event, '#wallet-game-main')}
        >
          <SpedGrowLogo className="sg-brand-logo" />
        </a>

        <nav className="sg-nav-links" aria-label="Primary Navigation">
          <a
            href="#wallet-game-main"
            onClick={(event) => handleAnchorClick(event, '#wallet-game-main')}
          >
            Smart Wallet
          </a>
          <a
            href="#pillars"
            onClick={(event) => handleAnchorClick(event, '#pillars')}
          >
            Our Approach
          </a>
        </nav>

        <div id="tour-controls-bar" className="sg-topbar-actions">
          <div className="sg-nav-utils">
            <button
              type="button"
              className="sg-util-btn sg-util-btn--tour pressable"
              onClick={handleStartTour}
            >
              <LuCompass aria-hidden="true" className="sg-btn-icon" />
              <span>Guided Tour</span>
            </button>

            <button
              type="button"
              className={`sg-util-btn pressable${calmMode ? ' is-active' : ''}`}
              aria-pressed={calmMode}
              onClick={onToggleCalmMode}
            >
              <LuWind aria-hidden="true" className="sg-btn-icon" />
              <span>Calm Mode</span>
            </button>

            <button
              type="button"
              className={`sg-util-btn pressable${lexendMode ? ' is-active' : ''}`}
              aria-pressed={lexendMode}
              onClick={onToggleLexendMode}
            >
              <LuType aria-hidden="true" className="sg-btn-icon" />
              <span>Lexend</span>
            </button>
          </div>

          <button
            type="button"
            className="sg-hamburger pressable"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="sg-mobile-menu"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? (
              <LuX aria-hidden="true" size={22} />
            ) : (
              <LuMenu aria-hidden="true" size={22} />
            )}
          </button>
        </div>
      </div>

      <div
        id="sg-mobile-menu"
        className={`sg-mobile-menu${menuOpen ? ' is-open' : ''}`}
        hidden={!menuOpen}
      >
        <nav className="sg-mobile-nav" aria-label="Mobile Navigation">
          <a
            href="#wallet-game-main"
            onClick={(event) => handleAnchorClick(event, '#wallet-game-main')}
          >
            Smart Wallet
          </a>
          <a
            href="#pillars"
            onClick={(event) => handleAnchorClick(event, '#pillars')}
          >
            Our Approach
          </a>
        </nav>

        <div className="sg-mobile-utils">
          <button
            type="button"
            className="sg-util-btn sg-util-btn--tour pressable"
            onClick={handleStartTour}
          >
            <LuCompass aria-hidden="true" className="sg-btn-icon" />
            <span>Guided Tour</span>
          </button>

          <button
            type="button"
            className={`sg-util-btn pressable${calmMode ? ' is-active' : ''}`}
            aria-pressed={calmMode}
            onClick={onToggleCalmMode}
          >
            <LuWind aria-hidden="true" className="sg-btn-icon" />
            <span>Calm Mode</span>
          </button>

          <button
            type="button"
            className={`sg-util-btn pressable${lexendMode ? ' is-active' : ''}`}
            aria-pressed={lexendMode}
            onClick={onToggleLexendMode}
          >
            <LuType aria-hidden="true" className="sg-btn-icon" />
            <span>Lexend</span>
          </button>
        </div>
      </div>
    </header>
  );
}
