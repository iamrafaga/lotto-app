import type { ApiResponse, User } from '@lotto/shared';
import { apiPost } from './base.js';

export interface OtpSendPayload { phone: string }
export interface OtpVerifyPayload { phone: string; otp: string }
export interface LoginResponse { accessToken: string; refreshToken: string; user: User }

export function sendOtp(payload: OtpSendPayload) {
  return apiPost<ApiResponse<{ sent: boolean }>>('/api/v1/auth/otp/send', payload);
}

export function verifyOtp(payload: OtpVerifyPayload) {
  return apiPost<ApiResponse<LoginResponse>>('/api/v1/auth/otp/verify', payload);
}

export function refreshToken(token: string) {
  return apiPost<ApiResponse<{ accessToken: string }>>('/api/v1/auth/refresh', {
    refreshToken: token,
  });
}

export function logout() {
  return apiPost<ApiResponse<{ ok: boolean }>>('/api/v1/auth/logout', {});
}
