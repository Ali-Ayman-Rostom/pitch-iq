import { useEffect, useRef, useState } from 'react';

interface AnimatedScoreProps {
  value: number;
  className?: string;
}

/** Smoothly counts up whenever `value` increases */
export function AnimatedScore({ value, className = '' }: AnimatedScoreProps) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const startVal = prevRef.current;
    const endVal = value;
    prevRef.current = value;

    if (startVal === endVal) {
      setDisplay(endVal);
      return;
    }

    const duration = 360;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(startVal + (endVal - startVal) * eased));
      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value]);

  return <span className={className}>{display.toLocaleString()}</span>;
}
