import React, { useEffect, useRef, useState } from 'react';

// Single shared IntersectionObserver for all counters to keep scrolling 60fps lightweight
const observerCallbacks = new WeakMap();
let sharedObserver = null;

function getSharedObserver() {
  if (typeof IntersectionObserver === 'undefined') return null;
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const cb = observerCallbacks.get(entry.target);
          if (cb) cb(entry.isIntersecting);
        }
      },
      { threshold: 0.1 }
    );
  }
  return sharedObserver;
}

export function AnimatedCounter({
  value,
  prefix = '',
  suffix = '',
  isCurrency = false,
  className = '',
}) {
  const target = Math.round(Number(value || 0));
  const spanRef = useRef(null);
  const [inView, setInView] = useState(
    () => typeof IntersectionObserver === 'undefined'
  );
  const [display, setDisplay] = useState(0);
  const currentRef = useRef(0);
  const wasInViewRef = useRef(false);

  useEffect(() => {
    const el = spanRef.current;
    const observer = getSharedObserver();
    if (!el || !observer) {
      setInView(true);
      return undefined;
    }

    observerCallbacks.set(el, (visible) => setInView(visible));
    observer.observe(el);
    return () => {
      observer.unobserve(el);
      observerCallbacks.delete(el);
    };
  }, []);

  useEffect(() => {
    if (!inView) {
      wasInViewRef.current = false;
      currentRef.current = 0;
      setDisplay(0);
      return undefined;
    }

    const enteringView = !wasInViewRef.current && inView;
    wasInViewRef.current = true;
    const startVal = enteringView ? 0 : currentRef.current;

    if (startVal === target && !enteringView) {
      setDisplay(target);
      return undefined;
    }

    const duration = enteringView ? 500 : 280;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextVal = Math.round(startVal + (target - startVal) * eased);

      currentRef.current = nextVal;
      setDisplay(nextVal);

      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        currentRef.current = target;
        setDisplay(target);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, inView]);

  const formatted = isCurrency
    ? `₹${display.toLocaleString('en-IN')}`
    : `${prefix}${display.toLocaleString('en-IN')}${suffix}`;

  return (
    <span ref={spanRef} className={`tabular-nums ${className}`}>
      {formatted}
    </span>
  );
}
