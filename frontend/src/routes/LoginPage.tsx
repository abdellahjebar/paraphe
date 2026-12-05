import { useLocation, useNavigate } from 'react-router'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { HOME_PATH, PASSWORD_PATH, safeLocalPath, type LoginState } from '@/features/auth/guards'
import { AuthLayout } from '@/features/auth/AuthLayout'
import { LoginForm } from '@/features/auth/LoginForm'
import { LOGIN, SESSION } from '@/lib/texts.fr'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

const NOTICES = { ended: SESSION.ended, signedOut: SESSION.signedOut } as const

/** The sign-in page: the form in the frame of the shadcn block `login-02`, beside the brand panel (decision 25b). */
export function LoginPage() {
  useDocumentTitle(LOGIN.pageTitle)
  const navigate = useNavigate()
  const state = useLocation().state as LoginState | null
  const notice = state?.reason ? NOTICES[state.reason] : undefined

  return (
    <AuthLayout step="signIn">
      {notice && (
        <Alert role="status">
          <AlertDescription>{notice}</AlertDescription>
        </Alert>
      )}
      <LoginForm
        onSignedIn={(user) =>
          navigate(user.mustChangePassword ? PASSWORD_PATH : (safeLocalPath(state?.from) ?? HOME_PATH), {
            replace: true,
          })
        }
      />
    </AuthLayout>
  )
}
