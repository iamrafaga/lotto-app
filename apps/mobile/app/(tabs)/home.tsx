import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { useAuthStore } from '../../src/stores/authStore.js';
import { useConnectivityStore } from '../../src/stores/connectivityStore.js';
import { ConnectivityMode } from '@lotto/shared';

export default function HomeScreen() {
  const user = useAuthStore((s) => s.user);
  const mode = useConnectivityStore((s) => s.mode);
  const outletName = useConnectivityStore((s) => s.outletName);
  const logout = useAuthStore((s) => s.logout);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.welcome}>Welcome back! 👋</Text>
        <TouchableOpacity onPress={logout}>
          <Text style={styles.logout}>Logout</Text>
        </TouchableOpacity>
      </View>

      {mode === ConnectivityMode.OUTLET && (
        <View style={styles.outletBanner}>
          <Text style={styles.outletBannerText}>🏪 Outlet Mode: {outletName}</Text>
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Ready to play?</Text>
        <Text style={styles.cardSubtitle}>Choose from 9 PCSO game types</Text>
        <TouchableOpacity style={styles.playButton} onPress={() => router.push('/(tabs)/games')}>
          <Text style={styles.playButtonText}>Browse Games</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>My Tickets</Text>
        <Text style={styles.cardSubtitle}>Check your active and past tickets</Text>
        <TouchableOpacity
          style={[styles.playButton, { backgroundColor: '#2ec4b6' }]}
          onPress={() => router.push('/(tabs)/tickets')}
        >
          <Text style={styles.playButtonText}>View Tickets</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', padding: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  welcome: { fontSize: 20, fontWeight: '700', color: '#1a1a2e' },
  logout: { color: '#e63946', fontWeight: '600' },
  outletBanner: {
    backgroundColor: '#fff3cd', borderRadius: 12, padding: 12, marginBottom: 16,
    borderLeftWidth: 4, borderLeftColor: '#ffc107',
  },
  outletBannerText: { fontSize: 14, color: '#856404', fontWeight: '600' },
  card: {
    backgroundColor: '#fff', borderRadius: 16, padding: 20, marginBottom: 16,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  cardTitle: { fontSize: 18, fontWeight: '700', color: '#1a1a2e', marginBottom: 4 },
  cardSubtitle: { fontSize: 13, color: '#666', marginBottom: 16 },
  playButton: { backgroundColor: '#e63946', borderRadius: 12, padding: 14, alignItems: 'center' },
  playButtonText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
