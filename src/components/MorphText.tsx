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
  const words = text.split(' ');
  let charOffset = 0;

  return (
    <span className={`inline-block ${className}`}>
      <span className="visually-hidden">{text}</span>
      <span aria-hidden="true">
        {words.map((word, wordIndex) => {
          const glyphs = Array.from(word);
          const wordStart = charOffset;
          charOffset += glyphs.length + 1;

          return (
            <React.Fragment key={`${wordIndex}-${word}`}>
              <span className="inline-block whitespace-nowrap">
                {glyphs.map((char, glyphIndex) => {
                  const delayMs = Math.min((wordStart + glyphIndex) * staggerMs, 420);
                  return (
                    <span
                      key={`${wordStart + glyphIndex}-${char}`}
                      className={`sj-morph-glyph inline-block ${
                        active ? 'is-active' : ''
                      }`}
                      style={
                        {
                          '--glyph-delay': `${delayMs}ms`,
                        } as React.CSSProperties
                      }
                    >
                      {char}
                    </span>
                  );
                })}
              </span>
              {wordIndex < words.length - 1 ? ' ' : null}
            </React.Fragment>
          );
        })}
      </span>
    </span>
  );
}
