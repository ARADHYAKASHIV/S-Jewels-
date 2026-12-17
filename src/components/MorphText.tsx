'use client';

import React from 'react';

export interface MorphTextProps {
  text: string;
  active: boolean;
  staggerMs?: number;
  className?: string;
}

/**
 * Staggered character morph for luxury editorial display words and headlines.
 * Keeps full unsplit text in a `.visually-hidden` span for screen readers and tests,
 * while animating `aria-hidden` character glyphs via optical blur, rise, and opacity.
 */
export function MorphText({
  text,
  active,
  staggerMs = 18,
  className = '',
}: MorphTextProps): React.JSX.Element {
  const glyphs = Array.from(text);

  return (
    <span className={`inline-block ${className}`}>
      <span className="visually-hidden">{text}</span>
      <span aria-hidden="true">
        {glyphs.map((char, index) => {
          const delayMs = Math.min(index * staggerMs, 420);
          return (
            <span
              key={`${index}-${char}`}
              className={`sj-morph-glyph inline-block ${
                active ? 'is-active' : ''
              }`}
              style={
                {
                  '--glyph-delay': `${delayMs}ms`,
                } as React.CSSProperties
              }
            >
              {char === ' ' ? '\u00A0' : char}
            </span>
          );
        })}
      </span>
    </span>
  );
}
