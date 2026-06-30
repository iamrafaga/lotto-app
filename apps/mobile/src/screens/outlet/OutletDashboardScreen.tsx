import React, { useEffect } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, Alert, ActivityIndicator,
} from 'react-native';
import { useConnectivityStore } from '../../stores/connectivityStore.js';
import { useTicketQueueStore } from '../../stores/ticketQueueStore.js';
import type { QueuedTicket } from '@lotto/shared';

function QueueItem({ item }: { item: QueuedTicket }) {
  const statusColor = {
    pending: '#856404',
    syncing: '#0c5460',
    confirmed: '#155724',
    failed: '#721c24',
  }[item.status];

  return (
    <View style={styles.queueItem}>
      <Text style={styles.queueNumbers}>{item.payload.selectedNumbers.join(' - ')}</Text>
      <Text style={styles.queueGame}>{item.payload.gameType}</Text>
      <Text style={[styles.queueStatus, { color: statusColor }]}>{item.status.toUpperCase()}</Text>
      {item.failureReason && <Text style={styles.queueError}>{item.failureReason}</Text>}
    </View>
  );
}

export default function OutletDashboardScreen() {
  const { outletId, outletName, syncIntervalSeconds, unpairOutlet } = useConnectivityStore();
  const { queue, isSyncing, lastSyncAt, sync, clearConfirmed } = useTicketQueueStore();

  const pendingCount = queue.filter((q) => q.status === 'pending').length;
  const confirmedCount = queue.filter((q) => q.status === 'confirmed').length;
  const failedCount = queue.filter((q) => q.status === 'failed').length;

  useEffect(() => {
    // Auto-sync on interval
    if (!outletId) return;
    const interval = setInterval(() => {
      void sync(outletId, 'auto').catch(() => {});
    }, syncIntervalSeconds * 1000);
    return () => clearInterval(interval);
  }, [outletId, syncIntervalSeconds, sync]);

  const handleManualSync = async () => {
    if (!outletId) return;
    try {
      await sync(outletId, 'manual');
      Alert.alert('Sync Complete', `${confirmedCount + pendingCount} tickets processed.`);
    } catch {
      Alert.alert('Sync Failed', 'Could not connect to server. Tickets remain queued.');
    }
  };

  const handleUnpair = () => {
    Alert.alert(
      'Unpair Outlet',
      'This will switch back to direct mode. Unsync\'d tickets will remain in queue.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Unpair', style: 'destructive', onPress: unpairOutlet },
      ],
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.outletName}>{outletName ?? 'Outlet Dashboard'}</Text>
          <Text style={styles.outletId}>ID: {outletId}</Text>
        </View>
        <TouchableOpacity onPress={handleUnpair} style={styles.unpairButton}>
          <Text style={styles.unpairText}>Unpair</Text>
        </TouchableOpacity>
      </View>

      {/* Stats */}
      <View style={styles.statsRow}>
        <View style={[styles.stat, { backgroundColor: '#fff3cd' }]}>
          <Text style={styles.statNum}>{pendingCount}</Text>
          <Text style={styles.statLabel}>Pending</Text>
        </View>
        <View style={[styles.stat, { backgroundColor: '#d4edda' }]}>
          <Text style={styles.statNum}>{confirmedCount}</Text>
          <Text style={styles.statLabel}>Confirmed</Text>
        </View>
        <View style={[styles.stat, { backgroundColor: '#f8d7da' }]}>
          <Text style={styles.statNum}>{failedCount}</Text>
          <Text style={styles.statLabel}>Failed</Text>
        </View>
      </View>

      {lastSyncAt && (
        <Text style={styles.lastSync}>
          Last sync: {new Date(lastSyncAt).toLocaleTimeString()}
        </Text>
      )}

      <View style={styles.syncRow}>
        <TouchableOpacity
          style={[styles.syncButton, (isSyncing || pendingCount === 0) && styles.syncButtonDisabled]}
          onPress={handleManualSync}
          disabled={isSyncing || pendingCount === 0}
        >
          {isSyncing
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.syncButtonText}>Sync Now ({pendingCount} pending)</Text>
          }
        </TouchableOpacity>

        {confirmedCount > 0 && (
          <TouchableOpacity style={styles.clearButton} onPress={clearConfirmed}>
            <Text style={styles.clearButtonText}>Clear Confirmed</Text>
          </TouchableOpacity>
        )}
      </View>

      <Text style={styles.queueHeader}>Queue</Text>
      <FlatList
        data={queue}
        keyExtractor={(q) => q.localId}
        renderItem={({ item }) => <QueueItem item={item} />}
        contentContainerStyle={styles.queueList}
        ListEmptyComponent={<Text style={styles.emptyText}>No tickets in queue</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 16, backgroundColor: '#1a1a2e',
  },
  outletName: { fontSize: 18, fontWeight: '700', color: '#fff' },
  outletId: { fontSize: 11, color: '#aaa' },
  unpairButton: { backgroundColor: '#e63946', borderRadius: 8, padding: 8 },
  unpairText: { color: '#fff', fontWeight: '600' },
  statsRow: { flexDirection: 'row', gap: 8, padding: 16 },
  stat: { flex: 1, borderRadius: 12, padding: 12, alignItems: 'center' },
  statNum: { fontSize: 24, fontWeight: '700', color: '#1a1a2e' },
  statLabel: { fontSize: 12, color: '#555' },
  lastSync: { fontSize: 12, color: '#888', paddingHorizontal: 16, marginBottom: 8 },
  syncRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 16 },
  syncButton: { flex: 1, backgroundColor: '#e63946', borderRadius: 12, padding: 14, alignItems: 'center' },
  syncButtonDisabled: { backgroundColor: '#ccc' },
  syncButtonText: { color: '#fff', fontWeight: '600' },
  clearButton: { backgroundColor: '#6c757d', borderRadius: 12, padding: 14, paddingHorizontal: 16 },
  clearButtonText: { color: '#fff', fontWeight: '600' },
  queueHeader: { fontSize: 16, fontWeight: '600', paddingHorizontal: 16, marginBottom: 8, color: '#333' },
  queueList: { paddingHorizontal: 16, paddingBottom: 24 },
  queueItem: {
    backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 8,
    flexDirection: 'row', alignItems: 'center', gap: 8,
  },
  queueNumbers: { flex: 1, fontWeight: '600', color: '#1a1a2e', fontSize: 15 },
  queueGame: { fontSize: 12, color: '#666' },
  queueStatus: { fontSize: 11, fontWeight: '700' },
  queueError: { fontSize: 10, color: '#721c24' },
  emptyText: { textAlign: 'center', color: '#888', marginTop: 40 },
});
