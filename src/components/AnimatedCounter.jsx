import React, { useEffect, useRef, useState } from 'react';
import { animate } from 'framer-motion';

export function AnimatedCounter({
  value,
  prefix = '',
  suffix = '',
  isCurrency = false,
  className = '',
}) {
  const target = Number(value || 0);
  const [display, setDisplay] = useState(target);
  const currentRef = useRef(target);

  useEffect(() => {
    const startVal = currentRef.current;
    if (startVal === target) {
      setDisplay(target);
      return undefined;
    }

    const controls = animate(startVal, target, {
      duration: 0.35,
      ease: 'easeOut',
      onUpdate: (latest) => {
        const rounded = Math.round(latest);
        currentRef.current = rounded;
        setDisplay(rounded);
      },
      onComplete: () => {
        currentRef.current = target;
        setDisplay(target);
      },
    });
    return () => controls.stop();
  }, [target]);

  const formatted = isCurrency
    ? `₹${display.toLocaleString('en-IN')}`
    : `${prefix}${display.toLocaleString('en-IN')}${suffix}`;

  return <span className={`tabular-nums ${className}`}>{formatted}</span>;
}
