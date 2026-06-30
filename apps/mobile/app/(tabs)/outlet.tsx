import { useConnectivityStore } from '../../src/stores/connectivityStore.js';
import OutletDashboardScreen from '../../src/screens/outlet/OutletDashboardScreen.js';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { ConnectivityMode } from '@lotto/shared';

export default function OutletTab() {
  const mode = useConnectivityStore((s) => s.mode);
  if (mode === ConnectivityMode.OUTLET) return <OutletDashboardScreen />;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Outlet Mode</Text>
      <Text style={styles.subtitle}>
        Connect to a local outlet to collect tickets that sync to the central server in batches.
      </Text>
      <TouchableOpacity style={styles.button} onPress={() => router.push('/outlet-pair')}>
        <Text style={styles.buttonText}>Pair with Outlet</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  title: { fontSize: 22, fontWeight: '700', color: '#1a1a2e', marginBottom: 12 },
  subtitle: { fontSize: 14, color: '#666', textAlign: 'center', marginBottom: 32 },
  button: { backgroundColor: '#e63946', borderRadius: 14, padding: 16, paddingHorizontal: 32 },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
