import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { getMyTickets } from '@lotto/api-client';
import type { Ticket } from '@lotto/shared';

const STATUS_COLORS: Record<string, string> = {
  pending: '#856404', confirmed: '#155724', cancelled: '#721c24', claimed: '#004085',
};

export default function MyTicketsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['my-tickets'],
    queryFn: () => getMyTickets(),
    refetchInterval: 30_000,
  });

  const tickets = (data as { data: Ticket[] })?.data ?? [];

  if (isLoading) return <p style={{ color: '#888' }}>Loading tickets…</p>;

  return (
    <div>
      <h1 style={s.title}>My Tickets</h1>
      {tickets.length === 0 && <p style={s.empty}>No tickets yet. Head to Games to play!</p>}
      <div style={s.list}>
        {tickets.map((t) => (
          <div key={t.id} style={s.card}>
            <div style={s.cardRow}>
              <span style={s.gameType}>{t.gameType}</span>
              <span style={{ ...s.status, color: STATUS_COLORS[t.status] ?? '#333' }}>
                {t.status.toUpperCase()}
              </span>
            </div>
            <div style={s.numbers}>
              {t.selectedNumbers.map((n) => (
                <span key={n} style={s.num}>{n}</span>
              ))}
            </div>
            <div style={s.footer}>
              <span style={s.amount}>₱{t.amount}</span>
              <span style={s.date}>{new Date(t.createdAt).toLocaleString()}</span>
              {t.postedBy === 'outlet' && <span style={s.outletTag}>Outlet</span>}
            </div>
            {t.isWinner && (
              <div style={s.winnerBanner}>🎉 Winner! Prize: ₱{t.prizeAmount}</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  title: { fontSize: 26, fontWeight: 700, color: '#1a1a2e', marginBottom: 24 },
  empty: { color: '#888', textAlign: 'center', marginTop: 60 },
  list: { display: 'flex', flexDirection: 'column', gap: 12 },
  card: { background: '#fff', borderRadius: 14, padding: 20, boxShadow: '0 2px 10px rgba(0,0,0,0.05)' },
  cardRow: { display: 'flex', justifyContent: 'space-between', marginBottom: 10 },
  gameType: { fontWeight: 700, fontSize: 15, color: '#1a1a2e' },
  status: { fontSize: 12, fontWeight: 700 },
  numbers: { display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' },
  num: {
    width: 36, height: 36, borderRadius: '50%', background: '#e63946', color: '#fff',
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    fontWeight: 700, fontSize: 13,
  },
  footer: { display: 'flex', gap: 12, alignItems: 'center' },
  amount: { fontWeight: 700, color: '#2ec4b6', fontSize: 14 },
  date: { color: '#aaa', fontSize: 12 },
  outletTag: { background: '#fff3cd', color: '#856404', fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 20 },
  winnerBanner: { marginTop: 12, background: '#d4edda', color: '#155724', padding: 12, borderRadius: 10, fontWeight: 700 },
};
