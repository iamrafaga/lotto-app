import React from 'react';
import { Routes, Route, Navigate, Link } from 'react-router-dom';
import { useAuthStore } from './stores/authStore.js';
import LoginPage from './pages/LoginPage.js';
import GamesPage from './pages/GamesPage.js';
import TicketBuilderPage from './pages/TicketBuilderPage.js';
import MyTicketsPage from './pages/MyTicketsPage.js';

function NavBar() {
  const { user, logout } = useAuthStore();
  if (!user) return null;
  return (
    <nav style={styles.nav}>
      <span style={styles.navBrand}>🎱 LottoApp</span>
      <div style={styles.navLinks}>
        <Link to="/games" style={styles.navLink}>Play</Link>
        <Link to="/tickets" style={styles.navLink}>My Tickets</Link>
        <button onClick={logout} style={styles.navButton}>Logout</button>
      </div>
    </nav>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const user = useAuthStore((s) => s.user);
  return user ? <>{children}</> : <Navigate to="/login" replace />;
}

export default function App() {
  const user = useAuthStore((s) => s.user);
  return (
    <>
      <NavBar />
      <main style={styles.main}>
        <Routes>
          <Route path="/login" element={user ? <Navigate to="/games" replace /> : <LoginPage />} />
          <Route path="/games" element={<ProtectedRoute><GamesPage /></ProtectedRoute>} />
          <Route path="/ticket-builder" element={<ProtectedRoute><TicketBuilderPage /></ProtectedRoute>} />
          <Route path="/tickets" element={<ProtectedRoute><MyTicketsPage /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to={user ? '/games' : '/login'} replace />} />
        </Routes>
      </main>
    </>
  );
}

const styles: Record<string, React.CSSProperties> = {
  nav: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '0 24px', height: 56, background: '#1a1a2e', position: 'sticky', top: 0, zIndex: 100,
  },
  navBrand: { color: '#fff', fontWeight: 700, fontSize: 18 },
  navLinks: { display: 'flex', alignItems: 'center', gap: 24 },
  navLink: { color: '#ccc', textDecoration: 'none', fontWeight: 500, fontSize: 14 },
  navButton: {
    background: '#e63946', color: '#fff', border: 'none', borderRadius: 8,
    padding: '6px 16px', cursor: 'pointer', fontWeight: 600, fontSize: 14,
  },
  main: { maxWidth: 1100, margin: '0 auto', padding: '24px 16px' },
};
