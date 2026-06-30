import type { FastifyPluginAsync } from 'fastify';
import { eq, and } from 'drizzle-orm';
import { z } from 'zod';
import { tickets, draws, transactions } from '../../db/schema/index.js';
import { GameType, BetType, PaymentMethod } from '@lotto/shared';
import { getGameConfig, isValidTicket } from '@lotto/shared';

const purchaseSchema = z.object({
  drawId: z.string().uuid(),
  gameType: z.nativeEnum(GameType),
  selectedNumbers: z.array(z.number().int()).min(2).max(6),
  betType: z.nativeEnum(BetType).default(BetType.REGULAR),
  idempotencyKey: z.string().uuid(),
  paymentMethod: z.nativeEnum(PaymentMethod),
});

const ticketsRoutes: FastifyPluginAsync = async (fastify) => {
  // Auth guard for all ticket routes
  fastify.addHook('onRequest', async (req, reply) => {
    try {
      await req.jwtVerify();
    } catch {
      reply.status(401).send({ error: 'Unauthorized', code: 'UNAUTHORIZED' });
    }
  });

  // POST /api/v1/tickets — purchase ticket (direct mode)
  fastify.post('/', async (req, reply) => {
    const body = purchaseSchema.parse(req.body);
    const userId = (req.user as { sub: string }).sub;

    // Validate number selection for game type
    if (!isValidTicket(body.gameType, body.selectedNumbers)) {
      return reply.status(400).send({
        error: 'Invalid number selection for game type',
        code: 'INVALID_NUMBERS',
      });
    }

    // Check draw is open and not past close time
    const [draw] = await fastify.db
      .select()
      .from(draws)
      .where(and(eq(draws.id, body.drawId), eq(draws.status, 'open')))
      .limit(1);

    if (!draw) {
      return reply.status(400).send({ error: 'Draw is not open', code: 'DRAW_CLOSED' });
    }

    if (new Date() > new Date(draw.closeTime)) {
      return reply.status(400).send({ error: 'Draw is past close time', code: 'DRAW_CLOSED' });
    }

    // Idempotency check
    const [existing] = await fastify.db
      .select()
      .from(tickets)
      .where(eq(tickets.idempotencyKey, body.idempotencyKey))
      .limit(1);

    if (existing) return reply.send({ data: existing });

    const config = getGameConfig(body.gameType);
    const amount = config.minBet.toString();

    const [ticket] = await fastify.db
      .insert(tickets)
      .values({
        idempotencyKey: body.idempotencyKey,
        userId,
        drawId: body.drawId,
        gameType: body.gameType,
        selectedNumbers: body.selectedNumbers,
        betType: body.betType,
        amount,
        postedBy: 'direct',
        status: body.paymentMethod === PaymentMethod.CASH ? 'confirmed' : 'pending',
        confirmedAt: body.paymentMethod === PaymentMethod.CASH ? new Date() : null,
      })
      .returning();

    // Create pending transaction
    await fastify.db.insert(transactions).values({
      ticketId: ticket.id,
      userId,
      paymentMethod: body.paymentMethod,
      amount,
      status: body.paymentMethod === PaymentMethod.CASH ? 'paid' : 'pending',
    });

    return reply.status(201).send({ data: ticket });
  });

  // GET /api/v1/tickets/my
  fastify.get('/my', async (req, reply) => {
    const userId = (req.user as { sub: string }).sub;
    const myTickets = await fastify.db
      .select()
      .from(tickets)
      .where(eq(tickets.userId, userId));
    return reply.send({ data: myTickets });
  });

  // GET /api/v1/tickets/:id
  fastify.get<{ Params: { id: string } }>('/:id', async (req, reply) => {
    const userId = (req.user as { sub: string }).sub;
    const [ticket] = await fastify.db
      .select()
      .from(tickets)
      .where(and(eq(tickets.id, req.params.id), eq(tickets.userId, userId)))
      .limit(1);

    if (!ticket) return reply.status(404).send({ error: 'Ticket not found', code: 'NOT_FOUND' });
    return reply.send({ data: ticket });
  });
};

export default ticketsRoutes;
