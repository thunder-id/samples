import type { Metadata } from 'next'
import { ThunderIDProvider } from '@thunderid/nextjs/server'
import { storage } from '@/lib/storage'
import './globals.css'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'ThunderID Redis Sessions Sample',
  description: 'Next.js sessions kept in Redis with ThunderID',
}

const REQUIRED_ENV_VARS = [
  'NEXT_PUBLIC_THUNDERID_BASE_URL',
  'NEXT_PUBLIC_THUNDERID_CLIENT_ID',
  'THUNDERID_CLIENT_SECRET',
  'THUNDERID_SESSION_SECRET',
]

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const missing = REQUIRED_ENV_VARS.filter((key) => !process.env[key])

  return (
    <html lang="en">
      <body>
        {missing.length > 0 ? (
          <section className="hero">
            <div className="hero-inner">
              <div className="hero-badge">
                <span className="hero-badge-line" />
                <span>Setup required</span>
                <span className="hero-badge-line" />
              </div>
              <h1 className="hero-title">Configuration needed</h1>
              <p className="hero-subtitle">
                Copy <code>.env.example</code> to <code>.env</code>, set {missing.map((key, i) => (
                  <span key={key}>{i > 0 && ', '}<code>{key}</code></span>
                ))}, then restart.
              </p>
            </div>
          </section>
        ) : (
          // The storage stays on the server. It is not passed to client components.
          <ThunderIDProvider storage={storage} preferences={{ theme: { mode: 'class' } }}>
            {children}
          </ThunderIDProvider>
        )}
      </body>
    </html>
  )
}
