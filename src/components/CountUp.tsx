import { useEffect, useRef, useState } from 'react';

interface CountUpProps {
  value: string;
  suffix?: string;
  duration?: number;
}

export function CountUp({ value, suffix = '', duration = 1500 }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState(value);
  const numeric = Number(value.replace(/[^0-9.]/g, ''));
  const hasLeadingZero = /^0\d/.test(value);
  const isNumeric = value.trim() !== '' && Number.isFinite(numeric);

  useEffect(() => {
    const element = ref.current;
    if (!element || !isNumeric) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(value);
      return;
    }
    let frame = 0;
    let started = false;
    const run = () => {
      const start = performance.now();
      const tick = (now: number) => {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(numeric * eased);
        const formatted = hasLeadingZero ? String(current).padStart(value.length, '0') : String(current);
        setDisplay(formatted);
        if (progress < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !started) {
          started = true;
          run();
          observer.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [duration, hasLeadingZero, isNumeric, numeric, value]);

  return (
    <span ref={ref} className="count-up">
      {isNumeric ? display : value}
      {suffix && <span className="count-up__suffix">{suffix}</span>}
    </span>
  );
}
