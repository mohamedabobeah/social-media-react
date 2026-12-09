import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'

/** Login / Register pages: a logged-in user is sent back to Home. */
export default function PublicRoute({ children }: { children: ReactNode }) {
  if (localStorage.getItem('userToken')) {
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}
