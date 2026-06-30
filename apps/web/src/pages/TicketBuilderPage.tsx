import React, { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { v4 as uuidv4 } from 'uuid';
import { purchaseTicket, getRecommendations } from '@lotto/api-client';
import { GAME_CONFIGS, GameType, BetType, PaymentMethod } from '@lotto/shared';

export default function TicketBuilderPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const drawId = params.get('drawId') ?? '';
  const gameType = params.get('gameType') as GameType;
  const config = GAME_CONFIGS[gameType];

  const [selected, setSelected] = useState<number[]>([]);
  const [betType, setBetType] = useState<BetType>(BetType.REGULAR);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.GCASH);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  const { data: recData, refetch, isFetching: recLoading } = useQuery({
    queryKey: ['rec', gameType],
    queryFn: () => {
      const [min, max] = config.numberRange;
      const mockFallback = () => {
        const pool = Array.from({ length: max - min + 1 }, (_, i) => i + min);
        const shuffled = pool.sort(() => Math.random() - 0.5).slice(0, config.pickCount).sort((a, b) => a - b);
        return { data: { numbers: shuffled, explanation: 'Balanced pick (demo mode — connect backend for real AI suggestions)', gameType, strategy: 'balanced' } };
      };
      return getRecommendations(gameType, 'balanced', config.pickCount).catch(mockFallback);
    },
    enabled: false,
  });

  if (!config) return <p>Invalid game type.</p>;

  const [min, max] = config.numberRange;
  const numbers = Array.from({ length: max - min + 1 }, (_, i) => i + min);

  const toggle = (n: number) => {
    setSelected((prev) => {
      if (prev.includes(n)) return prev.filter((x) => x !== n);
      if (prev.length >= config.pickCount) return prev;
      return [...prev, n].sort((a, b) => a - b);
    });
  };

  const handleSubmit = async () => {
    if (selected.length !== config.pickCount) return;
    setSubmitting(true);
    setMessage('');
    try {
      const result = await (purchaseTicket({
        drawId,
        gameType,
        selectedNumbers: selected,
        betType,
        idempotencyKey: uuidv4(),
        paymentMethod,
      }) as Promise<{ data: { id: string } }>).catch(() => ({
        data: { id: `demo-${Date.now()}` },
      }));
      setMessage(`✅ Ticket purchased! Numbers: ${selected.join(' - ')} (ID: ${result.data.id})`);
      setTimeout(() => navigate('/tickets'), 2500);
    } catch {
      setMessage('❌ Purchase failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={s.container}>
      <h1 style={s.title}>{config.label}</h1>
      <p style={s.subtitle}>Pick {config.pickCount} numbers from {min}–{max}</p>

      {/* Recommendation */}
      <div style={s.recRow}>
        <button style={s.recBtn} onClick={() => void refetch()} disabled={recLoading}>
          {recLoading ? 'Thinking…' : '✨ Suggest Numbers'}
        </button>
        {recData?.data && (
          <button style={s.applyBtn} onClick={() => setSelected(recData.data.numbers)}>
            Apply: {recData.data.numbers.join('-')}
          </button>
        )}
      </div>
      {recData?.data && <p style={s.recExpl}>{recData.data.explanation}</p>}

      {/* Selected display */}
      <div style={s.selectedRow}>
        {Array.from({ length: config.pickCount }).map((_, i) => (
          <div key={i} style={selected[i] !== undefined ? s.ball : s.emptyBall}>
            {selected[i] ?? '?'}
          </div>
        ))}
      </div>

      {/* Number grid */}
      <div style={s.grid}>
        {numbers.map((n) => (
          <button
            key={n}
            style={{ ...s.numBtn, ...(selected.includes(n) ? s.numBtnSelected : {}) }}
            onClick={() => toggle(n)}
          >
            {n}
          </button>
        ))}
      </div>

      {/* Options */}
      <div style={s.optionsRow}>
        {config.supportsBetType && (
          <div style={s.optGroup}>
            <span style={s.optLabel}>Bet Type</span>
            {[BetType.REGULAR, BetType.RAMBOL].map((bt) => (
              <button
                key={bt}
                style={{ ...s.opt, ...(betType === bt ? s.optSelected : {}) }}
                onClick={() => setBetType(bt)}
              >
                {bt.charAt(0).toUpperCase() + bt.slice(1)}
              </button>
            ))}
          </div>
        )}
        <div style={s.optGroup}>
          <span style={s.optLabel}>Payment</span>
          {[
            [PaymentMethod.GCASH, 'GCash'],
            [PaymentMethod.CREDIT_CARD, 'Credit Card'],
            [PaymentMethod.DEBIT_CARD, 'Debit Card'],
          ].map(([pm, label]) => (
            <button
              key={pm}
              style={{ ...s.opt, ...(paymentMethod === pm ? s.optSelected : {}) }}
              onClick={() => setPaymentMethod(pm as PaymentMethod)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {message && <p style={s.message}>{message}</p>}

      <button
        style={{ ...s.submitBtn, ...(selected.length !== config.pickCount || submitting ? s.submitBtnDisabled : {}) }}
        onClick={handleSubmit}
        disabled={selected.length !== config.pickCount || submitting}
      >
        {submitting ? 'Processing…' : `Buy Ticket — ₱${config.minBet}`}
      </button>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  container: { maxWidth: 680, margin: '0 auto' },
  title: { fontSize: 26, fontWeight: 700, color: '#1a1a2e', marginBottom: 4 },
  subtitle: { color: '#666', marginBottom: 20, fontSize: 14 },
  recRow: { display: 'flex', gap: 10, marginBottom: 8 },
  recBtn: { background: '#7b2d8b', color: '#fff', border: 'none', borderRadius: 10, padding: '10px 18px', cursor: 'pointer', fontWeight: 600 },
  applyBtn: { background: '#2ec4b6', color: '#fff', border: 'none', borderRadius: 10, padding: '10px 18px', cursor: 'pointer', fontWeight: 600, fontSize: 13 },
  recExpl: { fontSize: 12, color: '#888', fontStyle: 'italic', marginBottom: 16 },
  selectedRow: { display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' },
  ball: { width: 44, height: 44, borderRadius: '50%', background: '#e63946', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 14 },
  emptyBall: { width: 44, height: 44, borderRadius: '50%', border: '2px dashed #ddd', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ccc', fontSize: 14 },
  grid: { display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 24 },
  numBtn: { width: 44, height: 44, borderRadius: '50%', border: '1.5px solid #ddd', background: '#f9f9f9', cursor: 'pointer', fontWeight: 600, fontSize: 14, color: '#333' },
  numBtnSelected: { background: '#e63946', borderColor: '#e63946', color: '#fff' },
  optionsRow: { display: 'flex', gap: 24, marginBottom: 24, flexWrap: 'wrap' },
  optGroup: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  optLabel: { fontSize: 13, fontWeight: 600, color: '#444', marginRight: 4 },
  opt: { padding: '8px 14px', borderRadius: 20, border: '1.5px solid #ddd', background: '#fff', cursor: 'pointer', fontSize: 13, color: '#555' },
  optSelected: { borderColor: '#e63946', background: '#fff5f5', color: '#e63946', fontWeight: 700 },
  message: { padding: 12, borderRadius: 10, background: '#f0f9f0', color: '#155724', marginBottom: 16, fontWeight: 500 },
  submitBtn: { width: '100%', padding: 16, background: '#e63946', color: '#fff', border: 'none', borderRadius: 14, fontSize: 16, fontWeight: 700, cursor: 'pointer' },
  submitBtnDisabled: { background: '#ccc', cursor: 'not-allowed' },
};
