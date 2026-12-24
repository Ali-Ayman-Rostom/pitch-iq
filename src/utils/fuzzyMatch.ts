/**
 * Normalizes football names by stripping accents/diacritics, punctuation,
 * and extra whitespace so "L. Messi", "Suárez", "Eto'o", or "C. Ronaldo" match reliably.
 */
export function normalizeName(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

/**
 * Checks whether `guess` matches a canonical `targetName` or any of its `aliases`.
 * Supports exact normalized match, last-name match, initial+surname ("c ronaldo"),
 * and 1-2 character typo tolerance for longer names.
 */
export function isFuzzyMatch(
  guess: string,
  targetName: string,
  aliases: string[] = []
): boolean {
  const normGuess = normalizeName(guess);
  if (normGuess.length < 3) return false;

  const candidates = new Set<string>();
  const normTarget = normalizeName(targetName);
  candidates.add(normTarget);

  // Add surname & first-initial + surname automatically
  const parts = normTarget.split(' ');
  if (parts.length >= 2) {
    const surname = parts[parts.length - 1];
    if (surname.length >= 4) candidates.add(surname);
    candidates.add(`${parts[0][0]} ${surname}`);
    if (parts.length >= 3) {
      const lastTwo = parts.slice(-2).join(' ');
      candidates.add(lastTwo);
    }
  }

  for (const alias of aliases) {
    const normAlias = normalizeName(alias);
    if (normAlias.length >= 3) candidates.add(normAlias);
  }

  for (const cand of candidates) {
    if (normGuess === cand) return true;
    // Allow 1 typo for 5-8 char names, 2 typos for 9+ char names
    const maxDist = cand.length >= 9 ? 2 : cand.length >= 5 ? 1 : 0;
    if (maxDist > 0 && Math.abs(normGuess.length - cand.length) <= maxDist) {
      if (levenshtein(normGuess, cand) <= maxDist) return true;
    }
  }

  return false;
}
