import { useCallback, useEffect, useRef, useState } from 'react';
import { type Driver } from 'driver.js';
import { ReactLenis } from 'lenis/react';
import { Toaster } from 'sileo';
import { GameArcade } from './components/GameArcade';
import { LearningPillarsBand } from './components/LearningPillarsBand';
import { TopBar } from './components/TopBar';
import { useScrollEffects } from './hooks/useScrollEffects';
import { notifyModeChange } from './lib/toast';
import { createWalletTour } from './lib/tour';

function focusMainHeading(): void {
  if (typeof document === 'undefined') {
    return;
  }
  const target =
    document.getElementById('mart-prompt') ??
    document.getElementById('mart-done-heading') ??
    document.getElementById('needs-prompt') ??
    document.getElementById('needs-done-heading') ??
    document.getElementById('savings-prompt') ??
    document.getElementById('savings-done-heading') ??
    document.getElementById('wallet-game-main');
  target?.focus();
}

interface AppShellProps {
  calmMode: boolean;
  lexendMode: boolean;
  onToggleCalmMode: () => void;
  onToggleLexendMode: () => void;
}

function AppShell({
  calmMode,
  lexendMode,
  onToggleCalmMode,
  onToggleLexendMode,
}: AppShellProps) {
  useScrollEffects(calmMode);
  const tourRef = useRef<Driver | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    let cancelled = false;
    const rafId = window.requestAnimationFrame(() => {
      if (cancelled) {
        return;
      }
      tourRef.current?.destroy();
      const instance = createWalletTour({
        calmMode: false,
        onCompleteOrDismiss: () => {
          if (!cancelled) {
            focusMainHeading();
          }
        },
      });
      tourRef.current = instance;
      const steps = instance.getConfig().steps ?? [];
      if (steps.length > 0) {
        instance.drive(0);
      }
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      tourRef.current?.destroy();
      tourRef.current = null;
    };
  }, []);

  const handleStartTour = useCallback(() => {
    if (typeof window === 'undefined') {
      return;
    }

    tourRef.current?.destroy();
    const instance = createWalletTour({
      calmMode,
      onCompleteOrDismiss: focusMainHeading,
    });
    tourRef.current = instance;
    const steps = instance.getConfig().steps ?? [];
    if (steps.length > 0) {
      instance.drive(0);
    }
  }, [calmMode]);

  return (
    <>
      <a href="#wallet-game-main" className="skip-link">
        Skip to Smart Wallet Choice
      </a>
      <div id="scrollProgress" aria-hidden="true" />
      <Toaster
        position="bottom-right"
        offset={{ bottom: 16, right: 16 }}
        theme="light"
        options={{
          roundness: 16,
          fill: '#FFFFFF',
        }}
      />
      <TopBar
        calmMode={calmMode}
        lexendMode={lexendMode}
        onStartTour={handleStartTour}
        onToggleCalmMode={onToggleCalmMode}
        onToggleLexendMode={onToggleLexendMode}
      />
      <GameArcade />
      <LearningPillarsBand calmMode={calmMode} />
    </>
  );
}

export function App() {
  const [calmMode, setCalmMode] = useState(false);
  const [lexendMode, setLexendMode] = useState(false);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('calm-mode', calmMode);
    }
  }, [calmMode]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('lexend-mode', lexendMode);
    }
  }, [lexendMode]);

  const handleToggleCalmMode = () => {
    const next = !calmMode;
    setCalmMode(next);
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('calm-mode', next);
    }
    notifyModeChange(
      next ? 'Calm Mode Enabled' : 'Calm Mode Off',
      next
        ? 'Motion and smooth scrolling are paused for a quieter view.'
        : 'Gentle motion and smooth scrolling are active again.'
    );
  };

  const handleToggleLexendMode = () => {
    const next = !lexendMode;
    setLexendMode(next);
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('lexend-mode', next);
    }
    notifyModeChange(
      next ? 'Lexend Font Enabled' : 'Nunito Font Restored',
      next
        ? 'Switched to Lexend with wider spacing for comfortable reading.'
        : 'Restored the default SpedGrow reading font.'
    );
  };

  return (
    <ReactLenis
      root
      options={{
        lerp: calmMode ? 1 : 0.1,
        smoothWheel: !calmMode,
        autoRaf: true,
        respectReducedMotion: true,
      }}
    >
      <AppShell
        calmMode={calmMode}
        lexendMode={lexendMode}
        onToggleCalmMode={handleToggleCalmMode}
        onToggleLexendMode={handleToggleLexendMode}
      />
    </ReactLenis>
  );
}

export default App;
