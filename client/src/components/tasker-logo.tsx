/** The duck mark next to the product name. */
export function TaskerLogo() {
  return (
    <div className="flex items-center gap-2">
      <svg
        viewBox="10 8 60 72"
        aria-hidden="true"
        className="h-7.5 w-6.25 flex-none md:h-8.5 md:w-7"
      >
        <path
          className="fill-foreground"
          d="M39.9 9.6C36 17 28 25 11.9 26.2V37.1H19.9V63C19.9 73 26 78.9 38 78.9C44 78.9 49 78.3 53 77V65C50 66.4 47.5 67.2 45 67.2C41.5 67.2 40 65.5 40 61Z"
        />
        <path
          className="fill-primary"
          d="M67.6 19.8C60 20 56 19 50 19C45 19 42 21 41 23.8C43 27 45 28 46.5 29C45 31 42.5 32 41 33.5C43 35.5 46 36.8 49 36.8C58 36.8 63 28 67.6 19.8Z"
        />
      </svg>
      <span className="text-xl/none font-semibold tracking-[-0.03em] md:text-[23px]/none">
        tasker
      </span>
    </div>
  );
}
