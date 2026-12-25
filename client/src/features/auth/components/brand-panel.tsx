import { motion, useReducedMotion } from "motion/react";
import { TaskerLogo } from "@/components/tasker-logo";

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];

/** The green side of the auth pages. Phones only show the logo instead. */
export function BrandPanel() {
  const isMotionReduced = useReducedMotion();

  return (
    <aside className="sticky top-0 hidden h-svh w-96 flex-none flex-col justify-between overflow-hidden bg-brand px-11 py-12 text-white md:flex xl:w-160 xl:px-15 xl:py-14">
      <TaskerLogo variant="brand" />
      {/* Gets smaller on short screens, to leave room for the text around it. */}
      <div
        aria-hidden="true"
        className="flex w-[min(100%,calc(100svh-18.75rem))] max-w-73.5 flex-col gap-3.5 xl:w-[min(100%,calc((100svh-21.5rem)*1.41))] xl:max-w-130"
      >
        <div className="grid grid-cols-7 gap-x-[2.35%] text-center text-sm font-medium text-brand-muted">
          {WEEKDAYS.map((weekday, index) => (
            <span key={index}>{weekday}</span>
          ))}
        </div>
        {/* The weeks fill in from top to bottom. */}
        <motion.picture
          initial={isMotionReduced ? false : { clipPath: "inset(0 0 100% 0)" }}
          animate={{ clipPath: "inset(0 0 0% 0)" }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        >
          <source
            media="(min-width: 80rem)"
            srcSet="/assets/tasker-calendar-5-weeks.svg"
          />
          <img
            src="/assets/tasker-calendar-7-weeks.svg"
            alt=""
            draggable="false"
            className="w-full"
          />
        </motion.picture>
      </div>
      <p className="text-[44px]/[1.02] font-semibold tracking-[-0.04em] xl:text-[56px]/[1.02]">
        Sort out
        <br />
        your life.
      </p>
    </aside>
  );
}
