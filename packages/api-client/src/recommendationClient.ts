import type { ApiResponse, RecommendationResponse, GameType } from '@lotto/shared';
import { apiGet } from './base.js';

export function getRecommendations(
  gameType: GameType,
  strategy: 'hot' | 'cold' | 'balanced' | 'frequency' | 'pair' = 'balanced',
  count = 6,
) {
  return apiGet<ApiResponse<RecommendationResponse>>(
    `/api/v1/recommendations/${encodeURIComponent(gameType)}?strategy=${strategy}&count=${count}`,
  );
}

export function getDrawHistory(gameType: GameType) {
  return apiGet(`/api/v1/recommendations/${encodeURIComponent(gameType)}/history`);
}
