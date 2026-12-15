/** Split wiring pairs into component-side vs development-board-side pins. */
export function splitWireSides(pairs: [string, string][]): {
  componentPins: string[];
  boardPins: string[];
} {
  const componentPins = Array.from(new Set(pairs.map(([a]) => a)));
  const boardPins = Array.from(new Set(pairs.map(([, b]) => b)));
  return { componentPins, boardPins };
}

export function componentTitleFor(missionId: string, fallback: string): string {
  if (missionId.includes("led") && !missionId.includes("rgb")) return "LED";
  if (missionId.includes("servo")) return "伺服馬達";
  if (missionId.includes("rgb")) return "三色 LED";
  if (missionId.includes("button")) return "按鈕";
  if (missionId.includes("buzzer")) return "蜂鳴器";
  if (missionId.includes("ldr")) return "光敏電阻";
  if (missionId.includes("matrix")) return "LED 點矩陣";
  if (missionId.includes("ultrasonic")) return "超音波";
  return fallback;
}
