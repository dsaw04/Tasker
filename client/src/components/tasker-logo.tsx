import { cn } from "@/lib/utils";

const VARIANTS = {
  default: {
    mark: "h-7.5 w-6.25 md:h-8.5 md:w-7",
    letter: "fill-foreground",
    leaf: "fill-primary",
    name: "text-xl/none md:text-[23px]/none",
  },
  /** A little larger, for the auth pages on phones. */
  auth: {
    mark: "h-8 w-6.75",
    letter: "fill-foreground",
    leaf: "fill-primary",
    name: "text-[22px]/none",
  },
  /** On the green panel of the auth pages, in both themes. */
  brand: {
    mark: "h-8.5 w-7 xl:h-9.5 xl:w-8",
    letter: "fill-white",
    leaf: "fill-brand-leaf",
    name: "text-[23px]/none text-white xl:text-[26px]/none",
  },
};

interface TaskerLogoProps {
  variant?: keyof typeof VARIANTS;
}

/** The duck mark next to the product name. */
export function TaskerLogo({ variant = "default" }: TaskerLogoProps) {
  const classes = VARIANTS[variant];

  return (
    <div className="flex items-center gap-2">
      <svg
        viewBox="10 8 60 72"
        aria-hidden="true"
        className={cn("flex-none", classes.mark)}
      >
        <path
          className={classes.letter}
          d="M39.9 9.6C36 17 28 25 11.9 26.2V37.1H19.9V63C19.9 73 26 78.9 38 78.9C44 78.9 49 78.3 53 77V65C50 66.4 47.5 67.2 45 67.2C41.5 67.2 40 65.5 40 61Z"
        />
        <path
          className={classes.leaf}
          d="M67.6 19.8C60 20 56 19 50 19C45 19 42 21 41 23.8C43 27 45 28 46.5 29C45 31 42.5 32 41 33.5C43 35.5 46 36.8 49 36.8C58 36.8 63 28 67.6 19.8Z"
        />
      </svg>
      <span className={cn("font-semibold tracking-[-0.03em]", classes.name)}>
        tasker
      </span>
    </div>
  );
}
