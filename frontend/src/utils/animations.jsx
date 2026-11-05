/**
 * Global animation utilities for SmartEdu
 * Usage:
 *   import { FadeIn, FadeInGroup, useInView } from '../utils/animations';
 */
import React, { useEffect, useRef, useState } from 'react';

// ── useInView hook ────────────────────────────────────────────
// Returns [ref, isVisible]. Once visible, stays visible.
export function useInView(threshold = 0.12) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setInView(true); obs.disconnect(); } },
      { threshold, rootMargin: '0px 0px -40px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);

  return [ref, inView];
}

// ── FadeIn component ─────────────────────────────────────────
// Wraps children with a scroll-triggered fade+slide animation.
// Props:
//   delay   — ms delay (default 0)
//   direction — 'up' | 'down' | 'left' | 'right' | 'none'  (default 'up')
//   duration — ms (default 550)
//   className — extra classes
//   as      — HTML tag to render (default 'div')
export function FadeIn({
  children,
  delay     = 0,
  direction = 'up',
  duration  = 550,
  className = '',
  as: Tag   = 'div',
}) {
  const [ref, inView] = useInView();

  const offsets = {
    up:    'translateY(22px)',
    down:  'translateY(-22px)',
    left:  'translateX(22px)',
    right: 'translateX(-22px)',
    none:  'none',
  };

  const style = {
    opacity:    inView ? 1 : 0,
    transform:  inView ? 'none' : offsets[direction] || offsets.up,
    transition: `opacity ${duration}ms cubic-bezier(0.4,0,0.2,1) ${delay}ms,
                 transform ${duration}ms cubic-bezier(0.4,0,0.2,1) ${delay}ms`,
  };

  return (
    <Tag ref={ref} style={style} className={className}>
      {children}
    </Tag>
  );
}

// ── FadeInGroup ───────────────────────────────────────────────
// Wraps an array of children, staggering each with delay × index.
// Props:
//   stagger  — ms between each child (default 80)
//   direction, duration — same as FadeIn
//   className — applied to each child wrapper
export function FadeInGroup({
  children,
  stagger   = 80,
  direction = 'up',
  duration  = 500,
  className = '',
}) {
  return React.Children.map(children, (child, i) =>
    child ? (
      <FadeIn
        key={i}
        delay={i * stagger}
        direction={direction}
        duration={duration}
        className={className}
      >
        {child}
      </FadeIn>
    ) : null
  );
}

// ── ScaleIn ───────────────────────────────────────────────────
// Fades in with a subtle scale (good for cards, modals)
export function ScaleIn({ children, delay = 0, className = '' }) {
  const [ref, inView] = useInView();
  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity:    inView ? 1 : 0,
        transform:  inView ? 'scale(1)' : 'scale(0.95)',
        transition: `opacity 0.45s ease ${delay}ms, transform 0.45s ease ${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}

// ── SlideIn ───────────────────────────────────────────────────
// Slides in from a side — good for sidebars, drawers, modals
export function SlideIn({ children, from = 'bottom', className = '' }) {
  const starts = {
    bottom: 'translateY(20px)',
    top:    'translateY(-20px)',
    left:   'translateX(-20px)',
    right:  'translateX(20px)',
  };
  return (
    <div
      className={className}
      style={{ animation: 'slideUp 0.3s cubic-bezier(0.4,0,0.2,1) both' }}
    >
      {children}
    </div>
  );
}

// ── useReveal hook ────────────────────────────────────────────
// Lower-level: returns [ref, inView] for custom animations
export { useInView as useReveal };
