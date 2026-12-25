import { useAnimate, useReducedMotion } from "motion/react";
import { useLayoutEffect, useRef, type ReactNode } from "react";

const SLIDE_DISTANCE = 28;

interface SlideOnChangeProps {
  /** Position of the content: a higher value slides in from the right. */
  value: number;
  className?: string;
  children: ReactNode;
}

/**
 * Slides its content in whenever `value` changes. The content isn't remounted,
 * so keyboard focus survives moving to the next week or month.
 */
export function SlideOnChange({
  value,
  className,
  children,
}: SlideOnChangeProps) {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const shouldReduceMotion = useReducedMotion();
  const previousValue = useRef(value);

  useLayoutEffect(() => {
    const direction = Math.sign(value - previousValue.current);
    previousValue.current = value;
    if (direction === 0) return;

    animate(
      scope.current,
      shouldReduceMotion
        ? { opacity: [0, 1] }
        : { opacity: [0, 1], x: [direction * SLIDE_DISTANCE, 0] },
      { duration: 0.3, ease: [0.22, 1, 0.36, 1] }
    );
  }, [value, animate, scope, shouldReduceMotion]);

  return (
    <div ref={scope} className={className}>
      {children}
    </div>
  );
}
