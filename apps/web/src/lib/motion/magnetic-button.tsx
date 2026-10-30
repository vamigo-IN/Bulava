'use client';

import { useEffect, useRef, type ReactNode, type ComponentProps } from 'react';

interface MagneticButtonProps extends ComponentProps<'div'> {
  children: ReactNode;
  strength?: number;
  className?: string;
}

/**
 * Wraps a button/link so it is pulled toward a mouse pointer on hover and springs back
 * when it leaves: the `translate` property set in one animation frame per move, eased by
 * CSS (`.magnetic` in globals.css). Mouse pointers only; nothing moves with reduced motion.
 */
export function MagneticButton({ children, strength = 0.35, className, style, ...props }: MagneticButtonProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = el.getBoundingClientRect();
        const x = (e.clientX - rect.left - rect.width / 2) * strength;
        const y = (e.clientY - rect.top - rect.height / 2) * strength;
        el.removeAttribute('data-leaving');
        el.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
      });
    };
    const reset = () => {
      cancelAnimationFrame(frame);
      el.setAttribute('data-leaving', '');
      el.style.translate = '';
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', reset);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', reset);
    };
  }, [strength]);

  return (
    <div ref={ref} className={className ? `magnetic ${className}` : 'magnetic'} style={{ display: 'inline-block', ...style }} {...props}>
      {children}
    </div>
  );
}
