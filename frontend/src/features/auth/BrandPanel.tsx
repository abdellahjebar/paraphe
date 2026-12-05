import { Fragment } from 'react'
import { BlueprintSheet, motionDelay } from '@/features/auth/BlueprintSheet'
import { AUTH_PANEL } from '@/lib/texts.fr'
import { cn } from '@/lib/utils'

export type AuthStep = 'signIn' | 'password'

interface BrandPanelProps {
  /** Which page the panel stands beside: the stamp says "Visé" or "Dernière étape". */
  step: AuthStep
  className?: string
}

/** When the steps of a visa start to fill, once the drawing has its stamp and its paraphe. */
const STEPS_FROM = 2800

/**
 * The blue panel beside the sign-in and password forms (decision 25b): what Paraphe does, shown rather than said, a
 * construction drawing that receives its visa, then the steps of a visa. Everything enters once and has stopped
 * before five seconds; with reduced motion it is simply there. It carries nothing a person needs to sign in, so it
 * is hidden from screen readers. On a tablet it is a band across the top with the drawing only; on a phone it is
 * not shown at all.
 */
export function BrandPanel({ step, className }: BrandPanelProps) {
  return (
    <div
      aria-hidden="true"
      className={cn('group/panel blueprint-grid relative overflow-hidden text-brand-foreground', className)}
    >
      <span className="blueprint-beam-x top-[119px] lg:top-[239px]" style={{ animationDelay: '3300ms' }} />
      <span className="blueprint-beam-y left-[359px] hidden lg:block" style={{ animationDelay: '3500ms' }} />
      <div className="flex h-full flex-col gap-8 p-6 lg:p-10 xl:p-14">
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <BlueprintSheet
            stamp={AUTH_PANEL.stamp[step]}
            className="w-[min(100%,calc((34svh-3rem)*4/3))] max-w-lg transition-[rotate] lg:w-full duration-(--godui-duration-slow) ease-out-expo group-hover/panel:-rotate-1 motion-reduce:group-hover/panel:rotate-0"
          />
        </div>
        <p className="hidden max-w-md animate-godui-slide-in-from-bottom lg:block text-3xl leading-tight font-semibold text-balance xl:text-4xl">
          {AUTH_PANEL.tagline}
        </p>
        <div className="hidden max-w-md items-center gap-3 text-sm font-medium lg:flex">
          {AUTH_PANEL.steps.map((label, index) => (
            <Fragment key={label}>
              {index > 0 && (
                <span
                  className="blueprint-step-line h-0.5 flex-1 rounded-full bg-brand-foreground"
                  style={{ animationDelay: motionDelay(STEPS_FROM - 150 + index * 300) }}
                />
              )}
              <span
                className="flex animate-godui-fade-scale-in items-center gap-2"
                style={{
                  animationDelay: motionDelay(STEPS_FROM + index * 300),
                  animationFillMode: 'backwards',
                }}
              >
                <span className="size-3 rounded-full bg-brand-foreground" />
                {label}
              </span>
            </Fragment>
          ))}
        </div>
      </div>
    </div>
  )
}
