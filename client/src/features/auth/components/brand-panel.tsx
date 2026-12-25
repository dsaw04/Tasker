import { TaskerLogo } from "@/components/tasker-logo";
import { useMediaQuery } from "@/lib/use-media-query";
import { LivingCalendar } from "./living-calendar";

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];

/** The green side of the auth pages. Phones only show the logo instead. */
export function BrandPanel() {
  const isPhone = !useMediaQuery("(min-width: 48rem)");
  const weekCount = useMediaQuery("(min-width: 80rem)") ? 5 : 7;
  const isMotionReduced = useMediaQuery("(prefers-reduced-motion: reduce)");

  if (isPhone) return null;

  return (
    <aside className="sticky top-0 flex h-svh w-96 flex-none flex-col justify-between overflow-hidden bg-brand px-11 py-12 text-white xl:w-160 xl:px-15 xl:py-14">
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
        {isMotionReduced ? (
          <img
            src={`/assets/tasker-calendar-${weekCount}-weeks.svg`}
            alt=""
            draggable="false"
            className="w-full"
          />
        ) : (
          <LivingCalendar key={weekCount} weekCount={weekCount} />
        )}
      </div>
      <p className="text-[44px]/[1.02] font-semibold tracking-[-0.04em] xl:text-[56px]/[1.02]">
        Sort out
        <br />
        your life.
      </p>
    </aside>
  );
}
