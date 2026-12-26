import { motion } from "motion/react";
import { cn } from "@/lib/utils";

const SPARK_COUNT = 8;
const SPARK_DISTANCE = 19;

const SPARKS = Array.from({ length: SPARK_COUNT }, (_, index) => {
  const angle = (index / SPARK_COUNT) * 2 * Math.PI;
  return {
    x: Math.cos(angle) * SPARK_DISTANCE,
    y: Math.sin(angle) * SPARK_DISTANCE,
  };
});

/** Sparks that fly out of the flame. Fills its positioned parent. */
export function StreakSparks() {
  return (
    <span className="pointer-events-none absolute inset-0 flex items-center justify-center motion-reduce:hidden">
      {SPARKS.map(({ x, y }, index) => (
        <motion.span
          key={index}
          className="absolute size-1 rounded-full bg-current"
          initial={{ x: x * 0.4, y: y * 0.4, scale: 1, opacity: 1 }}
          animate={{ x, y, scale: 0.2, opacity: 0 }}
          transition={{ duration: 0.7, delay: 0.1, ease: "easeOut" }}
        />
      ))}
    </span>
  );
}

interface StreakPointsProps {
  points: number;
  className?: string;
}

/** The points that were added, floating up from the number. */
export function StreakPoints({ points, className }: StreakPointsProps) {
  return (
    <motion.span
      className={cn(
        "pointer-events-none absolute inset-x-0 top-0 flex justify-center text-[13px]/5 font-bold",
        className
      )}
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: [0, 1, 1, 0], y: -20 }}
      transition={{ duration: 1.3, delay: 0.15, ease: "easeOut" }}
    >
      +{points}
    </motion.span>
  );
}
