import { Navigate, useNavigate } from 'react-router'
import { HOME_PATH, useSessionUser } from '@/features/auth/guards'
import { AuthLayout } from '@/features/auth/AuthLayout'
import { ChangePasswordForm } from '@/features/auth/ChangePasswordForm'
import { CHANGE_PASSWORD } from '@/lib/texts.fr'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

export function ChangePasswordPage() {
  useDocumentTitle(CHANGE_PASSWORD.pageTitle)
  const user = useSessionUser()
  const navigate = useNavigate()

  // Someone who has nothing to change has no reason to be here.
  if (!user.mustChangePassword) return <Navigate to={HOME_PATH} replace />

  return (
    <AuthLayout step="password">
      <ChangePasswordForm email={user.email} onChanged={() => navigate(HOME_PATH, { replace: true })} />
    </AuthLayout>
  )
}
