'use client'
import { SignedIn, SignedOut, SignInButton, UserDropdown } from '@thunderid/nextjs'
import { useState } from 'react'
import RedisMark from './RedisMark'

function MoonIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  )
}

function SunIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  )
}

/**
 * The nav, with a switch between the instances, so the session can be seen served by each of them.
 */
export default function Nav({ instances, current }: { instances: string[]; current?: string }) {
  const [dark, setDark] = useState(false)

  const toggle = () => {
    const next = !dark
    setDark(next)
    document.documentElement.classList.toggle('dark', next)
  }

  return (
    <nav className="nav">
      <a href="/" className="nav-logo">
        <RedisMark size={24} />
        <span className="wordmark-name">Redis Sessions</span>
      </a>
      <div style={{ flex: 1 }} />
      <div className="nav-actions">
        <div className="instance-switch" role="group" aria-label="Instances">
          {instances.map((url) => (
            <a key={url} href={url} className="instance-switch-item" aria-current={url === current ? 'page' : undefined}>
              :{new URL(url).port || '80'}
            </a>
          ))}
        </div>
        <button className="dark-toggle" onClick={toggle} aria-label={dark ? 'Light mode' : 'Dark mode'}>
          {dark ? <SunIcon /> : <MoonIcon />}
        </button>
        <SignedIn>
          <UserDropdown showTriggerLabel />
        </SignedIn>
        <SignedOut>
          <SignInButton>
            {({ signIn, isLoading }) => (
              <button className="btn-primary" onClick={() => { void signIn?.() }} disabled={isLoading}>
                {isLoading ? 'Signing in…' : 'Sign in'}
              </button>
            )}
          </SignInButton>
        </SignedOut>
      </div>
    </nav>
  )
}
