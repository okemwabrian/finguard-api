import { useEffect, useRef, useState } from 'react';
import { animate } from 'framer-motion';

export default function NumberRollup({ value, duration = 700, format = (v) => v }) {
  const [display, setDisplay] = useState(typeof value === 'number' ? value : 0);
  const prev = useRef(value);

  useEffect(() => {
    const next = typeof value === 'number' ? value : 0;
    if (prev.current === next) return;
    const start = prev.current;
    const animation = animate(0, 1, { duration, ease: 'ease-out' });
    animation.onUpdate((p) => setDisplay(start + (next - start) * p));
    prev.current = next;
    return () => animation.stop();
  }, [value, duration]);

  return <span className="font-mono font-bold tabular-nums">{format(display)}</span>;
}
