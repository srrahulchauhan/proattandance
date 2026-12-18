import React, { useEffect, useRef, useState } from 'react';
import { animate, useInView } from 'framer-motion';

export function AnimatedCounter({
  value,
  prefix = '',
  suffix = '',
  isCurrency = false,
  replayOnScroll = true,
  className = '',
}) {
  const target = Number(value || 0);
  const spanRef = useRef(null);
  const isInView = useInView(spanRef, { once: false, amount: 'some' });
  const [display, setDisplay] = useState(replayOnScroll ? 0 : target);
  const currentRef = useRef(replayOnScroll ? 0 : target);
  const wasInViewRef = useRef(false);

  useEffect(() => {
    if (!isInView && replayOnScroll) {
      wasInViewRef.current = false;
      currentRef.current = 0;
      setDisplay(0);
      return undefined;
    }

    const enteringView = replayOnScroll && !wasInViewRef.current && isInView;
    wasInViewRef.current = isInView;

    const startVal = enteringView ? 0 : currentRef.current;
    if (startVal === target && !enteringView) {
      setDisplay(target);
      return undefined;
    }

    const controls = animate(startVal, target, {
      duration: enteringView ? 0.8 : 0.45,
      ease: [0.16, 1, 0.3, 1],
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
  }, [target, isInView, replayOnScroll]);

  const formatted = isCurrency
    ? `₹${display.toLocaleString('en-IN')}`
    : `${prefix}${display.toLocaleString('en-IN')}${suffix}`;

  return (
    <span ref={spanRef} className={`tabular-nums ${className}`}>
      {formatted}
    </span>
  );
}
