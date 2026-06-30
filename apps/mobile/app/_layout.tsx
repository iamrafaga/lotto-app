import { Stack } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import { configureApiClient } from '@lotto/api-client';
import { useAuthStore } from '../src/stores/authStore.js';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 2, staleTime: 30_000 } },
});

export default function RootLayout() {
  const accessToken = useAuthStore((s) => s.accessToken);

  useEffect(() => {
    configureApiClient(
      process.env['EXPO_PUBLIC_API_URL'] ?? 'http://localhost:3000',
      () => useAuthStore.getState().accessToken,
    );
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <Stack>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="ticket-builder" options={{ title: 'Build Ticket' }} />
        <Stack.Screen name="payment" options={{ title: 'Payment' }} />
        <Stack.Screen name="outlet-pair" options={{ title: 'Pair Outlet' }} />
      </Stack>
    </QueryClientProvider>
  );
}
