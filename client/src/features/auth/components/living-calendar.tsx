import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import { useTheme } from "@/features/theme/theme";
import { useMediaQuery } from "@/lib/use-media-query";
import { DAYS_PER_WEEK, LeafCalendar, STEP, TILE } from "../leaf-calendar";

const GAP = STEP - TILE;
const WIDTH = DAYS_PER_WEEK * STEP - GAP;
/** Pixels around the calendar for leaves that sway or fly out of it. */
const BLEED = 60;
/** Milliseconds between frames, and between those with only a little air. */
const FULL_PACE = { moving: 1000 / 60, calm: 1000 / 30 };
/** For devices that take long to draw a frame. */
const LIGHT_PACE = { moving: 1000 / 30, calm: 1000 / 20 };
/** Milliseconds of work in a frame, on average, that lead to the light pace. */
const HEAVY_WORK = 1.5;
/** Frames this many milliseconds late, this often, lead to a full stop. */
const LATE = 30;
const LATE_LIMIT = 30;

/** Drawn from the stem, the corner a leaf turns around. */
const LEAF = `v${-TILE / 2}a${TILE / 2} ${TILE / 2} 0 0 1 ${TILE / 2} ${-TILE / 2}h${TILE / 2}v${TILE / 2}a${TILE / 2} ${TILE / 2} 0 0 1 ${-TILE / 2} ${TILE / 2}z`;
/** The empty days of a week as one shape, as that is quicker to draw. */
const WEEK = Array.from(
  { length: DAYS_PER_WEEK },
  (_, column) => `M${column * STEP} 0${LEAF}`,
).join("");

const createPainter = (
  canvas: HTMLCanvasElement,
  context: CanvasRenderingContext2D,
  calendar: LeafCalendar,
) => {
  const leaf = new Path2D(`M0 0${LEAF}`);
  const week = new Path2D(WEEK);
  const styles = getComputedStyle(canvas);
  const [empty, done, today] = ["empty", "leaf", "orange"].map((name) =>
    styles.getPropertyValue(`--brand-${name}`),
  );
  // Sharper than this can't be seen, but takes more memory.
  const pixelRatio = Math.min(window.devicePixelRatio, 2);
  const scale = ((canvas.clientWidth - 2 * BLEED) / WIDTH) * pixelRatio;
  const origin = BLEED * pixelRatio;
  canvas.width = Math.round(canvas.clientWidth * pixelRatio);
  canvas.height = Math.round(canvas.clientHeight * pixelRatio);

  const fill = (shape: Path2D, color: string, opacity: number) => {
    context.globalAlpha = opacity;
    context.fillStyle = color;
    context.fill(shape);
  };

  return () => {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);

    for (const index of calendar.weeks) {
      const row = calendar.rowOf(index);
      const opacity = Math.min(1, 1 + row, calendar.weekCount - row);
      const y = origin + (row * STEP + TILE) * scale;
      context.setTransform(scale, 0, 0, scale, origin, y);
      fill(week, empty, Math.max(0, opacity));
    }

    for (const day of calendar.days) {
      const pose = calendar.poseOf(day);
      if (!pose) continue;
      const angle = (pose.angle * Math.PI) / 180;
      const cos = Math.cos(angle) * pose.size * scale;
      const sin = Math.sin(angle) * pose.size * scale;
      const x = origin + pose.x * scale;
      const y = origin + pose.y * scale;
      context.setTransform(cos, sin, -sin, cos, x, y);
      if (pose.done < 1) fill(leaf, today, pose.opacity);
      if (pose.done > 0) fill(leaf, done, pose.opacity * pose.done);
    }
  };
};

interface LivingCalendarProps {
  weekCount: number;
}

/**
 * The calendar artwork, but alive. It is one canvas that React only renders
 * once, and it stops moving on devices that are too slow for it.
 */
export function LivingCalendar({ weekCount }: LivingCalendarProps) {
  const { pathname } = useLocation();
  const { theme } = useTheme();
  const isSystemDark = useMediaQuery("(prefers-color-scheme: dark)");
  const [calendar] = useState(() => new LeafCalendar(weekCount));
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isTooSlow = useRef(false);

  // Opening another auth page lets in some wind.
  useEffect(() => calendar.gust(1.2), [calendar, pathname]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    let paint = createPainter(canvas, context, calendar);
    let request = 0;
    let timer = 0;
    let lastFrame = performance.now();
    let work = 0;
    let lateFrames = 0;
    let pace = FULL_PACE;
    let interval = pace.moving;

    const requestFrame = () => {
      request = requestAnimationFrame(handleFrame);
    };

    const handleFrame = (now: number) => {
      const elapsed = now - lastFrame;
      // Screens don't refresh at exact times, so leave some room.
      if (elapsed < interval - 4) return requestFrame();
      lastFrame = now;

      if (elapsed < interval + LATE) lateFrames = Math.max(0, lateFrames - 1);
      // Much longer is a pause, e.g. in a hidden tab.
      else if (elapsed < 500) lateFrames += 1;

      if (lateFrames > LATE_LIMIT) {
        isTooSlow.current = true;
        calendar.settle();
        paint();
        return;
      }

      const start = performance.now();
      calendar.step(elapsed / 1000);
      paint();
      work += (performance.now() - start - work) / 30;
      if (work > HEAVY_WORK) pace = LIGHT_PACE;

      interval = calendar.isCalm ? pace.calm : pace.moving;
      // Leaves the browser alone until just before the next frame.
      if (interval > 20) timer = window.setTimeout(requestFrame, interval - 20);
      else requestFrame();
    };

    const resizeObserver = new ResizeObserver(() => {
      paint = createPainter(canvas, context, calendar);
      paint();
    });
    resizeObserver.observe(canvas);
    if (!isTooSlow.current) requestFrame();

    return () => {
      cancelAnimationFrame(request);
      clearTimeout(timer);
      resizeObserver.disconnect();
    };
    // The painter reads its colours once, so a new theme needs a new one.
  }, [calendar, theme, isSystemDark]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let last: { x: number; y: number } | null = null;
    const handlePointerMove = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      const scale = WIDTH / (box.width - 2 * BLEED);
      const x = (event.clientX - box.left - BLEED) * scale;
      const y = (event.clientY - box.top - BLEED) * scale;
      if (last) calendar.brush(x, y, x - last.x, y - last.y);
      last = { x, y };
    };
    const handlePointerLeave = () => {
      last = null;
    };

    canvas.addEventListener("pointermove", handlePointerMove);
    canvas.addEventListener("pointerleave", handlePointerLeave);
    return () => {
      canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, [calendar]);

  return (
    <div
      className="relative"
      style={{ aspectRatio: `${WIDTH} / ${weekCount * STEP - GAP}` }}
    >
      <canvas
        ref={canvasRef}
        className="absolute"
        style={{
          inset: -BLEED,
          width: `calc(100% + ${2 * BLEED}px)`,
          height: `calc(100% + ${2 * BLEED}px)`,
        }}
      />
    </div>
  );
}
