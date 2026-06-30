import { View, Text, FlatList, StyleSheet, ActivityIndicator } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { getMyTickets } from '@lotto/api-client';
import type { Ticket } from '@lotto/shared';

function TicketCard({ ticket }: { ticket: Ticket }) {
  const statusColor = {
    pending: '#856404', confirmed: '#155724', cancelled: '#721c24', claimed: '#004085',
  }[ticket.status] ?? '#333';

  return (
    <View style={styles.card}>
      <View style={styles.cardRow}>
        <Text style={styles.gameType}>{ticket.gameType}</Text>
        <Text style={[styles.status, { color: statusColor }]}>{ticket.status.toUpperCase()}</Text>
      </View>
      <Text style={styles.numbers}>{ticket.selectedNumbers.join(' - ')}</Text>
      <Text style={styles.amount}>₱{ticket.amount}</Text>
      <Text style={styles.date}>{new Date(ticket.createdAt).toLocaleDateString()}</Text>
    </View>
  );
}

export default function TicketsScreen() {
  const { data, isLoading } = useQuery({
    queryKey: ['my-tickets'],
    queryFn: () => getMyTickets(),
  });

  if (isLoading) return <View style={styles.center}><ActivityIndicator size="large" color="#e63946" /></View>;

  const tickets = (data as { data: Ticket[] })?.data ?? [];

  return (
    <View style={styles.container}>
      <Text style={styles.header}>My Tickets</Text>
      <FlatList
        data={tickets}
        keyExtractor={(t) => t.id}
        renderItem={({ item }) => <TicketCard ticket={item} />}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.empty}>No tickets yet. Go play!</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { fontSize: 22, fontWeight: '700', padding: 16, color: '#1a1a2e' },
  list: { paddingHorizontal: 16, paddingBottom: 24 },
  card: {
    backgroundColor: '#fff', borderRadius: 14, padding: 16, marginBottom: 10,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6, elevation: 1,
  },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  gameType: { fontWeight: '700', fontSize: 15, color: '#1a1a2e' },
  status: { fontSize: 12, fontWeight: '700' },
  numbers: { fontSize: 18, fontWeight: '600', color: '#e63946', marginBottom: 6 },
  amount: { fontSize: 13, color: '#2ec4b6', fontWeight: '600' },
  date: { fontSize: 11, color: '#aaa', marginTop: 4 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  empty: { textAlign: 'center', color: '#888', marginTop: 60, fontSize: 16 },
});
