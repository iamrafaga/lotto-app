import type { FastifyPluginAsync } from 'fastify';
import { eq } from 'drizzle-orm';
import { draws } from '../../db/schema/index.js';

const drawsRoutes: FastifyPluginAsync = async (fastify) => {
  // GET /api/v1/draws/active
  fastify.get('/active', async (_req, reply) => {
    const activeDraws = await fastify.db
      .select()
      .from(draws)
      .where(eq(draws.status, 'open'));
    return reply.send({ data: activeDraws });
  });

  // GET /api/v1/draws/:id
  fastify.get<{ Params: { id: string } }>('/:id', async (req, reply) => {
    const [draw] = await fastify.db
      .select()
      .from(draws)
      .where(eq(draws.id, req.params.id))
      .limit(1);

    if (!draw) return reply.status(404).send({ error: 'Draw not found', code: 'NOT_FOUND' });
    return reply.send({ data: draw });
  });
};

export default drawsRoutes;
