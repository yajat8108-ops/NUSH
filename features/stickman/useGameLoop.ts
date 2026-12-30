import { useEffect, useRef } from 'react';

/**
 * Reusable requestAnimationFrame loop hook with delta clamping (max 33ms)
 * so physics stay stable when tabs lose focus or frame rate dips.
 */
export function useGameLoop(onFrame: (rawDt: number, now: number) => void, active = true): void {
  const cbRef = useRef(onFrame);
  cbRef.current = onFrame;

  useEffect(() => {
    if (!active) return;
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const rawDt = Math.min((now - last) / 1000, 0.033);
      last = now;
      cbRef.current(rawDt, now);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [active]);
}
