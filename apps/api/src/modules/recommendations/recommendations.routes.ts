import type { FastifyPluginAsync } from 'fastify';
import { eq } from 'drizzle-orm';
import { drawHistory } from '../../db/schema/index.js';
import { GameType } from '@lotto/shared';
import { recommend, type RecommendationStrategy } from '@lotto/recommendation-engine';

const CACHE_TTL = 3600; // 1 hour

const recommendationsRoutes: FastifyPluginAsync = async (fastify) => {
  // GET /api/v1/recommendations/:gameType
  fastify.get<{
    Params: { gameType: string };
    Querystring: { strategy?: string; count?: string };
  }>('/:gameType', async (req, reply) => {
    const gameType = decodeURIComponent(req.params.gameType) as GameType;
    if (!Object.values(GameType).includes(gameType)) {
      return reply.status(400).send({ error: 'Invalid game type', code: 'INVALID_GAME_TYPE' });
    }

    const strategy = (req.query.strategy ?? 'balanced') as RecommendationStrategy;
    const count = parseInt(req.query.count ?? '6', 10);

    const cacheKey = `rec:${gameType}:${strategy}:${count}`;
    const cached = await fastify.redis.get(cacheKey);
    if (cached) return reply.send({ data: JSON.parse(cached) });

    const history = await fastify.db
      .select()
      .from(drawHistory)
      .where(eq(drawHistory.gameType, gameType))
      .orderBy(drawHistory.drawDate);

    // Map DB rows to DrawHistory shape (int[] from postgres comes as number[])
    const mappedHistory = history.map((h) => ({
      ...h,
      jackpotAmount: parseFloat(h.jackpotAmount),
      winningNumbers: h.winningNumbers as number[],
    }));

    const result = recommend(mappedHistory, gameType, strategy, count);
    const response = { gameType, strategy, ...result };

    await fastify.redis.set(cacheKey, JSON.stringify(response), 'EX', CACHE_TTL);
    return reply.send({ data: response });
  });

  // GET /api/v1/recommendations/:gameType/history — frequency data for UI heatmaps
  fastify.get<{ Params: { gameType: string } }>('/:gameType/history', async (req, reply) => {
    const gameType = decodeURIComponent(req.params.gameType) as GameType;
    const history = await fastify.db
      .select()
      .from(drawHistory)
      .where(eq(drawHistory.gameType, gameType))
      .orderBy(drawHistory.drawDate);

    return reply.send({ data: history });
  });
};

export default recommendationsRoutes;
