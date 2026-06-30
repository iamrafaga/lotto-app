// ─── Enums ────────────────────────────────────────────────────────────────────

export enum GameType {
  G6_42 = '6/42',
  G6_45 = '6/45',
  G6_49 = '6/49',
  G6_55 = '6/55',
  G6_58 = '6/58',
  D3 = '3D',
  D4 = '4D',
  EZ2 = 'EZ2',
  SUERTRES = 'Suertres',
}

export enum UserRole {
  CUSTOMER = 'customer',
  OUTLET_OPERATOR = 'outlet_operator',
  ADMIN = 'admin',
}

export enum KycStatus {
  PENDING = 'pending',
  VERIFIED = 'verified',
  REJECTED = 'rejected',
}

export enum DrawStatus {
  OPEN = 'open',
  CLOSED = 'closed',
  DRAWN = 'drawn',
  CANCELLED = 'cancelled',
}

export enum TicketStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  CANCELLED = 'cancelled',
  CLAIMED = 'claimed',
}

export enum BetType {
  REGULAR = 'regular',
  RAMBOL = 'rambol',
  SYSTEM = 'system',
}

export enum PaymentMethod {
  GCASH = 'gcash',
  DEBIT_CARD = 'debit_card',
  CREDIT_CARD = 'credit_card',
  CASH = 'cash',
}

export enum PaymentStatus {
  PENDING = 'pending',
  PAID = 'paid',
  FAILED = 'failed',
  REFUNDED = 'refunded',
}

export enum ConnectivityMode {
  DIRECT = 'direct',
  OUTLET = 'outlet',
}

export enum SyncTrigger {
  AUTO = 'auto',
  MANUAL = 'manual',
}

export enum SyncStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  SUCCESS = 'success',
  PARTIAL_FAILURE = 'partial_failure',
  FAILED = 'failed',
}

export enum PostedBy {
  DIRECT = 'direct',
  OUTLET = 'outlet',
}

// ─── Entities ─────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  phone: string;
  email: string | null;
  role: UserRole;
  kycStatus: KycStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Outlet {
  id: string;
  name: string;
  operatorUserId: string;
  address: string;
  syncIntervalSeconds: number;
  lastSyncedAt: string | null;
  status: 'active' | 'suspended';
}

export interface Draw {
  id: string;
  gameType: GameType;
  drawDate: string;
  drawTime: string;
  closeTime: string;
  winningNumbers: number[] | null;
  prizePool: number;
  status: DrawStatus;
}

export interface Ticket {
  id: string;
  idempotencyKey: string;
  userId: string | null;
  outletId: string | null;
  drawId: string;
  gameType: GameType;
  selectedNumbers: number[];
  betType: BetType;
  amount: number;
  isWinner: boolean;
  prizeAmount: number;
  status: TicketStatus;
  postedBy: PostedBy;
  createdAt: string;
  confirmedAt: string | null;
}

export interface Transaction {
  id: string;
  ticketId: string;
  userId: string | null;
  outletId: string | null;
  paymentMethod: PaymentMethod;
  paymentReference: string | null;
  amount: number;
  status: PaymentStatus;
  createdAt: string;
}

export interface OutletSyncBatch {
  id: string;
  outletId: string;
  ticketCount: number;
  syncTriggeredBy: SyncTrigger;
  startedAt: string;
  completedAt: string | null;
  status: SyncStatus;
  errorDetails: Record<string, unknown> | null;
}

export interface DrawHistory {
  id: string;
  gameType: GameType;
  drawDate: string;
  winningNumbers: number[];
  jackpotAmount: number;
  winnersCount: number;
}

// ─── API Payloads ──────────────────────────────────────────────────────────────

export interface PurchaseTicketPayload {
  drawId: string;
  gameType: GameType;
  selectedNumbers: number[];
  betType: BetType;
  idempotencyKey: string;
  paymentMethod: PaymentMethod;
}

export interface OutletBatchPayload {
  batchId: string;
  outletId: string;
  tickets: PurchaseTicketPayload[];
}

export interface InitiatePaymentPayload {
  ticketId: string;
  method: PaymentMethod;
}

export interface RecommendationQuery {
  gameType: GameType;
  strategy: 'hot' | 'cold' | 'balanced' | 'frequency' | 'pair';
  count: number;
}

// ─── API Responses ─────────────────────────────────────────────────────────────

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export interface ApiError {
  error: string;
  code: string;
  details?: unknown;
}

export interface TicketSyncResult {
  idempotencyKey: string;
  status: 'confirmed' | 'rejected';
  ticketId?: string;
  serial?: string;
  reason?: string;
}

export interface BatchSyncResponse {
  batchId: string;
  results: TicketSyncResult[];
  syncedAt: string;
}

export interface PaymentInitResponse {
  paymentId: string;
  method: PaymentMethod;
  redirectUrl?: string;
  status: PaymentStatus;
}

export interface RecommendationResponse {
  gameType: GameType;
  strategy: string;
  numbers: number[];
  explanation: string;
}

// ─── Outlet Queue (client-side) ───────────────────────────────────────────────

export type QueuedTicketStatus = 'pending' | 'syncing' | 'confirmed' | 'failed';

export interface QueuedTicket {
  localId: string;
  idempotencyKey: string;
  payload: PurchaseTicketPayload;
  queuedAt: string;
  status: QueuedTicketStatus;
  failureReason?: string;
}
