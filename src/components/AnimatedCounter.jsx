import React from 'react';

export function AnimatedCounter({
  value,
  prefix = '',
  suffix = '',
  isCurrency = false,
  className = '',
}) {
  const target = Math.round(Number(value || 0));
  const formatted = isCurrency
    ? `₹${target.toLocaleString('en-IN')}`
    : `${prefix}${target.toLocaleString('en-IN')}${suffix}`;

  return <span className={`tabular-nums ${className}`}>{formatted}</span>;
}
