import type { DrawHistory, GameType } from '@lotto/shared';
import { getGameConfig } from '@lotto/shared';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function allNumbersInRange(gameType: GameType): number[] {
  const { numberRange, pickCount } = getGameConfig(gameType);
  // For digit games (EZ2, Suertres, 3D, 4D) each position is independent 0–9 or 1–31
  const [min, max] = numberRange;
  return Array.from({ length: max - min + 1 }, (_, i) => i + min);
}

function buildFrequencyMap(
  history: DrawHistory[],
  decayFactor = 0.95,
): Map<number, number> {
  const freq = new Map<number, number>();
  const sorted = [...history].sort(
    (a, b) => new Date(b.drawDate).getTime() - new Date(a.drawDate).getTime(),
  );
  sorted.forEach((draw, idx) => {
    const weight = Math.pow(decayFactor, idx);
    for (const n of draw.winningNumbers) {
      freq.set(n, (freq.get(n) ?? 0) + weight);
    }
  });
  return freq;
}

function pickRandom(pool: number[], count: number): number[] {
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count).sort((a, b) => a - b);
}

// ─── Algorithm: Hot Numbers ───────────────────────────────────────────────────

/**
 * Returns numbers that appeared most frequently in recent draws.
 */
export function hotNumbers(
  history: DrawHistory[],
  gameType: GameType,
  count: number,
): number[] {
  const freq = buildFrequencyMap(history);
  const all = allNumbersInRange(gameType);
  return all
    .sort((a, b) => (freq.get(b) ?? 0) - (freq.get(a) ?? 0))
    .slice(0, count)
    .sort((a, b) => a - b);
}

// ─── Algorithm: Cold Numbers ──────────────────────────────────────────────────

/**
 * Returns numbers that haven't appeared in the longest time (overdue theory).
 */
export function coldNumbers(
  history: DrawHistory[],
  gameType: GameType,
  count: number,
): number[] {
  const sorted = [...history].sort(
    (a, b) => new Date(b.drawDate).getTime() - new Date(a.drawDate).getTime(),
  );

  // lastSeen[n] = index of draw where n last appeared (lower = more recent)
  const lastSeen = new Map<number, number>();
  sorted.forEach((draw, idx) => {
    for (const n of draw.winningNumbers) {
      if (!lastSeen.has(n)) lastSeen.set(n, idx);
    }
  });

  const all = allNumbersInRange(gameType);
  // Numbers never seen get index = Infinity (coldest)
  return all
    .sort((a, b) => (lastSeen.get(b) ?? Infinity) - (lastSeen.get(a) ?? Infinity))
    .slice(0, count)
    .sort((a, b) => a - b);
}

// ─── Algorithm: Frequency Weighted ───────────────────────────────────────────

/**
 * Full recency-weighted frequency table. Returns top N numbers by weighted score.
 */
export function frequencyWeighted(
  history: DrawHistory[],
  gameType: GameType,
  count: number,
  decayFactor = 0.95,
): number[] {
  const freq = buildFrequencyMap(history, decayFactor);
  const all = allNumbersInRange(gameType);
  return all
    .sort((a, b) => (freq.get(b) ?? 0) - (freq.get(a) ?? 0))
    .slice(0, count)
    .sort((a, b) => a - b);
}

// ─── Algorithm: Balanced Pick ─────────────────────────────────────────────────

/**
 * Mixes hot numbers (40%), cold numbers (20%), and random fill (40%).
 * Ensures a spread across the number range.
 */
export function balancedPick(history: DrawHistory[], gameType: GameType): number[] {
  const config = getGameConfig(gameType);
  const { pickCount } = config;

  const hotCount = Math.ceil(pickCount * 0.4);
  const coldCount = Math.ceil(pickCount * 0.2);
  const randomCount = pickCount - hotCount - coldCount;

  const hot = hotNumbers(history, gameType, hotCount * 3).slice(0, hotCount);
  const cold = coldNumbers(history, gameType, coldCount * 3)
    .filter((n) => !hot.includes(n))
    .slice(0, coldCount);

  const used = new Set([...hot, ...cold]);
  const remaining = allNumbersInRange(gameType).filter((n) => !used.has(n));
  const random = pickRandom(remaining, randomCount);

  return [...hot, ...cold, ...random].sort((a, b) => a - b);
}

// ─── Algorithm: Pair Frequency ────────────────────────────────────────────────

/**
 * Finds number pairs that co-occur most frequently, then builds a ticket
 * seeded with the most common pair and fills remaining slots from their
 * high-affinity neighbours.
 */
export function pairFrequency(history: DrawHistory[], gameType: GameType): number[] {
  const config = getGameConfig(gameType);
  const pairMap = new Map<string, number>();

  for (const draw of history) {
    const nums = [...draw.winningNumbers].sort((a, b) => a - b);
    for (let i = 0; i < nums.length; i++) {
      for (let j = i + 1; j < nums.length; j++) {
        const key = `${nums[i]}-${nums[j]}`;
        pairMap.set(key, (pairMap.get(key) ?? 0) + 1);
      }
    }
  }

  if (pairMap.size === 0) return balancedPick(history, gameType);

  // Find best pair
  let bestKey = '';
  let bestCount = 0;
  pairMap.forEach((count, key) => {
    if (count > bestCount) { bestCount = count; bestKey = key; }
  });

  const [a, b] = bestKey.split('-').map(Number);
  const seed = new Set([a, b]);

  // Fill remaining slots with numbers that have highest affinity to seed numbers
  const affinityScore = new Map<number, number>();
  for (const [key, count] of pairMap) {
    const [x, y] = key.split('-').map(Number);
    if (seed.has(x) && !seed.has(y)) affinityScore.set(y, (affinityScore.get(y) ?? 0) + count);
    if (seed.has(y) && !seed.has(x)) affinityScore.set(x, (affinityScore.get(x) ?? 0) + count);
  }

  const remaining = allNumbersInRange(gameType)
    .filter((n) => !seed.has(n))
    .sort((a, b) => (affinityScore.get(b) ?? 0) - (affinityScore.get(a) ?? 0));

  const fill = remaining.slice(0, config.pickCount - 2);
  return [...seed, ...fill].sort((a, b) => a - b);
}

// ─── Dispatcher ───────────────────────────────────────────────────────────────

export type RecommendationStrategy = 'hot' | 'cold' | 'balanced' | 'frequency' | 'pair';

export interface RecommendationResult {
  numbers: number[];
  explanation: string;
}

export function recommend(
  history: DrawHistory[],
  gameType: GameType,
  strategy: RecommendationStrategy,
  count: number,
): RecommendationResult {
  switch (strategy) {
    case 'hot':
      return {
        numbers: hotNumbers(history, gameType, count),
        explanation: `Top ${count} most frequently drawn numbers in recent draws.`,
      };
    case 'cold':
      return {
        numbers: coldNumbers(history, gameType, count),
        explanation: `Top ${count} numbers overdue for a draw — statistically "cold."`,
      };
    case 'frequency':
      return {
        numbers: frequencyWeighted(history, gameType, count),
        explanation: `Top ${count} numbers by recency-weighted frequency across all draws.`,
      };
    case 'pair':
      return {
        numbers: pairFrequency(history, gameType),
        explanation: 'Numbers selected based on co-occurrence pairs with highest draw frequency.',
      };
    case 'balanced':
    default:
      return {
        numbers: balancedPick(history, gameType),
        explanation: 'Mix of hot, cold, and random numbers for a balanced ticket.',
      };
  }
}
