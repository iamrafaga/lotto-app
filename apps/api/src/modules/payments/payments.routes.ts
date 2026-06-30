import type { FastifyPluginAsync } from 'fastify';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { transactions, tickets } from '../../db/schema/index.js';
import { PaymentMethod } from '@lotto/shared';
import crypto from 'crypto';

const initiateSchema = z.object({
  ticketId: z.string().uuid(),
  method: z.enum([PaymentMethod.GCASH, PaymentMethod.CREDIT_CARD, PaymentMethod.DEBIT_CARD]),
});

const PAYMONGO_SECRET = process.env['PAYMONGO_SECRET_KEY'] ?? '';
const PAYMONGO_WEBHOOK_SECRET = process.env['PAYMONGO_WEBHOOK_SECRET'] ?? '';
const PAYMONGO_BASE = 'https://api.paymongo.com/v1';

async function paymongoRequest(path: string, method: string, body?: unknown) {
  const auth = Buffer.from(`${PAYMONGO_SECRET}:`).toString('base64');
  const res = await fetch(`${PAYMONGO_BASE}${path}`, {
    method,
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(JSON.stringify(err));
  }
  return res.json();
}

const paymentsRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('onRequest', async (req, reply) => {
    // Exclude webhook from auth
    if (req.url?.includes('/webhook/')) return;
    try { await req.jwtVerify(); } catch {
      reply.status(401).send({ error: 'Unauthorized', code: 'UNAUTHORIZED' });
    }
  });

  // POST /api/v1/payments/initiate
  fastify.post('/initiate', async (req, reply) => {
    const { ticketId, method } = initiateSchema.parse(req.body);

    const [ticket] = await fastify.db
      .select()
      .from(tickets)
      .where(eq(tickets.id, ticketId))
      .limit(1);

    if (!ticket) return reply.status(404).send({ error: 'Ticket not found', code: 'NOT_FOUND' });

    const amountCents = Math.round(parseFloat(ticket.amount) * 100);

    if (method === PaymentMethod.GCASH) {
      const source = await paymongoRequest('/sources', 'POST', {
        data: {
          attributes: {
            amount: amountCents,
            currency: 'PHP',
            type: 'gcash',
            redirect: {
              success: `${process.env['APP_URL'] ?? 'http://localhost:3000'}/payment/success`,
              failed: `${process.env['APP_URL'] ?? 'http://localhost:3000'}/payment/failed`,
            },
          },
        },
      });

      const sourceData = (source as { data: { id: string; attributes: { redirect: { checkout_url: string } } } }).data;

      const [transaction] = await fastify.db
        .update(transactions)
        .set({ paymentReference: sourceData.id })
        .where(eq(transactions.ticketId, ticketId))
        .returning();

      return reply.send({
        data: {
          paymentId: transaction.id,
          method,
          redirectUrl: sourceData.attributes.redirect.checkout_url,
          status: 'pending',
        },
      });
    }

    // Card — create payment intent
    const intent = await paymongoRequest('/payment_intents', 'POST', {
      data: {
        attributes: {
          amount: amountCents,
          currency: 'PHP',
          payment_method_allowed: ['card'],
          capture_type: 'automatic',
        },
      },
    });

    const intentData = (intent as { data: { id: string; attributes: { client_key: string } } }).data;

    const [transaction] = await fastify.db
      .update(transactions)
      .set({ paymentReference: intentData.id })
      .where(eq(transactions.ticketId, ticketId))
      .returning();

    return reply.send({
      data: {
        paymentId: transaction.id,
        method,
        clientKey: intentData.attributes.client_key,
        status: 'pending',
      },
    });
  });

  // POST /api/v1/payments/webhook/paymongo — signature-verified
  fastify.post('/webhook/paymongo', {
    config: { rawBody: true },
  }, async (req, reply) => {
    const signature = req.headers['paymongo-signature'] as string;
    if (!signature) return reply.status(400).send({ error: 'Missing signature' });

    const rawBody = (req as unknown as { rawBody: Buffer }).rawBody?.toString() ?? JSON.stringify(req.body);
    const [, tPart, te1Part] = signature.split(',').map((s) => s.split('='));
    const t = tPart?.[1] ?? '';
    const expected = crypto
      .createHmac('sha256', PAYMONGO_WEBHOOK_SECRET)
      .update(`${t}.${rawBody}`)
      .digest('hex');

    if (expected !== te1Part?.[1]) {
      return reply.status(400).send({ error: 'Invalid signature' });
    }

    const event = req.body as { data: { attributes: { type: string; data: { attributes: { status: string; payment_intent_id?: string; source?: { id: string } } } } } };
    const { type, data } = event.data.attributes;

    if (type === 'source.chargeable' || type === 'payment.paid') {
      const ref = data.attributes.payment_intent_id ?? data.attributes.source?.id;
      if (ref) {
        await fastify.db
          .update(transactions)
          .set({ status: 'paid' })
          .where(eq(transactions.paymentReference, ref));

        // Confirm the associated ticket
        const [txn] = await fastify.db
          .select()
          .from(transactions)
          .where(eq(transactions.paymentReference, ref))
          .limit(1);

        if (txn) {
          await fastify.db
            .update(tickets)
            .set({ status: 'confirmed', confirmedAt: new Date() })
            .where(eq(tickets.id, txn.ticketId));
        }
      }
    }

    return reply.send({ received: true });
  });

  // GET /api/v1/payments/:id/status
  fastify.get<{ Params: { id: string } }>('/:id/status', async (req, reply) => {
    const [txn] = await fastify.db
      .select()
      .from(transactions)
      .where(eq(transactions.id, req.params.id))
      .limit(1);

    if (!txn) return reply.status(404).send({ error: 'Transaction not found', code: 'NOT_FOUND' });
    return reply.send({ data: txn });
  });
};

export default paymentsRoutes;
