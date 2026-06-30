import { Redirect } from 'expo-router';
import { useAuthStore } from '../src/stores/authStore.js';

export default function Index() {
  const user = useAuthStore((s) => s.user);
  return user ? <Redirect href="/(tabs)/home" /> : <Redirect href="/login" />;
}
