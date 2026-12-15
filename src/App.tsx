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
    document.getElementById('round-prompt') ??
    document.getElementById('completion-heading') ??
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
  onToggleCalmMode: () => void;
}

function AppShell({ calmMode, onToggleCalmMode }: AppShellProps) {
  useScrollEffects(calmMode);
  const tourRef = useRef<Driver | null>(null);
  const calmModeRef = useRef(calmMode);
  calmModeRef.current = calmMode;

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    let cancelled = false;
    let secondRafId = 0;

    const firstRafId = window.requestAnimationFrame(() => {
      secondRafId = window.requestAnimationFrame(() => {
        if (cancelled) {
          return;
        }
        tourRef.current?.destroy();
        const instance = createWalletTour({
          calmMode: calmModeRef.current,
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
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(firstRafId);
      if (secondRafId) {
        window.cancelAnimationFrame(secondRafId);
      }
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
        position="bottom-left"
        offset={{ bottom: 16, left: 16 }}
        theme="light"
        options={{
          roundness: 16,
          fill: '#133C2B',
        }}
      />
      <TopBar
        calmMode={calmMode}
        onStartTour={handleStartTour}
        onToggleCalmMode={onToggleCalmMode}
      />
      <GameArcade />
      <LearningPillarsBand calmMode={calmMode} />
    </>
  );
}

export function App() {
  const [calmMode, setCalmMode] = useState(false);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('calm-mode', calmMode);
    }
  }, [calmMode]);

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
        onToggleCalmMode={handleToggleCalmMode}
      />
    </ReactLenis>
  );
}

export default App;
