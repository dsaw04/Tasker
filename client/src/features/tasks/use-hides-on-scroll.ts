import { useMotionValueEvent, useScroll } from "motion/react";
import { useState, type RefObject } from "react";

/**
 * Whether to make room for a list while scrolling down through it. Turns off
 * again as soon as it is scrolled up.
 * @param offset How far down the list has to be, in pixels.
 */
export const useHidesOnScroll = (
  scroller: RefObject<HTMLElement | null>,
  offset: number
) => {
  const [isHidden, setIsHidden] = useState(false);
  const { scrollY } = useScroll({ container: scroller });

  useMotionValueEvent(scrollY, "change", (y) => {
    setIsHidden(y > offset && y > (scrollY.getPrevious() ?? 0));
  });

  return isHidden;
};
