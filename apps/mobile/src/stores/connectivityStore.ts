import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { MMKV } from 'react-native-mmkv';
import { ConnectivityMode } from '@lotto/shared';
import { configureTicketClient } from '@lotto/api-client';
import { useTicketQueueStore } from './ticketQueueStore.js';

const storage = new MMKV({ id: 'connectivity-store' });
const mmkvStorage = {
  getItem: (key: string) => storage.getString(key) ?? null,
  setItem: (key: string, value: string) => storage.set(key, value),
  removeItem: (key: string) => storage.delete(key),
};

interface ConnectivityState {
  mode: ConnectivityMode;
  outletId: string | null;
  outletName: string | null;
  syncIntervalSeconds: number;
  pairOutlet: (outletId: string, outletName: string, syncInterval: number) => void;
  unpairOutlet: () => void;
}

export const useConnectivityStore = create<ConnectivityState>()(
  persist(
    (set, get) => ({
      mode: ConnectivityMode.DIRECT,
      outletId: null,
      outletName: null,
      syncIntervalSeconds: 300,
      pairOutlet: (outletId, outletName, syncInterval) => {
        set({ mode: ConnectivityMode.OUTLET, outletId, outletName, syncIntervalSeconds: syncInterval });
        // Wire api-client to use the outlet queue
        configureTicketClient(
          () => get().mode,
          useTicketQueueStore.getState().enqueue,
        );
      },
      unpairOutlet: () => {
        set({ mode: ConnectivityMode.DIRECT, outletId: null, outletName: null });
        configureTicketClient(() => ConnectivityMode.DIRECT, () => { throw new Error('Not in outlet mode'); });
      },
    }),
    {
      name: 'connectivity',
      storage: createJSONStorage(() => mmkvStorage),
    },
  ),
);
