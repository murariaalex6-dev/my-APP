import React from 'react';

type HighlightTone = 'cobalt' | 'violet' | 'ice' | 'lavender' | 'navy';

interface HighlightRule {
  pattern: string;
  tone: HighlightTone;
}

const DEFAULT_RULES: HighlightRule[] = [
  { pattern: 'Alex Muraria', tone: 'navy' },
  { pattern: 'Alex Arts', tone: 'cobalt' },
  { pattern: 'graphite and charcoal', tone: 'ice' },
  { pattern: 'blue pencil signature', tone: 'cobalt' },
  { pattern: 'digital exhibition', tone: 'lavender' },
  { pattern: 'spatial digital presentation', tone: 'lavender' },
  { pattern: 'portrait commissions', tone: 'violet' },
  { pattern: 'portrait studies', tone: 'violet' },
  { pattern: 'bespoke commission', tone: 'violet' },
  { pattern: 'hand-drawn form', tone: 'cobalt' },
  { pattern: 'human presence', tone: 'ice' },
  { pattern: 'stillness', tone: 'violet' },
  { pattern: 'graphite', tone: 'ice' },
  { pattern: 'charcoal', tone: 'lavender' },
  { pattern: 'commission', tone: 'cobalt' },
  { pattern: 'commissions', tone: 'cobalt' },
  { pattern: 'studio', tone: 'navy' },
  { pattern: 'archival', tone: 'ice' },
];

const TONE_CLASSES: Record<HighlightTone, string> = {
  cobalt:
    'font-semibold text-[#245BFF] decoration-[#245BFF]/30 underline decoration-2 underline-offset-4',
  violet:
    'font-semibold text-[#7554E8] decoration-[#7554E8]/30 underline decoration-2 underline-offset-4',
  ice: 'px-1.5 py-0.5 rounded-md bg-[#DCE8FF]/75 text-[#101D40] font-semibold',
  lavender:
    'px-1.5 py-0.5 rounded-md bg-[#EDE9FE]/80 text-[#3B2699] font-semibold',
  navy: 'font-semibold text-[#101D40]',
};

interface ColorMixTextProps {
  text: string;
  rules?: HighlightRule[];
}

/**
 * Applies restrained multi-tone Electric Cobalt, Selective Violet, Pale Ice, and Midnight Navy
 * color-mix highlights to matching phrases inside editorial exhibition paragraphs.
 */
export const ColorMixText: React.FC<ColorMixTextProps> = ({
  text,
  rules = DEFAULT_RULES,
}) => {
  if (!text) return null;

  const escaped = rules
    .map((r) => r.pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .sort((a, b) => b.length - a.length);

  if (escaped.length === 0) {
    return <>{text}</>;
  }

  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);

  return (
    <>
      {parts.map((part, idx) => {
        if (!part) return null;
        const lower = part.toLowerCase();
        const match = rules.find((r) => r.pattern.toLowerCase() === lower);
        if (!match) {
          return <React.Fragment key={idx}>{part}</React.Fragment>;
        }
        return (
          <span key={idx} className={TONE_CLASSES[match.tone]}>
            {part}
          </span>
        );
      })}
    </>
  );
};
