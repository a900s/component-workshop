"use client";

type Props = {
  on?: boolean;
  highlightLeg?: "long" | "short" | null;
  showLabels?: boolean;
  /** red | yellow — teaching illustration style */
  color?: "red" | "yellow";
  className?: string;
};

/**
 * Flat teaching illustration of a through-hole LED
 * (clear dome, internal frame, flat cathode, long/short legs).
 */
export function RealisticLed({
  on = false,
  highlightLeg = null,
  showLabels = true,
  color = "red",
  className = "",
}: Props) {
  const domeId = `ledDome-${color}-${on ? "on" : "off"}`;
  const isYellow = color === "yellow";
  const c0 = on
    ? isYellow
      ? "#fff7c2"
      : "#ffe0b0"
    : isYellow
      ? "#ffe566"
      : "#ff6b6b";
  const c1 = on
    ? isYellow
      ? "#ffd000"
      : "#ff3d2e"
    : isYellow
      ? "#f5c400"
      : "#e23b3b";
  const c2 = on
    ? isYellow
      ? "#e0a000"
      : "#b01018"
    : isYellow
      ? "#d4a000"
      : "#9a1c1c";
  const rim = on ? (isYellow ? "#c99200" : "#8e1515") : isYellow ? "#b8860b" : "#6e1414";
  const inner = isYellow ? "#c9a000" : "#7a2020";

  return (
    <div className={`flex flex-col items-center ${className}`}>
      <svg viewBox="0 0 160 220" className="h-48 w-36 drop-shadow-md">
        <defs>
          <linearGradient id={domeId} x1="20%" y1="10%" x2="80%" y2="90%">
            <stop offset="0%" stopColor={c0} />
            <stop offset="45%" stopColor={c1} />
            <stop offset="100%" stopColor={c2} />
          </linearGradient>
          <filter id="softGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="5" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Long anode leg (right) */}
        <path
          d="M98 118 L98 200"
          stroke={highlightLeg === "long" ? "#f0b429" : "#b8b8b8"}
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M98 200 L98 208"
          stroke={highlightLeg === "long" ? "#f0b429" : "#9a9a9a"}
          strokeWidth="5"
          strokeLinecap="round"
        />

        {/* Short cathode leg (left) with kink */}
        <path
          d="M62 118 L62 155 L52 165 L52 188"
          fill="none"
          stroke={highlightLeg === "short" ? "#f0b429" : "#9a9a9a"}
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Epoxy body */}
        <path
          d="M40 118
             C40 70, 50 42, 80 38
             C110 42, 120 70, 120 118
             L115 118
             C115 118, 112 128, 80 128
             C48 128, 45 118, 45 118 Z"
          fill={`url(#${domeId})`}
          stroke="#5a5a5a"
          strokeWidth="1.5"
          filter={on ? "url(#softGlow)" : undefined}
          opacity={0.95}
        />
        {/* Flat cathode marker (left of rim) */}
        <path d="M40 110 L40 122 L52 122" fill="none" stroke="#444" strokeWidth="3" strokeLinecap="round" />

        {/* Internal lead frame (visible through dome) */}
        <g opacity="0.55">
          <path d="M70 105 L70 78 L88 70 L95 88 L88 100 Z" fill={inner} />
          <path d="M95 88 L102 78 L102 105" fill="none" stroke={inner} strokeWidth="4" strokeLinecap="round" />
          <path d="M88 78 L98 78" stroke={inner} strokeWidth="2" />
        </g>

        {/* Gloss highlight */}
        <path
          d="M55 70 C58 55, 70 48, 78 52"
          fill="none"
          stroke="rgba(255,255,255,0.55)"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <ellipse cx="80" cy="122" rx="38" ry="7" fill={rim} opacity="0.9" />
      </svg>

      {showLabels ? (
        <div className="mt-1 flex w-40 justify-between px-2 text-[12px] font-semibold text-[#333]">
          <span className={highlightLeg === "short" ? "text-[#c47a00]" : ""}>短腳 (−)</span>
          <span className={highlightLeg === "long" ? "text-[#c47a00]" : ""}>長腳 (+)</span>
        </div>
      ) : null}
    </div>
  );
}
