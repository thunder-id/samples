'use client'
import { SignOutButton } from '@thunderid/nextjs'

export default function TrySignOut() {
  return (
    <SignOutButton>
      {({ signOut, isLoading }) => (
        <button className="try-cta" onClick={() => { void signOut?.() }} disabled={isLoading}>
          {isLoading ? 'Signing out…' : 'Sign out'}
        </button>
      )}
    </SignOutButton>
  )
}
