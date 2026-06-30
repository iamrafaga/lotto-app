import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { MMKV } from 'react-native-mmkv';
import { v4 as uuidv4 } from 'uuid';
import type { PurchaseTicketPayload, QueuedTicket } from '@lotto/shared';
import { syncBatch } from '@lotto/api-client';

const storage = new MMKV({ id: 'ticket-queue' });
const mmkvStorage = {
  getItem: (key: string) => storage.getString(key) ?? null,
  setItem: (key: string, value: string) => storage.set(key, value),
  removeItem: (key: string) => storage.delete(key),
};

interface TicketQueueState {
  queue: QueuedTicket[];
  isSyncing: boolean;
  lastSyncAt: string | null;
  enqueue: (payload: PurchaseTicketPayload) => QueuedTicket;
  sync: (outletId: string, trigger?: 'auto' | 'manual') => Promise<void>;
  clearConfirmed: () => void;
}

export const useTicketQueueStore = create<TicketQueueState>()(
  persist(
    (set, get) => ({
      queue: [],
      isSyncing: false,
      lastSyncAt: null,

      enqueue: (payload) => {
        const item: QueuedTicket = {
          localId: uuidv4(),
          idempotencyKey: payload.idempotencyKey,
          payload,
          queuedAt: new Date().toISOString(),
          status: 'pending',
        };
        set((s) => ({ queue: [...s.queue, item] }));
        return item;
      },

      sync: async (outletId, trigger = 'auto') => {
        const pending = get().queue.filter((q) => q.status === 'pending');
        if (pending.length === 0 || get().isSyncing) return;

        set({ isSyncing: true });

        // Mark all pending as syncing
        set((s) => ({
          queue: s.queue.map((q) =>
            q.status === 'pending' ? { ...q, status: 'syncing' } : q,
          ),
        }));

        try {
          const batchId = uuidv4();
          const response = await syncBatch({
            batchId,
            outletId,
            tickets: pending.map((q) => q.payload),
          });

          const resultMap = new Map(
            response.data.results.map((r) => [r.idempotencyKey, r]),
          );

          set((s) => ({
            queue: s.queue.map((q) => {
              const result = resultMap.get(q.idempotencyKey);
              if (!result) return q;
              return {
                ...q,
                status: result.status === 'confirmed' ? 'confirmed' : 'failed',
                failureReason: result.reason,
              };
            }),
            lastSyncAt: new Date().toISOString(),
          }));
        } catch (err) {
          // Revert syncing → pending so retry is possible
          set((s) => ({
            queue: s.queue.map((q) =>
              q.status === 'syncing' ? { ...q, status: 'pending' } : q,
            ),
          }));
          throw err;
        } finally {
          set({ isSyncing: false });
        }
      },

      clearConfirmed: () =>
        set((s) => ({ queue: s.queue.filter((q) => q.status !== 'confirmed') })),
    }),
    {
      name: 'ticket-queue',
      storage: createJSONStorage(() => mmkvStorage),
    },
  ),
);
