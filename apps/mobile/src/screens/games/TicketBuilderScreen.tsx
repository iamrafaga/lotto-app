import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  Alert, ActivityIndicator,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { v4 as uuidv4 } from 'uuid';
import { useQuery } from '@tanstack/react-query';
import { purchaseTicket, getRecommendations } from '@lotto/api-client';
import { GAME_CONFIGS, GameType, BetType, PaymentMethod, ConnectivityMode } from '@lotto/shared';
import { useConnectivityStore } from '../../stores/connectivityStore.js';

export default function TicketBuilderScreen() {
  const { drawId, gameType } = useLocalSearchParams<{ drawId: string; gameType: string }>();
  const config = GAME_CONFIGS[gameType as GameType];
  const [selectedNumbers, setSelectedNumbers] = useState<number[]>([]);
  const [betType, setBetType] = useState<BetType>(BetType.REGULAR);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.GCASH);
  const [submitting, setSubmitting] = useState(false);
  const mode = useConnectivityStore((s) => s.mode);

  const { data: recData, refetch: getRecommendation, isFetching: recLoading } = useQuery({
    queryKey: ['recommendation', gameType],
    queryFn: () => getRecommendations(gameType as GameType, 'balanced', config.pickCount),
    enabled: false,
  });

  const [min, max] = config.numberRange;
  const numbers = Array.from({ length: max - min + 1 }, (_, i) => i + min);

  const toggleNumber = (n: number) => {
    setSelectedNumbers((prev) => {
      if (prev.includes(n)) return prev.filter((x) => x !== n);
      if (prev.length >= config.pickCount) return prev;
      return [...prev, n].sort((a, b) => a - b);
    });
  };

  const applyRecommendation = () => {
    if (recData?.data?.numbers) setSelectedNumbers(recData.data.numbers);
  };

  const handleSubmit = async () => {
    if (selectedNumbers.length !== config.pickCount) {
      Alert.alert('Incomplete', `Please pick exactly ${config.pickCount} numbers.`);
      return;
    }

    setSubmitting(true);
    try {
      const result = purchaseTicket({
        drawId,
        gameType: gameType as GameType,
        selectedNumbers,
        betType,
        idempotencyKey: uuidv4(),
        paymentMethod: mode === ConnectivityMode.OUTLET ? PaymentMethod.CASH : paymentMethod,
      });

      if (mode === ConnectivityMode.OUTLET) {
        Alert.alert('Queued', 'Ticket added to outlet queue. Sync when ready.');
        router.back();
        return;
      }

      const ticket = await (result as Promise<{ data: { id: string } }>);
      router.push({ pathname: '/payment', params: { ticketId: ticket.data.id, paymentMethod } });
    } catch {
      Alert.alert('Error', 'Failed to submit ticket. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>{config.label}</Text>
      <Text style={styles.subtitle}>
        Pick {config.pickCount} numbers from {min}–{max}
      </Text>

      {/* Recommendation button */}
      <View style={styles.recRow}>
        <TouchableOpacity style={styles.recButton} onPress={() => { void getRecommendation(); }}>
          {recLoading ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.recButtonText}>✨ Suggest Numbers</Text>}
        </TouchableOpacity>
        {recData?.data && (
          <TouchableOpacity style={styles.applyButton} onPress={applyRecommendation}>
            <Text style={styles.applyButtonText}>Apply</Text>
          </TouchableOpacity>
        )}
      </View>
      {recData?.data && (
        <Text style={styles.recExplanation}>{recData.data.explanation}</Text>
      )}

      {/* Number grid */}
      <View style={styles.grid}>
        {numbers.map((n) => {
          const selected = selectedNumbers.includes(n);
          return (
            <TouchableOpacity
              key={n}
              style={[styles.numBall, selected && styles.numBallSelected]}
              onPress={() => toggleNumber(n)}
            >
              <Text style={[styles.numText, selected && styles.numTextSelected]}>{n}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Selected numbers display */}
      <View style={styles.selectedRow}>
        {selectedNumbers.map((n) => (
          <View key={n} style={styles.selectedBall}>
            <Text style={styles.selectedBallText}>{n}</Text>
          </View>
        ))}
        {Array.from({ length: config.pickCount - selectedNumbers.length }).map((_, i) => (
          <View key={`empty-${i}`} style={styles.emptyBall} />
        ))}
      </View>

      {/* Bet type */}
      {config.supportsBetType && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Bet Type</Text>
          <View style={styles.optionRow}>
            {[BetType.REGULAR, BetType.RAMBOL].map((bt) => (
              <TouchableOpacity
                key={bt}
                style={[styles.option, betType === bt && styles.optionSelected]}
                onPress={() => setBetType(bt)}
              >
                <Text style={[styles.optionText, betType === bt && styles.optionTextSelected]}>
                  {bt.charAt(0).toUpperCase() + bt.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {/* Payment method (only in direct mode) */}
      {mode === ConnectivityMode.DIRECT && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Payment Method</Text>
          <View style={styles.optionRow}>
            {[PaymentMethod.GCASH, PaymentMethod.CREDIT_CARD, PaymentMethod.DEBIT_CARD].map((pm) => (
              <TouchableOpacity
                key={pm}
                style={[styles.option, paymentMethod === pm && styles.optionSelected]}
                onPress={() => setPaymentMethod(pm)}
              >
                <Text style={[styles.optionText, paymentMethod === pm && styles.optionTextSelected]}>
                  {pm === PaymentMethod.GCASH ? 'GCash' : pm === PaymentMethod.CREDIT_CARD ? 'Credit' : 'Debit'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {mode === ConnectivityMode.OUTLET && (
        <View style={styles.outletBadge}>
          <Text style={styles.outletBadgeText}>🏪 Outlet Mode — Cash payment</Text>
        </View>
      )}

      <TouchableOpacity
        style={[styles.submitButton, selectedNumbers.length !== config.pickCount && styles.submitButtonDisabled]}
        onPress={handleSubmit}
        disabled={submitting || selectedNumbers.length !== config.pickCount}
      >
        {submitting
          ? <ActivityIndicator color="#fff" />
          : <Text style={styles.submitButtonText}>
              {mode === ConnectivityMode.OUTLET ? 'Add to Queue' : `Buy Ticket — ₱${config.minBet}`}
            </Text>
        }
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 16, paddingBottom: 40 },
  title: { fontSize: 22, fontWeight: '700', color: '#1a1a2e', marginBottom: 4 },
  subtitle: { fontSize: 14, color: '#666', marginBottom: 16 },
  recRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  recButton: { backgroundColor: '#7b2d8b', borderRadius: 10, paddingHorizontal: 16, paddingVertical: 10 },
  recButtonText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  applyButton: { backgroundColor: '#2ec4b6', borderRadius: 10, paddingHorizontal: 16, paddingVertical: 10 },
  applyButtonText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  recExplanation: { fontSize: 12, color: '#666', marginBottom: 12, fontStyle: 'italic' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  numBall: {
    width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: '#ddd',
    justifyContent: 'center', alignItems: 'center', backgroundColor: '#f9f9f9',
  },
  numBallSelected: { backgroundColor: '#e63946', borderColor: '#e63946' },
  numText: { fontSize: 14, fontWeight: '600', color: '#333' },
  numTextSelected: { color: '#fff' },
  selectedRow: { flexDirection: 'row', gap: 8, marginBottom: 24, justifyContent: 'center' },
  selectedBall: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: '#e63946',
    justifyContent: 'center', alignItems: 'center',
  },
  selectedBallText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  emptyBall: {
    width: 40, height: 40, borderRadius: 20,
    borderWidth: 2, borderColor: '#ddd', borderStyle: 'dashed',
  },
  section: { marginBottom: 20 },
  sectionLabel: { fontSize: 14, fontWeight: '600', color: '#444', marginBottom: 8 },
  optionRow: { flexDirection: 'row', gap: 8 },
  option: {
    flex: 1, padding: 10, borderRadius: 10, borderWidth: 1.5, borderColor: '#ddd',
    alignItems: 'center',
  },
  optionSelected: { borderColor: '#e63946', backgroundColor: '#fff5f5' },
  optionText: { fontSize: 13, color: '#555', fontWeight: '500' },
  optionTextSelected: { color: '#e63946', fontWeight: '700' },
  outletBadge: { backgroundColor: '#fff3cd', borderRadius: 10, padding: 12, marginBottom: 16 },
  outletBadgeText: { fontSize: 13, color: '#856404', fontWeight: '600' },
  submitButton: {
    backgroundColor: '#e63946', borderRadius: 14, padding: 18,
    alignItems: 'center', marginTop: 8,
  },
  submitButtonDisabled: { backgroundColor: '#ccc' },
  submitButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
