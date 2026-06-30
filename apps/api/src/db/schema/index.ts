import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  numeric,
  boolean,
  timestamp,
  date,
  time,
  jsonb,
  pgEnum,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// ─── Enums ────────────────────────────────────────────────────────────────────

export const userRoleEnum = pgEnum('user_role', ['customer', 'outlet_operator', 'admin']);
export const kycStatusEnum = pgEnum('kyc_status', ['pending', 'verified', 'rejected']);

export const gameTypeEnum = pgEnum('game_type', [
  '6/42', '6/45', '6/49', '6/55', '6/58', '3D', '4D', 'EZ2', 'Suertres',
]);

export const drawStatusEnum = pgEnum('draw_status', ['open', 'closed', 'drawn', 'cancelled']);

export const ticketStatusEnum = pgEnum('ticket_status', [
  'pending', 'confirmed', 'cancelled', 'claimed',
]);

export const betTypeEnum = pgEnum('bet_type', ['regular', 'rambol', 'system']);

export const paymentMethodEnum = pgEnum('payment_method', [
  'gcash', 'debit_card', 'credit_card', 'cash',
]);

export const paymentStatusEnum = pgEnum('payment_status', [
  'pending', 'paid', 'failed', 'refunded',
]);

export const outletStatusEnum = pgEnum('outlet_status', ['active', 'suspended']);

export const syncTriggerEnum = pgEnum('sync_trigger', ['auto', 'manual']);

export const syncStatusEnum = pgEnum('sync_status', [
  'pending', 'processing', 'success', 'partial_failure', 'failed',
]);

export const postedByEnum = pgEnum('posted_by', ['direct', 'outlet']);

// ─── Tables ───────────────────────────────────────────────────────────────────

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  phone: varchar('phone', { length: 20 }).notNull().unique(),
  email: varchar('email', { length: 255 }),
  passwordHash: varchar('password_hash', { length: 255 }),
  role: userRoleEnum('role').notNull().default('customer'),
  kycStatus: kycStatusEnum('kyc_status').notNull().default('pending'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const outlets = pgTable('outlets', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  operatorUserId: uuid('operator_user_id').notNull().references(() => users.id),
  address: text('address').notNull(),
  syncIntervalSeconds: integer('sync_interval_seconds').notNull().default(300),
  lastSyncedAt: timestamp('last_synced_at', { withTimezone: true }),
  status: outletStatusEnum('status').notNull().default('active'),
  apiKey: varchar('api_key', { length: 64 }).notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const draws = pgTable('draws', {
  id: uuid('id').primaryKey().defaultRandom(),
  gameType: gameTypeEnum('game_type').notNull(),
  drawDate: date('draw_date').notNull(),
  drawTime: time('draw_time').notNull(),
  closeTime: timestamp('close_time', { withTimezone: true }).notNull(),
  winningNumbers: integer('winning_numbers').array(),
  prizePool: numeric('prize_pool', { precision: 15, scale: 2 }).notNull().default('0'),
  status: drawStatusEnum('status').notNull().default('open'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  gameDrawDateIdx: index('draws_game_date_idx').on(t.gameType, t.drawDate),
  statusIdx: index('draws_status_idx').on(t.status),
}));

export const tickets = pgTable('tickets', {
  id: uuid('id').primaryKey().defaultRandom(),
  idempotencyKey: varchar('idempotency_key', { length: 36 }).notNull(),
  userId: uuid('user_id').references(() => users.id),
  outletId: uuid('outlet_id').references(() => outlets.id),
  drawId: uuid('draw_id').notNull().references(() => draws.id),
  gameType: gameTypeEnum('game_type').notNull(),
  selectedNumbers: integer('selected_numbers').array().notNull(),
  betType: betTypeEnum('bet_type').notNull().default('regular'),
  amount: numeric('amount', { precision: 10, scale: 2 }).notNull(),
  isWinner: boolean('is_winner').notNull().default(false),
  prizeAmount: numeric('prize_amount', { precision: 15, scale: 2 }).notNull().default('0'),
  status: ticketStatusEnum('status').notNull().default('pending'),
  postedBy: postedByEnum('posted_by').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
}, (t) => ({
  idempotencyIdx: uniqueIndex('tickets_idempotency_key_idx').on(t.idempotencyKey),
  userIdx: index('tickets_user_id_idx').on(t.userId),
  outletIdx: index('tickets_outlet_id_idx').on(t.outletId),
  drawIdx: index('tickets_draw_id_idx').on(t.drawId),
}));

export const transactions = pgTable('transactions', {
  id: uuid('id').primaryKey().defaultRandom(),
  ticketId: uuid('ticket_id').notNull().references(() => tickets.id),
  userId: uuid('user_id').references(() => users.id),
  outletId: uuid('outlet_id').references(() => outlets.id),
  paymentMethod: paymentMethodEnum('payment_method').notNull(),
  paymentReference: varchar('payment_reference', { length: 255 }),
  amount: numeric('amount', { precision: 10, scale: 2 }).notNull(),
  status: paymentStatusEnum('status').notNull().default('pending'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  ticketIdx: index('transactions_ticket_id_idx').on(t.ticketId),
}));

export const outletSyncBatches = pgTable('outlet_sync_batches', {
  id: uuid('id').primaryKey().defaultRandom(),
  outletId: uuid('outlet_id').notNull().references(() => outlets.id),
  batchPayload: jsonb('batch_payload').notNull(),
  ticketCount: integer('ticket_count').notNull(),
  syncTriggeredBy: syncTriggerEnum('sync_triggered_by').notNull(),
  startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  status: syncStatusEnum('status').notNull().default('pending'),
  errorDetails: jsonb('error_details'),
}, (t) => ({
  outletIdx: index('sync_batches_outlet_id_idx').on(t.outletId),
}));

export const drawHistory = pgTable('draw_history', {
  id: uuid('id').primaryKey().defaultRandom(),
  gameType: gameTypeEnum('game_type').notNull(),
  drawDate: date('draw_date').notNull(),
  winningNumbers: integer('winning_numbers').array().notNull(),
  jackpotAmount: numeric('jackpot_amount', { precision: 15, scale: 2 }).notNull(),
  winnersCount: integer('winners_count').notNull().default(0),
}, (t) => ({
  gameDateIdx: index('draw_history_game_date_idx').on(t.gameType, t.drawDate),
}));

export const otpCodes = pgTable('otp_codes', {
  id: uuid('id').primaryKey().defaultRandom(),
  phone: varchar('phone', { length: 20 }).notNull(),
  code: varchar('code', { length: 6 }).notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  usedAt: timestamp('used_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  phoneIdx: index('otp_phone_idx').on(t.phone),
}));
