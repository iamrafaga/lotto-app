import React from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { getActiveDraws } from '@lotto/api-client';
import { GAME_CONFIGS } from '@lotto/shared';
import type { GameType, Draw } from '@lotto/shared';

function GameCard({ draw }: { draw: Draw }) {
  const config = GAME_CONFIGS[draw.gameType as GameType];
  const closeTime = new Date(draw.closeTime);
  const isClosingSoon = closeTime.getTime() - Date.now() < 30 * 60 * 1000;

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push({ pathname: '/ticket-builder', params: { drawId: draw.id, gameType: draw.gameType } })}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.gameName}>{config?.label ?? draw.gameType}</Text>
        {isClosingSoon && <Text style={styles.closingSoon}>Closing soon!</Text>}
      </View>
      <Text style={styles.drawInfo}>
        Draw: {draw.drawDate} at {draw.drawTime}
      </Text>
      <Text style={styles.closeInfo}>
        Closes: {closeTime.toLocaleTimeString()}
      </Text>
      <Text style={styles.pickInfo}>
        Pick {config?.pickCount} numbers from {config?.numberRange[0]}–{config?.numberRange[1]}
      </Text>
      <Text style={styles.betAmount}>₱{config?.minBet} per ticket</Text>
    </TouchableOpacity>
  );
}

export default function GameListScreen() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['active-draws'],
    queryFn: () => getActiveDraws(),
    refetchInterval: 60_000,
  });

  if (isLoading) return <View style={styles.center}><Text>Loading draws...</Text></View>;
  if (error) return <View style={styles.center}><Text>Failed to load draws.</Text></View>;

  const draws = (data as { data: Draw[] })?.data ?? [];

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Available Games</Text>
      <FlatList
        data={draws}
        keyExtractor={(d) => d.id}
        renderItem={({ item }) => <GameCard draw={item} />}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { fontSize: 22, fontWeight: '700', padding: 16, color: '#1a1a2e' },
  list: { paddingHorizontal: 16, paddingBottom: 24 },
  card: {
    backgroundColor: '#fff', borderRadius: 16, padding: 16,
    marginBottom: 12, shadowColor: '#000', shadowOpacity: 0.06,
    shadowRadius: 8, elevation: 2,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  gameName: { fontSize: 16, fontWeight: '700', color: '#1a1a2e' },
  closingSoon: { fontSize: 12, color: '#e63946', fontWeight: '600' },
  drawInfo: { fontSize: 13, color: '#444', marginBottom: 2 },
  closeInfo: { fontSize: 13, color: '#888', marginBottom: 6 },
  pickInfo: { fontSize: 13, color: '#555', marginBottom: 4 },
  betAmount: { fontSize: 15, fontWeight: '600', color: '#2ec4b6' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
