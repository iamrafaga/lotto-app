/**
 * Seeds upcoming draws for all PCSO game types.
 * Run: tsx src/db/seed.ts
 */
import 'dotenv/config';
import { db } from './index.js';
import { draws, outlets, users } from './schema/index.js';
import { v4 as uuidv4 } from 'uuid';

const GAMES = [
  { gameType: '6/42' as const, drawTime: '21:00', days: [2, 4, 6] },
  { gameType: '6/45' as const, drawTime: '21:00', days: [1, 3, 5] },
  { gameType: '6/49' as const, drawTime: '21:00', days: [2, 4, 0] },
  { gameType: '6/55' as const, drawTime: '21:00', days: [1, 3, 6] },
  { gameType: '6/58' as const, drawTime: '21:00', days: [2, 5, 0] },
  { gameType: '3D' as const, drawTime: '14:00', days: [0, 1, 2, 3, 4, 5, 6] },
  { gameType: '3D' as const, drawTime: '21:00', days: [0, 1, 2, 3, 4, 5, 6] },
  { gameType: '4D' as const, drawTime: '21:00', days: [1, 3, 5] },
  { gameType: 'EZ2' as const, drawTime: '11:00', days: [0, 1, 2, 3, 4, 5, 6] },
  { gameType: 'EZ2' as const, drawTime: '16:00', days: [0, 1, 2, 3, 4, 5, 6] },
  { gameType: 'EZ2' as const, drawTime: '21:00', days: [0, 1, 2, 3, 4, 5, 6] },
  { gameType: 'Suertres' as const, drawTime: '11:00', days: [0, 1, 2, 3, 4, 5, 6] },
  { gameType: 'Suertres' as const, drawTime: '16:00', days: [0, 1, 2, 3, 4, 5, 6] },
  { gameType: 'Suertres' as const, drawTime: '21:00', days: [0, 1, 2, 3, 4, 5, 6] },
];

function nextOccurrences(days: number[], drawTime: string, count = 7): Date[] {
  const results: Date[] = [];
  const now = new Date();
  const cursor = new Date(now);
  cursor.setHours(0, 0, 0, 0);

  while (results.length < count) {
    if (days.includes(cursor.getDay())) {
      const [h, m] = drawTime.split(':').map(Number);
      const dt = new Date(cursor);
      dt.setHours(h!, m!, 0, 0);
      if (dt > now) results.push(dt);
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return results;
}

const drawRecords = GAMES.flatMap(({ gameType, drawTime, days }) =>
  nextOccurrences(days, drawTime).map((dt) => {
    const closeTime = new Date(dt.getTime() - 30 * 60 * 1000); // 30 min before draw
    return {
      gameType,
      drawDate: dt.toISOString().split('T')[0]!,
      drawTime,
      closeTime,
      prizePool: '0',
      status: 'open' as const,
    };
  }),
);

await db.insert(draws).values(drawRecords).onConflictDoNothing();
console.log(`Seeded ${drawRecords.length} draws`);

// Seed a demo outlet operator
const [operator] = await db
  .insert(users)
  .values({ phone: '+639000000001', role: 'outlet_operator' })
  .onConflictDoNothing()
  .returning();

if (operator) {
  await db
    .insert(outlets)
    .values({
      name: 'Demo Outlet',
      operatorUserId: operator.id,
      address: 'Quezon City, Metro Manila',
      apiKey: uuidv4(),
      syncIntervalSeconds: 300,
    })
    .onConflictDoNothing();
  console.log('Seeded demo outlet');
}

process.exit(0);
