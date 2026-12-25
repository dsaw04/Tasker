import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import { SECTIONS, type SectionId } from "./sections";

/** Anything that shows a jump to a section is over, or was interrupted. */
const JUMP_END_EVENTS = ["scrollend", "wheel", "touchstart", "pointerdown"];

/** The section being read, to highlight in the sidebar. */
export const useActiveSection = () => {
  const { hash, key } = useLocation();
  const [active, setActive] = useState<SectionId>(SECTIONS[0].id);
  const isJumping = useRef(false);

  // A link always highlights its own section, also when the page is too short
  // to bring that section to the top.
  useEffect(() => {
    const target = SECTIONS.find(({ id }) => `#${id}` === hash);
    if (!target) return;
    isJumping.current = true;
    setActive(target.id);
  }, [hash, key]);

  useEffect(() => {
    const endJump = () => {
      isJumping.current = false;
    };
    const update = () => {
      if (isJumping.current) return;
      const { scrollHeight, clientHeight } = document.documentElement;
      const isAtEnd = window.scrollY + clientHeight >= scrollHeight - 2;
      const passed = SECTIONS.filter(({ id }) => {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        return top !== undefined && top <= clientHeight * 0.35;
      });
      setActive((isAtEnd ? SECTIONS.at(-1) : passed.at(-1))?.id ?? SECTIONS[0].id);
    };

    window.addEventListener("scroll", update, { passive: true });
    for (const event of JUMP_END_EVENTS) {
      window.addEventListener(event, endJump, { passive: true });
    }
    return () => {
      window.removeEventListener("scroll", update);
      for (const event of JUMP_END_EVENTS) {
        window.removeEventListener(event, endJump);
      }
    };
  }, []);

  return active;
};
