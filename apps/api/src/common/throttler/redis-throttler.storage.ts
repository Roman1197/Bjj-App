import { Inject, Injectable } from '@nestjs/common';
import type { ThrottlerStorage } from '@nestjs/throttler';
import type { ThrottlerStorageRecord } from '@nestjs/throttler/dist/throttler-storage-record.interface';
import type Redis from 'ioredis';
import { REDIS } from '../redis/redis.module';

/**
 * Redis-backed rate limiting. The default in-memory storage counts per process, so with two
 * API instances a "5 logins per 15 minutes" limit is really 10 — which defeats the point.
 *
 * All durations from @nestjs/throttler are milliseconds; the returned record is in seconds.
 */
@Injectable()
export class RedisThrottlerStorage implements ThrottlerStorage {
  constructor(@Inject(REDIS) private readonly redis: Redis) {}

  async increment(
    key: string,
    ttl: number,
    limit: number,
    blockDuration: number,
    throttlerName: string,
  ): Promise<ThrottlerStorageRecord> {
    const hitKey = `throttle:${throttlerName}:${key}`;
    const blockKey = `${hitKey}:blocked`;

    const blockTtlMs = await this.redis.pttl(blockKey);
    if (blockTtlMs > 0) {
      return {
        totalHits: limit + 1,
        timeToExpire: 0,
        isBlocked: true,
        timeToBlockExpire: Math.ceil(blockTtlMs / 1000),
      };
    }

    const totalHits = await this.redis.incr(hitKey);
    if (totalHits === 1) {
      await this.redis.pexpire(hitKey, ttl);
    }

    let windowTtlMs = await this.redis.pttl(hitKey);
    if (windowTtlMs < 0) {
      // Key exists without a TTL (a crash between INCR and PEXPIRE) — never leave it eternal.
      await this.redis.pexpire(hitKey, ttl);
      windowTtlMs = ttl;
    }

    if (totalHits > limit) {
      const blockMs = blockDuration > 0 ? blockDuration : windowTtlMs;
      await this.redis.set(blockKey, '1', 'PX', blockMs);
      return {
        totalHits,
        timeToExpire: Math.ceil(windowTtlMs / 1000),
        isBlocked: true,
        timeToBlockExpire: Math.ceil(blockMs / 1000),
      };
    }

    return {
      totalHits,
      timeToExpire: Math.ceil(windowTtlMs / 1000),
      isBlocked: false,
      timeToBlockExpire: 0,
    };
  }
}
