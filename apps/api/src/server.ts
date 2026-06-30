import 'dotenv/config';
import Fastify from 'fastify';
import fastifyJwt from '@fastify/jwt';
import fastifyCors from '@fastify/cors';
import fastifyHelmet from '@fastify/helmet';
import fastifyRateLimit from '@fastify/rate-limit';

import dbPlugin from './plugins/db.js';
import redisPlugin from './plugins/redis.js';

import authRoutes from './modules/auth/auth.routes.js';
import drawsRoutes from './modules/draws/draws.routes.js';
import ticketsRoutes from './modules/tickets/tickets.routes.js';
import outletRoutes from './modules/outlets/sync.handler.js';
import paymentsRoutes from './modules/payments/payments.routes.js';
import recommendationsRoutes from './modules/recommendations/recommendations.routes.js';

const fastify = Fastify({ logger: true });

// ─── Plugins ──────────────────────────────────────────────────────────────────

await fastify.register(fastifyHelmet);
await fastify.register(fastifyCors, { origin: true });
await fastify.register(fastifyRateLimit, { max: 100, timeWindow: '1 minute' });
await fastify.register(fastifyJwt, { secret: process.env['JWT_SECRET'] ?? 'dev-secret' });

await fastify.register(dbPlugin);
await fastify.register(redisPlugin);

// ─── Routes ───────────────────────────────────────────────────────────────────

await fastify.register(authRoutes, { prefix: '/api/v1/auth' });
await fastify.register(drawsRoutes, { prefix: '/api/v1/draws' });
await fastify.register(ticketsRoutes, { prefix: '/api/v1/tickets' });
await fastify.register(outletRoutes, { prefix: '/api/v1/outlet' });
await fastify.register(paymentsRoutes, { prefix: '/api/v1/payments' });
await fastify.register(recommendationsRoutes, { prefix: '/api/v1/recommendations' });

// ─── Health ───────────────────────────────────────────────────────────────────

fastify.get('/health', async () => ({ status: 'ok', ts: new Date().toISOString() }));

// ─── Start ────────────────────────────────────────────────────────────────────

try {
  await fastify.listen({ port: parseInt(process.env['PORT'] ?? '3000'), host: '0.0.0.0' });
} catch (err) {
  fastify.log.error(err);
  process.exit(1);
}
