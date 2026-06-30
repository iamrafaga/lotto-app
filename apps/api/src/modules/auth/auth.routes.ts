import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { eq, and, gt, isNull } from 'drizzle-orm';
import { users, otpCodes } from '../../db/schema/index.js';
import { v4 as uuidv4 } from 'uuid';

const sendOtpSchema = z.object({ phone: z.string().min(10).max(15) });
const verifyOtpSchema = z.object({ phone: z.string(), otp: z.string().length(6) });
const refreshSchema = z.object({ refreshToken: z.string() });

const authRoutes: FastifyPluginAsync = async (fastify) => {
  // POST /api/v1/auth/otp/send
  fastify.post('/otp/send', async (req, reply) => {
    const { phone } = sendOtpSchema.parse(req.body);
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 min

    await fastify.db.insert(otpCodes).values({ phone, code, expiresAt });

    // In production: send via SMS gateway (Semaphore, etc.)
    fastify.log.info({ phone, code }, 'OTP generated (dev: log only)');

    return reply.send({ data: { sent: true } });
  });

  // POST /api/v1/auth/otp/verify
  fastify.post('/otp/verify', async (req, reply) => {
    const { phone, otp } = verifyOtpSchema.parse(req.body);
    const now = new Date();

    const [record] = await fastify.db
      .select()
      .from(otpCodes)
      .where(
        and(
          eq(otpCodes.phone, phone),
          eq(otpCodes.code, otp),
          gt(otpCodes.expiresAt, now),
          isNull(otpCodes.usedAt),
        ),
      )
      .limit(1);

    if (!record) {
      return reply.status(401).send({ error: 'Invalid or expired OTP', code: 'OTP_INVALID' });
    }

    // Mark OTP used
    await fastify.db
      .update(otpCodes)
      .set({ usedAt: now })
      .where(eq(otpCodes.id, record.id));

    // Upsert user
    let [user] = await fastify.db
      .select()
      .from(users)
      .where(eq(users.phone, phone))
      .limit(1);

    if (!user) {
      [user] = await fastify.db.insert(users).values({ phone }).returning();
    }

    const accessToken = fastify.jwt.sign(
      { sub: user.id, role: user.role },
      { expiresIn: '15m' },
    );
    const refreshToken = fastify.jwt.sign(
      { sub: user.id, type: 'refresh' },
      { expiresIn: '30d' },
    );

    return reply.send({ data: { accessToken, refreshToken, user } });
  });

  // POST /api/v1/auth/refresh
  fastify.post('/refresh', async (req, reply) => {
    const { refreshToken } = refreshSchema.parse(req.body);
    try {
      const payload = fastify.jwt.verify<{ sub: string; type: string }>(refreshToken);
      if (payload.type !== 'refresh') throw new Error('Not a refresh token');

      const [user] = await fastify.db
        .select()
        .from(users)
        .where(eq(users.id, payload.sub))
        .limit(1);

      if (!user) return reply.status(401).send({ error: 'User not found', code: 'NOT_FOUND' });

      const accessToken = fastify.jwt.sign(
        { sub: user.id, role: user.role },
        { expiresIn: '15m' },
      );
      return reply.send({ data: { accessToken } });
    } catch {
      return reply.status(401).send({ error: 'Invalid refresh token', code: 'TOKEN_INVALID' });
    }
  });

  // POST /api/v1/auth/logout
  fastify.post('/logout', async (_req, reply) => {
    // Stateless JWT — client discards tokens. Add token blocklist here if needed.
    return reply.send({ data: { ok: true } });
  });
};

export default authRoutes;
