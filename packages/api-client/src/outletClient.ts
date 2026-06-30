import type { ApiResponse, OutletBatchPayload, BatchSyncResponse, Outlet } from '@lotto/shared';
import { apiPost, apiGet } from './base.js';

export function outletAuth(apiKey: string) {
  return apiPost<ApiResponse<{ accessToken: string; outlet: Outlet }>>(
    '/api/v1/outlet/auth',
    { apiKey },
  );
}

export function syncBatch(payload: OutletBatchPayload) {
  return apiPost<ApiResponse<BatchSyncResponse>>('/api/v1/outlet/tickets/batch', payload);
}

export function getOutletSyncStatus() {
  return apiGet('/api/v1/outlet/sync/status');
}
