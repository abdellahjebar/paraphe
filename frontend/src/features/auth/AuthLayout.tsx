import type { ReactNode } from 'react'
import { Logo } from '@/components/app/Logo'
import { BrandPanel, type AuthStep } from '@/features/auth/BrandPanel'

interface AuthLayoutProps {
  /** Which page this is, for the stamp of the brand panel. */
  step: AuthStep
  children: ReactNode
}

/**
 * The frame of the sign-in and password pages (decision 25b), written for the phone first:
 *
 * - phone: the logo, then the form at the top of the screen, nothing else; the keyboard never makes it jump;
 * - tablet (from 768 px): the brand panel across the top, about a third of the height, the form centred below;
 * - computer (from 1024 px): two columns from the shadcn block `login-02` (provenance in third-party/shadcn-login-02),
 *   the form on the left, the panel on the right; from 1280 px the panel takes the larger part.
 */
export function AuthLayout({ step, children }: AuthLayoutProps) {
  return (
    <div className="grid min-h-dvh bg-background md:grid-rows-[minmax(15rem,34svh)_1fr] lg:grid-cols-12 lg:grid-rows-1">
      <BrandPanel step={step} className="hidden md:block lg:order-last lg:col-span-6 xl:col-span-7" />
      <main className="flex flex-col px-5 pt-6 pb-10 sm:px-8 md:px-10 md:pt-10 lg:col-span-6 lg:p-10 xl:col-span-5">
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-10 lg:mx-0 lg:max-w-none">
          <Logo className="h-8 self-start" />
          <div className="flex flex-1 flex-col lg:items-center lg:justify-center">
            <div className="flex w-full max-w-sm flex-col gap-6">{children}</div>
          </div>
        </div>
      </main>
    </div>
  )
}
