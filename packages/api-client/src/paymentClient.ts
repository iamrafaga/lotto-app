import type { ApiResponse, PaymentInitResponse, PaymentMethod, Transaction } from '@lotto/shared';
import { apiPost, apiGet } from './base.js';

export function initiatePayment(ticketId: string, method: PaymentMethod) {
  return apiPost<ApiResponse<PaymentInitResponse>>('/api/v1/payments/initiate', {
    ticketId,
    method,
  });
}

export function getPaymentStatus(paymentId: string) {
  return apiGet<ApiResponse<Transaction>>(`/api/v1/payments/${paymentId}/status`);
}
