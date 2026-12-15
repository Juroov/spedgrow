import { useCallback, useEffect } from 'react';
import { useLenis } from 'lenis/react';

function isMotionReduced(calmMode: boolean): boolean {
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

function setScrollProgressWidth(percent: number): void {
  if (typeof document === 'undefined') {
    return;
  }
  const progressBar = document.getElementById('scrollProgress');
  if (!progressBar) {
    return;
  }
  const clamped = Number.isFinite(percent)
    ? Math.max(0, Math.min(100, percent))
    : 0;
  progressBar.style.width = `${clamped.toFixed(2)}%`;
}

function getWindowScrollPercent(): number {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return 0;
  }
  const scrollableHeight =
    document.documentElement.scrollHeight - window.innerHeight;
  if (scrollableHeight <= 0) {
    return 0;
  }
  return (window.scrollY / scrollableHeight) * 100;
}

export function useScrollEffects(calmMode = false): void {
  const handleLenisScroll = useCallback(
    (lenis: { limit: number; progress: number }) => {
      const percent = lenis.limit > 0 ? lenis.progress * 100 : 0;
      setScrollProgressWidth(percent);
    },
    []
  );

  useLenis(handleLenisScroll);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    const syncFromWindow = () => {
      setScrollProgressWidth(getWindowScrollPercent());
    };

    syncFromWindow();
    window.addEventListener('scroll', syncFromWindow, { passive: true });
    window.addEventListener('resize', syncFromWindow, { passive: true });

    return () => {
      window.removeEventListener('scroll', syncFromWindow);
      window.removeEventListener('resize', syncFromWindow);
    };
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }

    const revealElements = Array.from(
      document.querySelectorAll<HTMLElement>('[data-reveal]')
    );

    if (revealElements.length === 0) {
      return;
    }

    if (
      isMotionReduced(calmMode) ||
      typeof IntersectionObserver === 'undefined'
    ) {
      for (const element of revealElements) {
        element.classList.add('in');
      }
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    for (const element of revealElements) {
      if (!element.classList.contains('in')) {
        observer.observe(element);
      }
    }

    return () => {
      observer.disconnect();
    };
  }, [calmMode]);
}
