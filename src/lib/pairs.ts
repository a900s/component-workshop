export function normalizePair(a: string, b: string): string {
  return [a, b].sort().join("::");
}

export function pairsMatch(
  chosen: [string, string][],
  correct: [string, string][],
): boolean {
  if (chosen.length !== correct.length) return false;
  const want = new Set(correct.map(([a, b]) => normalizePair(a, b)));
  const got = new Set(chosen.map(([a, b]) => normalizePair(a, b)));
  if (want.size !== got.size) return false;
  for (const key of want) {
    if (!got.has(key)) return false;
  }
  return true;
}

export function scoreFromCorrect(
  correctCount: number,
  total: number,
  maxScore = 100,
): number {
  if (total <= 0) return 0;
  return Math.round((correctCount / total) * maxScore);
}
