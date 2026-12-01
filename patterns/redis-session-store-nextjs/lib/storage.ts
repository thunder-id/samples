import Redis from 'ioredis'
import { ServerSessionCookie, getStorageScope } from '@thunderid/node'
import { createRedisStorage } from '@thunderid/nextjs/server'

// One Redis connection per process. The provider and the proxy both import this module, and so does
// every instance of the app, so they all read and write the same sessions. `lazyConnect` waits for
// the first command, so `next build` does not try to reach Redis.
export const redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379', { lazyConnect: true })

export const storage = createRedisStorage(redis)

/**
 * The Redis key of a session: `thunderid:0:<client id>:session:<session id>`.
 */
export const sessionKey = (sessionId: string): string =>
  ServerSessionCookie.key(sessionId, {
    scope: getStorageScope(0, process.env.NEXT_PUBLIC_THUNDERID_CLIENT_ID),
  })
