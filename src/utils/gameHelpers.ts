import { ContentRegion, Difficulty, LeagueFilter } from '../types/game';

export function filterByLeague<T extends { region?: ContentRegion }>(
  items: T[],
  league: LeagueFilter
): T[] {
  if (league === 'all') return items;
  if (league === 'egypt') {
    return items.filter((item) => item.region === 'egypt' || item.region === 'both');
  }
  return items.filter((item) => !item.region || item.region === 'world' || item.region === 'both');
}

export function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function buildDifficultyPool<T extends { difficulty: Difficulty }>(
  items: T[],
  difficulty: Difficulty,
  count: number
): T[] {
  const casual = shuffle(items.filter((i) => i.difficulty === 'casual'));
  const pundit = shuffle(items.filter((i) => i.difficulty === 'pundit'));
  const legend = shuffle(items.filter((i) => i.difficulty === 'legend'));

  let ordered: T[];
  if (difficulty === 'casual') {
    ordered = [...casual, ...pundit, ...legend];
  } else if (difficulty === 'pundit') {
    ordered = [...shuffle([...pundit, ...casual.slice(0, 6)]), ...legend, ...casual.slice(6)];
  } else {
    ordered = [...shuffle([...legend, ...pundit]), ...casual];
  }

  return ordered.slice(0, Math.min(count, ordered.length));
}
