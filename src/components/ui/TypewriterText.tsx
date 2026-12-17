import React, { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

interface TypewriterTextProps {
  phrases: string[];
  typingSpeed?: number;
  deletingSpeed?: number;
  pauseDuration?: number;
  className?: string;
}

export const TypewriterText: React.FC<TypewriterTextProps> = ({
  phrases,
  typingSpeed = 48,
  deletingSpeed = 24,
  pauseDuration = 2200,
  className = '',
}) => {
  const reduced = useReducedMotion();
  const safePhrases = phrases.length > 0 ? phrases : ['Original Graphite & Charcoal Studies'];

  const [phraseIndex, setPhraseIndex] = useState(0);
  const [displayed, setDisplayed] = useState(() => (reduced ? safePhrases[0] : ''));
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (reduced) {
      setDisplayed(safePhrases[0]);
      return;
    }

    const current = safePhrases[phraseIndex % safePhrases.length];

    let timeoutId: number;
    if (!isDeleting && displayed.length < current.length) {
      timeoutId = window.setTimeout(() => {
        setDisplayed(current.slice(0, displayed.length + 1));
      }, typingSpeed);
    } else if (!isDeleting && displayed.length === current.length) {
      timeoutId = window.setTimeout(() => {
        setIsDeleting(true);
      }, pauseDuration);
    } else if (isDeleting && displayed.length > 0) {
      timeoutId = window.setTimeout(() => {
        setDisplayed(current.slice(0, displayed.length - 1));
      }, deletingSpeed);
    } else {
      setIsDeleting(false);
      setPhraseIndex((prev) => (prev + 1) % safePhrases.length);
    }

    return () => window.clearTimeout(timeoutId);
  }, [displayed, isDeleting, phraseIndex, pauseDuration, deletingSpeed, typingSpeed, reduced, safePhrases]);

  return (
    <span className={`inline-flex items-baseline flex-wrap gap-1 ${className}`}>
      <span className="bg-gradient-to-r from-[#101D40] via-[#245BFF] to-[#7554E8] bg-clip-text text-transparent font-semibold">
        {displayed}
      </span>
      {!reduced && (
        <span
          aria-hidden="true"
          className="inline-block w-[2px] h-[1.05em] translate-y-[0.12em] bg-[#245BFF] rounded-full animate-pulse"
        />
      )}
    </span>
  );
};
