import { GameType } from '../types/index.js';

export interface GameConfig {
  type: GameType;
  label: string;
  pickCount: number;
  numberRange: [number, number];
  drawDays: string[];
  drawTimes: string[];
  minBet: number;
  supportsBetType: boolean;
}

export const GAME_CONFIGS: Record<GameType, GameConfig> = {
  [GameType.G6_42]: {
    type: GameType.G6_42,
    label: 'Grand Lotto 6/42',
    pickCount: 6,
    numberRange: [1, 42],
    drawDays: ['Tuesday', 'Thursday', 'Saturday'],
    drawTimes: ['21:00'],
    minBet: 20,
    supportsBetType: true,
  },
  [GameType.G6_45]: {
    type: GameType.G6_45,
    label: 'Mega Lotto 6/45',
    pickCount: 6,
    numberRange: [1, 45],
    drawDays: ['Monday', 'Wednesday', 'Friday'],
    drawTimes: ['21:00'],
    minBet: 20,
    supportsBetType: true,
  },
  [GameType.G6_49]: {
    type: GameType.G6_49,
    label: 'Super Lotto 6/49',
    pickCount: 6,
    numberRange: [1, 49],
    drawDays: ['Tuesday', 'Thursday', 'Sunday'],
    drawTimes: ['21:00'],
    minBet: 20,
    supportsBetType: true,
  },
  [GameType.G6_55]: {
    type: GameType.G6_55,
    label: 'Grand Lotto 6/55',
    pickCount: 6,
    numberRange: [1, 55],
    drawDays: ['Monday', 'Wednesday', 'Saturday'],
    drawTimes: ['21:00'],
    minBet: 20,
    supportsBetType: true,
  },
  [GameType.G6_58]: {
    type: GameType.G6_58,
    label: 'Ultra Lotto 6/58',
    pickCount: 6,
    numberRange: [1, 58],
    drawDays: ['Tuesday', 'Friday', 'Sunday'],
    drawTimes: ['21:00'],
    minBet: 20,
    supportsBetType: true,
  },
  [GameType.D3]: {
    type: GameType.D3,
    label: '3-Digit (3D)',
    pickCount: 3,
    numberRange: [0, 9],
    drawDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    drawTimes: ['14:00', '21:00'],
    minBet: 10,
    supportsBetType: true,
  },
  [GameType.D4]: {
    type: GameType.D4,
    label: '4-Digit (4D)',
    pickCount: 4,
    numberRange: [0, 9],
    drawDays: ['Monday', 'Wednesday', 'Friday'],
    drawTimes: ['21:00'],
    minBet: 10,
    supportsBetType: false,
  },
  [GameType.EZ2]: {
    type: GameType.EZ2,
    label: 'EZ2',
    pickCount: 2,
    numberRange: [1, 31],
    drawDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    drawTimes: ['11:00', '16:00', '21:00'],
    minBet: 10,
    supportsBetType: true,
  },
  [GameType.SUERTRES]: {
    type: GameType.SUERTRES,
    label: 'Suertres',
    pickCount: 3,
    numberRange: [0, 9],
    drawDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    drawTimes: ['11:00', '16:00', '21:00'],
    minBet: 10,
    supportsBetType: true,
  },
};

export function getGameConfig(gameType: GameType): GameConfig {
  return GAME_CONFIGS[gameType];
}

export function isValidTicket(gameType: GameType, numbers: number[]): boolean {
  const config = GAME_CONFIGS[gameType];
  if (numbers.length !== config.pickCount) return false;
  const [min, max] = config.numberRange;
  return numbers.every((n) => n >= min && n <= max);
}
