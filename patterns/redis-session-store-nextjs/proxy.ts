import { thunderIDProxy } from '@thunderid/nextjs/server'
import { storage } from '@/lib/storage'

// The proxy reads each request's session from Redis and refreshes its tokens there. On Next.js 16 it
// runs on the Node.js runtime, which the Redis client needs.
export default thunderIDProxy(undefined, { storage })

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
