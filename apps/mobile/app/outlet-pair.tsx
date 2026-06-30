import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { outletAuth } from '@lotto/api-client';
import { configureApiClient } from '@lotto/api-client';
import { useConnectivityStore } from '../src/stores/connectivityStore.js';
import { useAuthStore } from '../src/stores/authStore.js';

export default function OutletPairScreen() {
  const [apiKey, setApiKey] = useState('');
  const [loading, setLoading] = useState(false);
  const pairOutlet = useConnectivityStore((s) => s.pairOutlet);
  const getToken = useAuthStore((s) => s.accessToken);

  const handlePair = async () => {
    if (!apiKey.trim()) return;
    setLoading(true);
    try {
      // Temporarily configure with current user token to call outlet auth
      configureApiClient(
        process.env['EXPO_PUBLIC_API_URL'] ?? 'http://localhost:3000',
        () => getToken,
      );
      const res = await outletAuth(apiKey.trim());
      const { outlet, accessToken } = res.data;

      // Store outlet token securely
      await SecureStore.setItemAsync('outlet_token', accessToken);
      await SecureStore.setItemAsync('outlet_api_key', apiKey.trim());

      // Re-configure API client with outlet token
      configureApiClient(
        process.env['EXPO_PUBLIC_API_URL'] ?? 'http://localhost:3000',
        () => accessToken,
      );

      pairOutlet(outlet.id, outlet.name, outlet.syncIntervalSeconds);
      Alert.alert('Paired!', `Connected to ${outlet.name}`);
      router.replace('/(tabs)/outlet');
    } catch {
      Alert.alert('Pairing Failed', 'Invalid API key or outlet not found.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Pair with Outlet</Text>
      <Text style={styles.subtitle}>
        Enter the outlet API key provided by the outlet administrator.
        Once paired, tickets will queue locally and sync to the central server.
      </Text>
      <TextInput
        style={styles.input}
        placeholder="Outlet API Key (UUID)"
        value={apiKey}
        onChangeText={setApiKey}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <TouchableOpacity style={styles.button} onPress={handlePair} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Pair Outlet</Text>}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, backgroundColor: '#fff' },
  title: { fontSize: 24, fontWeight: '700', color: '#1a1a2e', marginBottom: 8, marginTop: 40 },
  subtitle: { fontSize: 14, color: '#666', marginBottom: 32, lineHeight: 22 },
  input: {
    borderWidth: 1.5, borderColor: '#ddd', borderRadius: 12, padding: 16,
    fontSize: 14, marginBottom: 16, backgroundColor: '#f9f9f9', fontFamily: 'monospace',
  },
  button: { backgroundColor: '#e63946', borderRadius: 14, padding: 16, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
