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

function updateScrollEffects(percent: number, scrollY: number): void {
  if (typeof document === 'undefined') {
    return;
  }

  const progressBar = document.getElementById('scrollProgress');
  if (progressBar) {
    const ratio = Number.isFinite(percent)
      ? Math.max(0, Math.min(1, percent / 100))
      : 0;
    progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
  }

  const topbar = document.querySelector<HTMLElement>('.sg-topbar');
  if (topbar) {
    topbar.classList.toggle('is-scrolled', scrollY > 12);
  }
}

function getWindowScrollState(): { percent: number; scrollY: number } {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { percent: 0, scrollY: 0 };
  }
  const scrollY = window.scrollY;
  const scrollableHeight =
    document.documentElement.scrollHeight - window.innerHeight;
  if (scrollableHeight <= 0) {
    return { percent: 0, scrollY };
  }
  return {
    percent: (scrollY / scrollableHeight) * 100,
    scrollY,
  };
}

export function useScrollEffects(calmMode = false): void {
  const handleLenisScroll = useCallback(
    (lenis: { limit: number; progress: number; scroll?: number }) => {
      const percent = lenis.limit > 0 ? lenis.progress * 100 : 0;
      const scrollY =
        typeof lenis.scroll === 'number'
          ? lenis.scroll
          : typeof window !== 'undefined'
            ? window.scrollY
            : 0;
      updateScrollEffects(percent, scrollY);
    },
    []
  );

  useLenis(handleLenisScroll);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    const syncFromWindow = () => {
      const { percent, scrollY } = getWindowScrollState();
      updateScrollEffects(percent, scrollY);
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
