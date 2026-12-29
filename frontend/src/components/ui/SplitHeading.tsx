import React, { useEffect, useRef, useState } from 'react';

interface SplitHeadingProps {
  /** Texte principal (chaque mot est révélé au masque, style Orange Digital Center) */
  text: string;
  /** Segment accentué optionnel ajouté après le texte principal */
  accentText?: string;
  /** Classe CSS appliquée au segment accentué (ex: couleur ou surlignage bas) */
  accentClassName?: string;
  as?: 'h1' | 'h2' | 'h3';
  className?: string;
  /** Déclenche immédiatement au montage (ex: Hero au-dessus de la ligne de flottaison) */
  immediate?: boolean;
  /** Délai initial avant le premier mot (ms) */
  baseDelay?: number;
}

/**
 * Révélation typographique mot-par-mot masquée (reverse-engineered d'Orange Digital Center) :
 * - Chaque mot glisse depuis translateY(112%) dans un masque overflow-clip
 * - Courbe cubic-bezier(0.22, 1, 0.36, 1), durée 950ms, décalage 52ms par mot (plafonné à 360ms)
 */
export const SplitHeading: React.FC<SplitHeadingProps> = ({
  text,
  accentText,
  accentClassName = 'text-emerald-600 shadow-[inset_0_-0.14em_0_rgba(16,185,129,0.26)]',
  as: Tag = 'h2',
  className = '',
  immediate = false,
  baseDelay = 60,
}) => {
  const ref = useRef<HTMLHeadingElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setVisible(true);
      return;
    }

    if (immediate) {
      const raf = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(raf);
    }

    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -32px 0px', threshold: 0.05 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [immediate]);

  const mainWords = text.trim().split(/\s+/).filter(Boolean);
  const accentWords = accentText ? accentText.trim().split(/\s+/).filter(Boolean) : [];
  const totalMain = mainWords.length;

  return (
    <Tag
      ref={ref as React.RefObject<HTMLHeadingElement>}
      className={`tracking-[-0.035em] [text-wrap:balance] ${className}`}
    >
      {mainWords.map((word, idx) => {
        const delay = baseDelay + Math.min(idx * 52, 340);
        return (
          <span
            key={`m-${idx}-${word}`}
            className="inline-block overflow-clip align-top pb-[0.12em] -mb-[0.12em] mr-[0.26em] last:mr-0"
          >
            <span
              className="inline-block"
              style={{
                opacity: visible ? 1 : 0,
                transform: visible ? 'translate3d(0, 0, 0)' : 'translate3d(0, 112%, 0)',
                transitionProperty: 'opacity, transform',
                transitionDuration: '920ms',
                transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                transitionDelay: `${delay}ms`,
              }}
            >
              {word}
            </span>
          </span>
        );
      })}
      {accentWords.map((word, idx) => {
        const delay = baseDelay + Math.min((totalMain + idx) * 52, 420);
        return (
          <span
            key={`a-${idx}-${word}`}
            className="inline-block overflow-clip align-top pb-[0.12em] -mb-[0.12em] mr-[0.26em] last:mr-0"
          >
            <span
              className={`inline-block ${accentClassName}`}
              style={{
                opacity: visible ? 1 : 0,
                transform: visible ? 'translate3d(0, 0, 0)' : 'translate3d(0, 112%, 0)',
                transitionProperty: 'opacity, transform',
                transitionDuration: '920ms',
                transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                transitionDelay: `${delay}ms`,
              }}
            >
              {word}
            </span>
          </span>
        );
      })}
    </Tag>
  );
};
