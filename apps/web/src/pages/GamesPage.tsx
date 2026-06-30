import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getActiveDraws } from '@lotto/api-client';
import { GAME_CONFIGS, GameType, type Draw } from '@lotto/shared';

// Mock draws used when the backend is unreachable
const MOCK_DRAWS: Draw[] = Object.values(GameType).map((gt, i) => ({
  id: `mock-draw-${i}`,
  gameType: gt,
  drawDate: new Date(Date.now() + 86400000).toISOString().split('T')[0]!,
  drawTime: '21:00',
  closeTime: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(),
  winningNumbers: null,
  prizePool: [30_000_000, 12_000_000, 49_500_000, 55_000_000, 49_500_000, 4_000, 10_000, 4_000, 4_500][i] ?? 0,
  status: 'open' as const,
}));

function GameCard({ draw }: { draw: Draw }) {
  const navigate = useNavigate();
  const config = GAME_CONFIGS[draw.gameType as GameType];
  const closeTime = new Date(draw.closeTime);
  const minsLeft = Math.round((closeTime.getTime() - Date.now()) / 60000);
  const isClosingSoon = minsLeft < 30 && minsLeft > 0;

  return (
    <div style={s.card} onClick={() => navigate(`/ticket-builder?drawId=${draw.id}&gameType=${encodeURIComponent(draw.gameType)}`)} role="button">
      <div style={s.cardTop}>
        <span style={s.gameName}>{config?.label ?? draw.gameType}</span>
        {isClosingSoon && <span style={s.badge}>⚡ {minsLeft}m left</span>}
      </div>
      <p style={s.drawDate}>Draw: {draw.drawDate} at {draw.drawTime}</p>
      <p style={s.closeTime}>Closes: {closeTime.toLocaleTimeString()}</p>
      <div style={s.meta}>
        <span style={s.metaItem}>Pick {config?.pickCount} numbers</span>
        <span style={s.metaItem}>{config?.numberRange[0]}–{config?.numberRange[1]}</span>
        <span style={s.price}>₱{config?.minBet}</span>
      </div>
    </div>
  );
}

export default function GamesPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['active-draws'],
    queryFn: () => getActiveDraws().catch(() => ({ data: MOCK_DRAWS })),
    refetchInterval: 60_000,
  });

  const draws = (data as { data: Draw[] })?.data ?? MOCK_DRAWS;

  return (
    <div>
      <h1 style={s.pageTitle}>Available Games</h1>
      {isLoading && <p style={s.loading}>Loading draws…</p>}
      <div style={s.grid}>
        {draws.map((d) => <GameCard key={d.id} draw={d} />)}
      </div>
      {!isLoading && draws.length === 0 && <p style={s.empty}>No active draws right now. Check back soon.</p>}
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  pageTitle: { fontSize: 26, fontWeight: 700, color: '#1a1a2e', marginBottom: 24 },
  loading: { color: '#888' },
  empty: { color: '#888', textAlign: 'center', marginTop: 60 },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 },
  card: {
    background: '#fff', borderRadius: 16, padding: 20, cursor: 'pointer',
    boxShadow: '0 2px 12px rgba(0,0,0,0.06)', transition: 'transform 0.1s, box-shadow 0.1s',
    border: '2px solid transparent',
  },
  cardTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  gameName: { fontWeight: 700, fontSize: 16, color: '#1a1a2e' },
  badge: { background: '#fff3cd', color: '#856404', fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 20 },
  drawDate: { fontSize: 13, color: '#555', marginBottom: 2 },
  closeTime: { fontSize: 12, color: '#999', marginBottom: 12 },
  meta: { display: 'flex', gap: 8, alignItems: 'center' },
  metaItem: { fontSize: 12, background: '#f0f0f0', padding: '3px 8px', borderRadius: 20, color: '#555' },
  price: { marginLeft: 'auto', fontWeight: 700, color: '#2ec4b6', fontSize: 15 },
};
