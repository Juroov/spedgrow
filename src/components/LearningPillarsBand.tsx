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
    title: 'Real-World First',
    description:
      'Every lesson mirrors everyday Singapore spaces—supermarkets, food courts, classrooms, homes, and community transit hubs.',
    icon: <LuShoppingBag aria-hidden="true" size={22} />,
  },
  {
    number: '02',
    title: 'Play With Purpose',
    description:
      'Interactive games and hands-on props build genuine confidence, sound decision-making, and practical independence.',
    icon: <LuGamepad2 aria-hidden="true" size={22} />,
  },
  {
    number: '03',
    title: 'Step-by-Step Support',
    description:
      'Clear visual prompts, guided routines, calm repetition, and manageable task breakdowns reduce cognitive overwhelm.',
    icon: <LuListChecks aria-hidden="true" size={22} />,
  },
  {
    number: '04',
    title: 'Built for Diverse Learners',
    description:
      'Flexibly adaptable for neurotypical classrooms, SPED schools, caregiver groups, and community organisations.',
    icon: <LuUsers aria-hidden="true" size={22} />,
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
            <span className="sg-band-label">Our Approach</span>
            <div>
              <h2>Calm, practical learning built for real life.</h2>
              <p>
                We partner with families, educators, and communities across
                Singapore to make financial skills approachable, repeatable, and
                joyful.
              </p>
            </div>
          </div>

          <div className="sg-pillars-grid">
            {LEARNING_PILLARS.map((pillar) => (
              <article
                key={pillar.number}
                className="sg-pillar-card reveal"
                data-reveal=""
              >
                <div className="sg-pillar-top">
                  <span className="sg-pillar-num tabular">{pillar.number}</span>
                  <span className="sg-pillar-icon">{pillar.icon}</span>
                </div>
                <h3>{pillar.title}</h3>
                <p>{pillar.description}</p>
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
              <strong>Budding Life — Smart Wallet Choice</strong> · Calm
              everyday financial independence by SpedGrow Singapore.
            </p>
          </div>

          <button
            type="button"
            className="sg-back-top-btn pressable"
            onClick={handleBackToTop}
          >
            <LuArrowUp aria-hidden="true" className="sg-btn-icon" />
            <span>Back to Top</span>
          </button>
        </div>
      </footer>
    </>
  );
}
