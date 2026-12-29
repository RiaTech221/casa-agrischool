import React, { useEffect, useRef, useState } from 'react';

export type RevealVariant =
  | 'up'
  | 'zoom'
  | 'left'
  | 'right'
  | 'tilt-left'
  | 'tilt-right'
  | 'mask-up';

interface RevealProps {
  children: React.ReactNode;
  variant?: RevealVariant;
  delay?: number;
  className?: string;
}

const HIDDEN_TRANSFORM: Record<RevealVariant, string> = {
  up: 'translate3d(0, 32px, 0)',
  zoom: 'translate3d(0, 22px, 0) scale(0.92)',
  left: 'translate3d(-34px, 0, 0)',
  right: 'translate3d(34px, 0, 0)',
  'tilt-left': 'translate3d(0, 54px, 0) scale(0.92) rotate(-2.5deg)',
  'tilt-right': 'translate3d(0, 54px, 0) scale(0.92) rotate(2.5deg)',
  'mask-up': 'translate3d(0, 110%, 0)',
};

export const Reveal: React.FC<RevealProps> = ({
  children,
  variant = 'up',
  delay = 0,
  className = '',
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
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
      { rootMargin: '0px 0px -30px 0px', threshold: 0.04 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const isTilt = variant === 'tilt-left' || variant === 'tilt-right';
  const duration = isTilt ? '880ms' : variant === 'mask-up' ? '820ms' : '760ms';

  if (variant === 'mask-up') {
    return (
      <div ref={ref} className={`overflow-clip ${className}`}>
        <div
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? 'translate3d(0, 0, 0)' : HIDDEN_TRANSFORM['mask-up'],
            transitionProperty: 'opacity, transform',
            transitionDuration: duration,
            transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
            transitionDelay: `${delay}ms`,
            willChange: visible ? 'auto' : 'opacity, transform',
          }}
        >
          {children}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : isTilt ? 0.25 : 0,
        transform: visible ? 'translate3d(0, 0, 0) scale(1) rotate(0deg)' : HIDDEN_TRANSFORM[variant],
        transitionProperty: 'opacity, transform',
        transitionDuration: duration,
        transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
        transitionDelay: `${delay}ms`,
        willChange: visible ? 'auto' : 'opacity, transform',
      }}
    >
      {children}
    </div>
  );
};
