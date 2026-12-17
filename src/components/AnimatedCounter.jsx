import React, { useEffect, useState } from 'react';
import { animate } from 'framer-motion';

export function AnimatedCounter({ value, prefix = '', suffix = '', isCurrency = false }) {
  const target = Number(value || 0);
  const [display, setDisplay] = useState(target);

  useEffect(() => {
    const controls = animate(display, target, {
      duration: 0.45,
      ease: 'easeOut',
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    return () => controls.stop();
  }, [target]);

  const formatted = isCurrency
    ? `₹${display.toLocaleString('en-IN')}`
    : `${prefix}${display.toLocaleString('en-IN')}${suffix}`;

  return <span>{formatted}</span>;
}
