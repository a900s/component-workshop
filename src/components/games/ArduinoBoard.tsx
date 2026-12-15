"use client";

type Props = {
  highlightPins?: string[];
  compact?: boolean;
};

/** Simplified but recognizable Arduino UNO silhouette with labeled headers. */
export function ArduinoBoard({ highlightPins = [], compact = false }: Props) {
  const hi = new Set(highlightPins.map((p) => p.toUpperCase()));
  const pinOn = (name: string) =>
    [...hi].some((h) => h.includes(name.toUpperCase()) || name.toUpperCase().includes(h));

  return (
    <div className={`relative ${compact ? "w-[200px]" : "w-[260px]"}`}>
      <svg viewBox="0 0 260 180" className="h-auto w-full drop-shadow-lg">
        <defs>
          <linearGradient id="unoGreen" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#3d9b6a" />
            <stop offset="100%" stopColor="#2a7a4f" />
          </linearGradient>
        </defs>
        <rect x="8" y="10" width="244" height="160" rx="10" fill="url(#unoGreen)" stroke="#1f5c3a" strokeWidth="2" />
        <circle cx="24" cy="26" r="5" fill="#d9d9d9" />
        <circle cx="236" cy="26" r="5" fill="#d9d9d9" />
        <circle cx="24" cy="154" r="5" fill="#d9d9d9" />
        <circle cx="236" cy="154" r="5" fill="#d9d9d9" />

        {/* USB */}
        <rect x="0" y="70" width="18" height="28" rx="2" fill="#c0c4c8" stroke="#777" />
        {/* DC jack */}
        <rect x="230" y="118" width="22" height="18" rx="3" fill="#222" />

        {/* MCU */}
        <rect x="95" y="58" width="70" height="55" rx="3" fill="#1a1a1a" />
        <text x="130" y="90" textAnchor="middle" fill="#7dffa3" fontSize="9" fontFamily="monospace">
          ATmega
        </text>

        {/* Power header (left-ish top) */}
        <g transform="translate(40, 28)">
          {["Vin", "GND", "5V", "3V3"].map((p, i) => (
            <g key={p} transform={`translate(${i * 22}, 0)`}>
              <rect
                width="18"
                height="14"
                rx="2"
                fill={pinOn(p) || (p === "GND" && pinOn("GND")) ? "#f0c98a" : "#111"}
                stroke="#444"
              />
              <text x="9" y="24" textAnchor="middle" fill="#e8fff2" fontSize="7">
                {p}
              </text>
            </g>
          ))}
        </g>

        {/* Digital header */}
        <g transform="translate(40, 140)">
          {["D13", "D12", "D11~", "D10~"].map((p, i) => (
            <g key={p} transform={`translate(${i * 28}, 0)`}>
              <rect
                width="24"
                height="14"
                rx="2"
                fill={
                  pinOn(p) || pinOn("D13") || pinOn("0-13") || pinOn("數位")
                    ? "#f0c98a"
                    : "#111"
                }
                stroke="#444"
              />
              <text x="12" y="-4" textAnchor="middle" fill="#e8fff2" fontSize="7">
                {p}
              </text>
            </g>
          ))}
        </g>

        <text x="130" y="48" textAnchor="middle" fill="#d7ffe8" fontSize="11" fontWeight="700">
          Arduino UNO
        </text>
        <text x="130" y="172" textAnchor="middle" fill="#b7e6c9" fontSize="8">
          開發板
        </text>
      </svg>
    </div>
  );
}
