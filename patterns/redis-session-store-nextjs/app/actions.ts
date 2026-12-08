'use server'

import { thunderid } from '@thunderid/nextjs/server'
import { revalidatePath } from 'next/cache'
import { sessionKey, storage } from '@/lib/storage'

/**
 * Ends the current session on the server by deleting it from Redis. The browser keeps its cookie,
 * but the cookie now points at nothing, so the next request is signed out on every instance.
 * An administrator can do the same from any process that reaches Redis.
 */
export async function endSessionOnServer(): Promise<void> {
  const sessionId = await (await thunderid()).getSessionId()

  if (sessionId) {
    await storage.removeData(sessionKey(sessionId))
  }

  revalidatePath('/')
}
