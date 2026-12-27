import { Flame } from "lucide-react";
import "./burning-flame.css";

/** Takes the colour of the text around it. */
export function BurningFlame() {
  return (
    <Flame
      className="burning-flame size-5"
      strokeWidth={1.9}
      fill="currentColor"
      fillOpacity={0.18}
    >
      <path
        className="burning-flame-core"
        d="M12.3 12c.3 1.8 3.2 3 3.2 5.4a3.5 3.5 0 0 1-7 0c0-2.3 2.9-3 3.8-5.4z"
        fillOpacity={1}
        stroke="none"
      />
    </Flame>
  );
}
