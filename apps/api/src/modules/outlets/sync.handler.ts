import type { FastifyPluginAsync } from 'fastify';
import { eq, and } from 'drizzle-orm';
import { z } from 'zod';
import { tickets, draws, transactions, outlets, outletSyncBatches } from '../../db/schema/index.js';
import { GameType, BetType, SyncTrigger } from '@lotto/shared';
import { getGameConfig, isValidTicket } from '@lotto/shared';
import type { TicketSyncResult } from '@lotto/shared';
import { v4 as uuidv4 } from 'uuid';

const outletAuthSchema = z.object({ apiKey: z.string() });

const batchTicketSchema = z.object({
  drawId: z.string().uuid(),
  gameType: z.nativeEnum(GameType),
  selectedNumbers: z.array(z.number().int()).min(2).max(6),
  betType: z.nativeEnum(BetType).default(BetType.REGULAR),
  idempotencyKey: z.string().uuid(),
});

const batchSchema = z.object({
  batchId: z.string().uuid(),
  outletId: z.string().uuid(),
  syncTriggeredBy: z.enum(['auto', 'manual']).default('auto'),
  tickets: z.array(batchTicketSchema).min(1).max(500),
});

const outletRoutes: FastifyPluginAsync = async (fastify) => {
  // POST /api/v1/outlet/auth — outlet device authenticates with its API key
  fastify.post('/auth', async (req, reply) => {
    const { apiKey } = outletAuthSchema.parse(req.body);

    const [outlet] = await fastify.db
      .select()
      .from(outlets)
      .where(and(eq(outlets.apiKey, apiKey), eq(outlets.status, 'active')))
      .limit(1);

    if (!outlet) {
      return reply.status(401).send({ error: 'Invalid API key', code: 'INVALID_API_KEY' });
    }

    const accessToken = fastify.jwt.sign(
      { sub: outlet.operatorUserId, outletId: outlet.id, type: 'outlet' },
      { expiresIn: '24h' },
    );

    return reply.send({ data: { accessToken, outlet } });
  });

  // POST /api/v1/outlet/tickets/batch — bulk upload from outlet queue
  fastify.post('/tickets/batch', {
    onRequest: async (req, reply) => {
      try {
        await req.jwtVerify();
        const payload = req.user as { type?: string };
        if (payload.type !== 'outlet') {
          reply.status(403).send({ error: 'Outlet token required', code: 'FORBIDDEN' });
        }
      } catch {
        reply.status(401).send({ error: 'Unauthorized', code: 'UNAUTHORIZED' });
      }
    },
  }, async (req, reply) => {
    const body = batchSchema.parse(req.body);
    const outletToken = req.user as { outletId: string };

    // Verify outletId matches token
    if (body.outletId !== outletToken.outletId) {
      return reply.status(403).send({ error: 'Outlet ID mismatch', code: 'FORBIDDEN' });
    }

    const batchRecord = await fastify.db
      .insert(outletSyncBatches)
      .values({
        outletId: body.outletId,
        batchPayload: body as unknown as Record<string, unknown>,
        ticketCount: body.tickets.length,
        syncTriggeredBy: body.syncTriggeredBy as SyncTrigger,
        status: 'processing',
      })
      .returning();

    const results: TicketSyncResult[] = [];
    const now = new Date();

    for (const t of body.tickets) {
      // Idempotency — already processed ticket
      const [existing] = await fastify.db
        .select()
        .from(tickets)
        .where(eq(tickets.idempotencyKey, t.idempotencyKey))
        .limit(1);

      if (existing) {
        results.push({ idempotencyKey: t.idempotencyKey, status: 'confirmed', ticketId: existing.id });
        continue;
      }

      // Validate draw is still open
      const [draw] = await fastify.db
        .select()
        .from(draws)
        .where(eq(draws.id, t.drawId))
        .limit(1);

      if (!draw || draw.status !== 'open' || now > new Date(draw.closeTime)) {
        results.push({ idempotencyKey: t.idempotencyKey, status: 'rejected', reason: 'DRAW_CLOSED' });
        continue;
      }

      // Validate numbers
      if (!isValidTicket(t.gameType, t.selectedNumbers)) {
        results.push({ idempotencyKey: t.idempotencyKey, status: 'rejected', reason: 'INVALID_NUMBERS' });
        continue;
      }

      const config = getGameConfig(t.gameType);
      const [ticket] = await fastify.db
        .insert(tickets)
        .values({
          idempotencyKey: t.idempotencyKey,
          outletId: body.outletId,
          drawId: t.drawId,
          gameType: t.gameType,
          selectedNumbers: t.selectedNumbers,
          betType: t.betType,
          amount: config.minBet.toString(),
          postedBy: 'outlet',
          status: 'confirmed',
          confirmedAt: now,
        })
        .returning();

      await fastify.db.insert(transactions).values({
        ticketId: ticket.id,
        outletId: body.outletId,
        paymentMethod: 'cash',
        amount: config.minBet.toString(),
        status: 'paid',
      });

      results.push({ idempotencyKey: t.idempotencyKey, status: 'confirmed', ticketId: ticket.id });
    }

    // Update batch record
    const hasFailures = results.some((r) => r.status === 'rejected');
    const allFailed = results.every((r) => r.status === 'rejected');
    await fastify.db
      .update(outletSyncBatches)
      .set({
        completedAt: now,
        status: allFailed ? 'failed' : hasFailures ? 'partial_failure' : 'success',
      })
      .where(eq(outletSyncBatches.id, batchRecord[0].id));

    // Update outlet last synced
    await fastify.db
      .update(outlets)
      .set({ lastSyncedAt: now })
      .where(eq(outlets.id, body.outletId));

    return reply.send({
      data: { batchId: body.batchId, results, syncedAt: now.toISOString() },
    });
  });

  // GET /api/v1/outlet/sync/status
  fastify.get('/sync/status', {
    onRequest: async (req, reply) => {
      try { await req.jwtVerify(); } catch {
        reply.status(401).send({ error: 'Unauthorized', code: 'UNAUTHORIZED' });
      }
    },
  }, async (req, reply) => {
    const outletToken = req.user as { outletId: string };
    const [outlet] = await fastify.db
      .select()
      .from(outlets)
      .where(eq(outlets.id, outletToken.outletId))
      .limit(1);

    const activeDraws = await fastify.db
      .select()
      .from(draws)
      .where(eq(draws.status, 'open'));

    return reply.send({
      data: {
        outlet,
        activeDraws,
        serverTime: new Date().toISOString(),
      },
    });
  });
};

export default outletRoutes;
