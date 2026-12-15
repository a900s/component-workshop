"use client";

type Props = {
  on?: boolean;
  highlightLeg?: "long" | "short" | null;
  showLabels?: boolean;
};

/** Through-hole LED with longer anode leg and shorter cathode leg. */
export function RealisticLed({
  on = false,
  highlightLeg = null,
  showLabels = true,
}: Props) {
  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 120 160" className="h-40 w-32">
        <defs>
          <radialGradient id="ledDome" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor={on ? "#fff3c4" : "#ffb0b0"} />
            <stop offset="45%" stopColor={on ? "#ff6a3d" : "#d44545"} />
            <stop offset="100%" stopColor={on ? "#b01010" : "#6b1818"} />
          </radialGradient>
          <filter id="ledGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Dome */}
        <ellipse
          cx="60"
          cy="48"
          rx="28"
          ry="32"
          fill="url(#ledDome)"
          filter={on ? "url(#ledGlow)" : undefined}
          stroke={on ? "#ffd29a" : "#8a3030"}
          strokeWidth="1.5"
        />
        {/* Rim */}
        <ellipse cx="60" cy="72" rx="30" ry="8" fill={on ? "#c03828" : "#5a2020"} />
        {/* Flat cathode marker on left of rim */}
        <path d="M32 68 L32 76 L40 76" fill="none" stroke="#333" strokeWidth="2" />

        {/* Long leg (anode) - right */}
        <rect
          x="68"
          y="78"
          width="5"
          height="62"
          rx="1"
          fill={highlightLeg === "long" ? "#f0c98a" : "#d8d8d8"}
          stroke="#888"
        />
        {/* Short leg (cathode) - left */}
        <rect
          x="47"
          y="78"
          width="5"
          height="42"
          rx="1"
          fill={highlightLeg === "short" ? "#f0c98a" : "#9a9a9a"}
          stroke="#666"
        />

        {on ? (
          <circle cx="60" cy="48" r="38" fill="rgba(255,140,40,0.18)" />
        ) : null}
      </svg>
      {showLabels ? (
        <div className="mt-1 flex w-36 justify-between text-[11px] text-sea-100">
          <span>短腳(−)</span>
          <span>長腳(+)</span>
        </div>
      ) : null}
      <p className="mt-1 text-xs font-medium text-sand-100">
        LED {on ? "亮燈" : "關燈"}
      </p>
    </div>
  );
}
