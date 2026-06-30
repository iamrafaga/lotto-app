import { Tabs } from 'expo-router';

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: '#e63946' }}>
      <Tabs.Screen name="home" options={{ title: 'Home', tabBarLabel: 'Home' }} />
      <Tabs.Screen name="games" options={{ title: 'Games', tabBarLabel: 'Play' }} />
      <Tabs.Screen name="tickets" options={{ title: 'My Tickets', tabBarLabel: 'Tickets' }} />
      <Tabs.Screen name="outlet" options={{ title: 'Outlet', tabBarLabel: 'Outlet' }} />
    </Tabs>
  );
}
