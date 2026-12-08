import { CookieConfig } from '@thunderid/node'
import { SignedIn, SignedOut } from '@thunderid/nextjs'
import { thunderid } from '@thunderid/nextjs/server'
import { cookies, headers } from 'next/headers'
import { INSTANCE_URLS, currentInstance } from '@/lib/instances'
import { redis, sessionKey } from '@/lib/storage'
import { endSessionOnServer } from './actions'
import Greeting from './components/Greeting'
import HeroCtas from './components/HeroCtas'
import Nav from './components/Nav'
import RedisMark from './components/RedisMark'
import ThunderMark from './components/ThunderMark'
import TrySignOut from './components/TrySignOut'

function CookieIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5" />
      <path d="M8.5 8.5v.01" /><path d="M16 15.5v.01" /><path d="M12 12v.01" /><path d="M11 17v.01" /><path d="M7 14v.01" />
    </svg>
  )
}

function TimerIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 2h4" /><path d="M12 14v-4" />
      <path d="M4 13a8 8 0 0 1 8-7 8 8 0 1 1-5.3 14L4 17.6" />
      <path d="M9 17H4v5" />
    </svg>
  )
}

function ServerIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="3" width="20" height="8" rx="2" /><rect x="2" y="13" width="20" height="8" rx="2" />
      <path d="M6 7h.01" /><path d="M6 17h.01" />
    </svg>
  )
}

function ArrowIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 17L17 7" /><path d="M7 7h10v10" />
    </svg>
  )
}

/**
 * The bytes the browser sends for the session cookie, counting every chunk of it.
 */
async function sessionCookieSize(): Promise<number> {
  const name = CookieConfig.withHostPrefix(CookieConfig.getSessionCookieName(), process.env.NODE_ENV === 'production')

  return (await cookies())
    .getAll()
    // The proxy deletes the cookie of a session that has ended, which leaves an entry with no value.
    .filter((cookie) => cookie.value && (cookie.name === name || cookie.name.startsWith(`${name}.`)))
    .reduce((size, cookie) => size + cookie.name.length + 1 + cookie.value.length, 0)
}

function formatTtl(seconds: number): string {
  if (seconds <= 0) return 'Expired'
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  return h > 0 ? `${h}h ${m}m` : `${m}m ${seconds % 60}s`
}

interface StoredSession {
  access_token?: string
  claims?: Record<string, unknown>
  id_token?: string
  refresh_token?: string
  scope?: string
}

/**
 * What Redis holds for the session, with every token replaced by its length: the page shows that the tokens are
 * there without sending them to the browser.
 */
function describe(record: StoredSession | null): { name: string; value: string; secret?: boolean }[] {
  if (!record) return []
  const masked = (token?: string) => (token ? `${token.length} characters, kept on the server` : 'none')

  const signedInAt = record.claims?.signedInAt

  return [
    { name: 'access_token', secret: true, value: masked(record.access_token) },
    { name: 'refresh_token', secret: true, value: masked(record.refresh_token) },
    { name: 'id_token', secret: true, value: masked(record.id_token) },
    { name: 'scope', value: record.scope ?? '' },
    { name: 'claims.sub', value: String(record.claims?.sub ?? '') },
    { name: 'claims.sid', value: String(record.claims?.sid ?? '') },
    {
      name: 'claims.signedInAt',
      value: typeof signedInAt === 'number' ? new Date(signedInAt * 1000).toUTCString() : '',
    },
  ].filter((field) => field.value)
}

export default async function HomePage() {
  const host = (await headers()).get('host') ?? ''
  const current = currentInstance(host)
  const others = INSTANCE_URLS.filter((url) => url !== current)
  const port = host.split(':')[1] ?? '80'

  const sessionId = await (await thunderid()).getSessionId()
  const key = sessionId ? sessionKey(sessionId) : undefined
  const [ttl, raw] = key ? await Promise.all([redis.ttl(key), redis.get(key)]) : [-2, null]
  const record: StoredSession | null = raw ? JSON.parse(raw) : null

  return (
    <div className="app">
      <Nav instances={INSTANCE_URLS} current={current} />

      <SignedOut>
        <section className="hero">
          <div className="hero-inner">
            <div className="hero-mark hero-mark--pair">
              <ThunderMark height={40} />
              <span className="hero-mark-plus">+</span>
              <RedisMark size={46} />
            </div>

            <div className="hero-badge">
              <span className="hero-badge-line" />
              <span>Pattern</span>
              <span className="hero-badge-line" />
            </div>

            <h1 className="hero-title">One session, every instance</h1>

            <p className="hero-subtitle">
              Sign in once and every instance of this app knows you. The tokens stay in Redis, and the cookie only
              points to them.
            </p>

            <HeroCtas />

            <hr className="hero-divider" />

            <div className="hero-stats">
              <div className="hero-stat">
                <span className="hero-stat-value">~240 bytes</span>
                <span className="hero-stat-label">Session cookie</span>
              </div>
              <div className="hero-stat">
                <span className="hero-stat-value">{INSTANCE_URLS.length} instances</span>
                <span className="hero-stat-label">One Redis</span>
              </div>
              <div className="hero-stat">
                <span className="hero-stat-value">Instant</span>
                <span className="hero-stat-label">Server-side sign-out</span>
              </div>
            </div>
          </div>
        </section>
      </SignedOut>

      <SignedIn>
        <div className="home-shell">
          <main className="home-main">
            <Greeting />

            <div className="home-stats">
              <div className="home-stat">
                <div className="home-stat-icon"><CookieIcon /></div>
                <div>
                  <div className="home-stat-value">{await sessionCookieSize()} bytes</div>
                  <div className="home-stat-label">Session cookie</div>
                </div>
              </div>
              <div className="home-stat home-stat--bordered">
                <div className="home-stat-icon"><TimerIcon /></div>
                <div>
                  <div className="home-stat-value home-stat-value--mono">{ttl > 0 ? formatTtl(ttl) : 'not stored'}</div>
                  <div className="home-stat-label">Kept in Redis for</div>
                </div>
              </div>
              <div className="home-stat home-stat--bordered">
                <div className="home-stat-icon"><ServerIcon /></div>
                <div>
                  <div className="home-stat-value">Port {port}</div>
                  <div className="home-stat-label">Served by · pid {process.pid}</div>
                </div>
              </div>
            </div>

            <div className="home-next-label">In Redis</div>
            <div className="record">
              <div className="record-key">
                <RedisMark size={16} />
                <code>{key ?? 'no session'}</code>
              </div>
              <dl className="record-fields">
                {describe(record).map((field) => (
                  <div key={field.name} className="record-field">
                    <dt>{field.name}</dt>
                    <dd className={field.secret ? 'record-secret' : undefined}>{field.value}</dd>
                  </div>
                ))}
              </dl>
              <p className="record-note">The browser holds none of this. Its cookie only names the key.</p>
            </div>

            <div className="home-next-label">Try it</div>
            <div className="home-next-list">
              {others.map((url, i) => (
                <a key={url} href={url} className="home-next-item">
                  <span className="home-next-n">0{i + 1}</span>
                  <div className="home-next-body">
                    <div className="home-next-title">Open the instance on port {new URL(url).port}</div>
                    <div className="home-next-desc">Another process, the same Redis. You are already signed in there.</div>
                  </div>
                  <span className="home-next-cta">Open <ArrowIcon /></span>
                </a>
              ))}
              <div className="home-next-item">
                <span className="home-next-n">0{others.length + 1}</span>
                <div className="home-next-body">
                  <div className="home-next-title">Restart this instance</div>
                  <div className="home-next-desc">Stop <code>npm start</code> and start it again. The session outlives the process.</div>
                </div>
              </div>
              <div className="home-next-item">
                <span className="home-next-n">0{others.length + 2}</span>
                <div className="home-next-body">
                  <div className="home-next-title">End the session on the server</div>
                  <div className="home-next-desc">Deletes the key from Redis. Every instance signs you out, and the cookie stops working.</div>
                </div>
                <form action={endSessionOnServer}>
                  <button type="submit" className="try-cta try-cta--danger">End session</button>
                </form>
              </div>
              <div className="home-next-item">
                <span className="home-next-n">0{others.length + 3}</span>
                <div className="home-next-body">
                  <div className="home-next-title">Sign out</div>
                  <div className="home-next-desc">Signs out of ThunderID too, and removes the key from Redis.</div>
                </div>
                <TrySignOut />
              </div>
            </div>
          </main>
        </div>
      </SignedIn>
    </div>
  )
}
