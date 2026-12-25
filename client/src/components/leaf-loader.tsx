import "./leaf-loader.css";

/**
 * A leaf on the ground that a gust of wind lifts, takes around in a circle and
 * lets go of again. Each element below adds one part of the movement, so that
 * all of it can be CSS transforms, which stay smooth while the page is busy.
 */
export function LeafLoader() {
  return (
    <div className="leaf-loader" aria-hidden="true">
      <svg viewBox="0 0 160 120" className="leaf-loader-wind">
        <path
          pathLength={1}
          d="M2 94C34 94 62 97 82 88C112 74 110 24 80 22C52 20 46 58 72 65C98 72 126 60 158 50"
        />
        <path pathLength={1} d="M10 104C40 101 62 106 92 103S132 99 150 101" />
        <path pathLength={1} d="M0 80C16 77 28 81 46 78" />
      </svg>
      <div className="leaf-loader-shadow" />
      <div className="leaf-loader-lift">
        <div className="leaf-loader-circle">
          <div className="leaf-loader-sway">
            <svg viewBox="-24 -13 48 26" className="leaf-loader-leaf">
              <path
                className="fill-brand-orange"
                d="M-18.4 0.0L-9.2 -9.2A13 13 0 0 1 9.2 -9.2L18.4 0.0L9.2 9.2A13 13 0 0 1 -9.2 9.2Z"
              />
              <path className="leaf-loader-vein" d="M-23 1.5Q-16 0 11 0" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
