import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'

/** Only logged-in users can see the children. Others go to /login. */
export default function ProtectedRoute({ children }: { children: ReactNode }) {
  if (!localStorage.getItem('userToken')) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}
