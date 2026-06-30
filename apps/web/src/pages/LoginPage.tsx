import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { sendOtp, verifyOtp } from '@lotto/api-client';
import { useAuthStore } from '../stores/authStore.js';

export default function LoginPage() {
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const setAuth = useAuthStore((s) => s.setAuth);
  const navigate = useNavigate();

  const handleDemoLogin = () => {
    const demoUser = {
      id: 'demo-user-001',
      phone: '+639000000000',
      email: null,
      role: 'customer' as const,
      kycStatus: 'verified' as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setAuth(demoUser, 'demo-token', 'demo-refresh');
    navigate('/games');
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      await sendOtp({ phone });
      setStep('otp');
    } catch { setError('Failed to send OTP. Check your number.'); }
    finally { setLoading(false); }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const res = await verifyOtp({ phone, otp });
      setAuth(res.data.user, res.data.accessToken, res.data.refreshToken);
      navigate('/games');
    } catch { setError('Invalid OTP. Try again.'); }
    finally { setLoading(false); }
  };

  return (
    <div style={s.container}>
      <div style={s.card}>
        <h1 style={s.title}>🎱 LottoApp</h1>
        <p style={s.subtitle}>Philippines PCSO Lotto Tickets</p>

        {step === 'phone' ? (
          <form onSubmit={handleSend}>
            <label style={s.label}>Mobile Number</label>
            <input
              style={s.input} type="tel" placeholder="+63 9XX XXX XXXX"
              value={phone} onChange={(e) => setPhone(e.target.value)} required autoFocus
            />
            <button style={s.button} disabled={loading}>
              {loading ? 'Sending…' : 'Send OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerify}>
            <p style={s.hint}>Enter the 6-digit code sent to {phone}</p>
            <input
              style={s.input} type="text" placeholder="000000" maxLength={6}
              value={otp} onChange={(e) => setOtp(e.target.value)} required autoFocus
            />
            <button style={s.button} disabled={loading}>
              {loading ? 'Verifying…' : 'Verify & Login'}
            </button>
            <button type="button" style={s.link} onClick={() => setStep('phone')}>
              ← Change number
            </button>
          </form>
        )}
        {error && <p style={s.error}>{error}</p>}

        <div style={s.divider}><span style={s.dividerText}>or</span></div>
        <button type="button" style={s.demoBtn} onClick={handleDemoLogin}>
          🎮 Demo Login (no backend needed)
        </button>
      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  container: { minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  card: {
    background: '#fff', borderRadius: 20, padding: 40, width: '100%', maxWidth: 400,
    boxShadow: '0 8px 40px rgba(0,0,0,0.08)',
  },
  title: { fontSize: 28, fontWeight: 700, textAlign: 'center', color: '#1a1a2e', marginBottom: 4 },
  subtitle: { textAlign: 'center', color: '#888', marginBottom: 32, fontSize: 14 },
  label: { display: 'block', fontSize: 13, fontWeight: 600, color: '#444', marginBottom: 6 },
  hint: { fontSize: 13, color: '#666', marginBottom: 12 },
  input: {
    width: '100%', padding: '14px 16px', borderRadius: 12, border: '1.5px solid #ddd',
    fontSize: 16, marginBottom: 12, outline: 'none', boxSizing: 'border-box',
  },
  button: {
    width: '100%', padding: 14, background: '#e63946', color: '#fff', border: 'none',
    borderRadius: 12, fontSize: 16, fontWeight: 600, cursor: 'pointer', marginBottom: 8,
  },
  link: { background: 'none', border: 'none', color: '#e63946', cursor: 'pointer', fontSize: 13, padding: 0 },
  error: { color: '#e63946', textAlign: 'center', marginTop: 8, fontSize: 13 },
  divider: { display: 'flex', alignItems: 'center', margin: '20px 0 12px', gap: 12 },
  dividerText: { color: '#ccc', fontSize: 12, whiteSpace: 'nowrap' as const, padding: '0 8px', border: '1px solid #eee', borderRadius: 20 },
  demoBtn: {
    width: '100%', padding: 14, background: '#f0f0f0', color: '#444', border: 'none',
    borderRadius: 12, fontSize: 14, fontWeight: 600, cursor: 'pointer',
  },
};
