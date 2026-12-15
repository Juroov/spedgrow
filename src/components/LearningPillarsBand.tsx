import { type ReactNode } from 'react';
import { useLenis } from 'lenis/react';
import {
  LuArrowUp,
  LuGamepad2,
  LuListChecks,
  LuShoppingBag,
  LuUsers,
} from 'react-icons/lu';
import { SpedGrowLogo } from './SpedGrowArtwork';
import './Shell.css';

export interface LearningPillarsBandProps {
  calmMode: boolean;
}

interface LearningPillar {
  number: string;
  title: string;
  description: string;
  icon: ReactNode;
}

const LEARNING_PILLARS: readonly LearningPillar[] = [
  {
    number: '01',
    title: 'Real Places',
    description: 'Mart, hawker & MRT',
    icon: <LuShoppingBag aria-hidden="true" size={26} />,
  },
  {
    number: '02',
    title: 'Hands-On Play',
    description: 'Tap coins & sort',
    icon: <LuGamepad2 aria-hidden="true" size={26} />,
  },
  {
    number: '03',
    title: 'Step by Step',
    description: 'One calm move',
    icon: <LuListChecks aria-hidden="true" size={26} />,
  },
  {
    number: '04',
    title: 'Every Learner',
    description: 'Accessible & clear',
    icon: <LuUsers aria-hidden="true" size={26} />,
  },
];

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function LearningPillarsBand({ calmMode }: LearningPillarsBandProps) {
  const lenis = useLenis();

  const handleBackToTop = () => {
    const immediate =
      calmMode ||
      (typeof document !== 'undefined' &&
        document.documentElement.classList.contains('calm-mode')) ||
      prefersReducedMotion();

    if (lenis) {
      lenis.scrollTo(0, { immediate });
      return;
    }

    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: immediate ? 'auto' : 'smooth' });
    }
  };

  return (
    <>
      <aside
        id="pillars"
        className="sg-pillars-band"
        aria-label="About SpedGrow learning approach"
      >
        <div className="sg-shell-wrap">
          <div className="sg-band-header reveal" data-reveal="">
            <div>
              <h2>Built for everyday life</h2>
            </div>
          </div>

          <div className="sg-pillars-ledger">
            {LEARNING_PILLARS.map((pillar) => (
              <article
                key={pillar.number}
                className="sg-pillar-entry reveal"
                data-reveal=""
              >
                <span className="sg-pillar-icon">{pillar.icon}</span>
                <div className="sg-pillar-copy">
                  <h3>{pillar.title}</h3>
                  <p>{pillar.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </aside>

      <footer className="sg-footer">
        <div className="sg-shell-wrap sg-footer-inner">
          <div className="sg-footer-brand">
            <span className="sg-footer-logo-pill">
              <SpedGrowLogo className="sg-footer-logo" />
            </span>
            <p className="sg-footer-summary">
              <strong>Budding Life</strong> · SpedGrow Singapore
            </p>
          </div>

          <button
            type="button"
            className="sg-back-top-btn pressable"
            aria-label="Back to top"
            onClick={handleBackToTop}
          >
            <LuArrowUp aria-hidden="true" className="sg-btn-icon sg-icon-arrow" />
            <span>Top</span>
          </button>
        </div>
      </footer>
    </>
  );
}
