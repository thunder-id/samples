'use client'
import { User, UserAvatar } from '@thunderid/nextjs'

function greeting(name: string): string {
  const h = new Date().getHours()
  const tod = h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'
  return `Good ${tod}, ${name}.`
}

export default function Greeting() {
  return (
    <User>
      {(user: { givenName?: string; given_name?: string; email?: string; username?: string } | null) => {
        const name = user?.givenName ?? user?.given_name ?? user?.username ?? user?.email?.split('@')[0] ?? 'there'

        return (
          <div className="home-greeting">
            <UserAvatar className="home-avatar" size={52} />
            <div className="home-greeting-text">
              <h1 className="home-greeting-name">{greeting(name)}</h1>
              <div className="home-greeting-meta">
                {user?.email && <span>{user.email}</span>}
                {user?.email && <span className="home-dot" />}
                <span className="home-session-active">
                  <span className="home-session-dot" />
                  Session active
                </span>
              </div>
            </div>
          </div>
        )
      }}
    </User>
  )
}
