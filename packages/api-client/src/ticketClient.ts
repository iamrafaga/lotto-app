import type {
  PurchaseTicketPayload,
  Ticket,
  QueuedTicket,
  ApiResponse,
} from '@lotto/shared';
import { ConnectivityMode } from '@lotto/shared';
import { apiPost, apiGet } from './base.js';

// These are set by the mobile/web apps at startup to wire in their stores.
// Using function references avoids circular imports and keeps this package
// free of Zustand / React Native dependencies.
type EnqueueFn = (payload: PurchaseTicketPayload) => QueuedTicket;
type GetModeFn = () => ConnectivityMode;

let _getMode: GetModeFn = () => ConnectivityMode.DIRECT;
let _enqueue: EnqueueFn | null = null;

export function configureTicketClient(getMode: GetModeFn, enqueue: EnqueueFn) {
  _getMode = getMode;
  _enqueue = enqueue;
}

export function purchaseTicket(
  payload: PurchaseTicketPayload,
): Promise<ApiResponse<Ticket>> | QueuedTicket {
  if (_getMode() === ConnectivityMode.OUTLET) {
    if (!_enqueue) throw new Error('Outlet enqueue function not configured');
    return _enqueue(payload);
  }
  return apiPost<ApiResponse<Ticket>>('/api/v1/tickets', payload);
}

export function getMyTickets() {
  return apiGet<ApiResponse<Ticket[]>>('/api/v1/tickets/my');
}

export function getTicket(id: string) {
  return apiGet<ApiResponse<Ticket>>(`/api/v1/tickets/${id}`);
}

export function getActiveDraws() {
  return apiGet('/api/v1/draws/active');
}
