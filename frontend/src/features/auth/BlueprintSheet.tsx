import type { CSSProperties } from 'react'
import { cn } from '@/lib/utils'

/** A delay that disappears with reduced motion, when GodUI sets --godui-motion to 0. */
export const motionDelay = (milliseconds: number) => `calc(${milliseconds}ms * var(--godui-motion))`

/** A line drawn from its start to its end, `from` milliseconds after the page opens, in `during` milliseconds. */
const drawn = (from: number, during = 450): CSSProperties => ({
  animationDelay: motionDelay(from),
  animationDuration: `${during}ms`,
})

/** The walls, doors, stair and dimension lines of a small floor plan, in the order a hand would draw them. */
const PLAN: readonly { d: string; width?: number; at: number }[] = [
  { d: 'M48 44 H248 V194 H48 Z', width: 3, at: 350 },
  { d: 'M118 44 V100 M118 124 V194', width: 2, at: 650 },
  { d: 'M48 120 H100 M136 120 H190 M214 120 H248', width: 2, at: 720 },
  { d: 'M190 120 V194', width: 2, at: 790 },
  { d: 'M150 41 H182 M150 47 H182 M48 70 V98', at: 860 },
  { d: 'M100 120 V150 A30 30 0 0 0 130 120', at: 920 },
  { d: 'M118 124 H142 A24 24 0 0 0 118 100', at: 980 },
  { d: 'M200 132 H238 M200 142 H238 M200 152 H238 M200 162 H238 M200 172 H238 M200 182 H238', at: 1040 },
  { d: 'M219 186 V136 M214 142 L219 136 L224 142', at: 1120 },
  { d: 'M48 200 V220 M248 200 V220 M48 214 H248', at: 1200 },
  { d: 'M44 218 L52 210 M114 218 L122 210 M186 218 L194 210 M244 218 L252 210', at: 1260 },
  { d: 'M254 44 H274 M254 194 H274 M268 44 V194 M264 48 L272 40 M264 198 L272 190', at: 1320 },
  { d: 'M284 212 H372 V272 H284 Z M284 232 H372 M284 252 H372 M328 212 V232', at: 1400 },
  { d: 'M290 222 H320 M334 222 H364 M290 242 H352', at: 1480 },
]

interface BlueprintSheetProps {
  /** The word on the approval stamp. */
  stamp: string
  className?: string
}

/**
 * A construction drawing that receives its visa (decision 25b): the sheet comes up, the plan is drawn line by line,
 * the approval stamp lands, then the paraphe is traced. Drawn in the colour of the text it sits on, so it follows
 * the theme; every line has a length of 1 (`pathLength`) so one keyframe draws them all. With reduced motion every
 * delay is zero and nothing moves: the drawing is simply there.
 */
export function BlueprintSheet({ stamp, className }: BlueprintSheetProps) {
  return (
    <div className={cn('relative animate-godui-slide-in-from-bottom', className)}>
      <svg
        viewBox="0 0 400 300"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        className="h-auto w-full"
      >
        <rect
          x="8"
          y="8"
          width="384"
          height="284"
          rx="8"
          fill="currentColor"
          fillOpacity={0.07}
          strokeWidth={1.5}
        />
        <rect
          x="20"
          y="20"
          width="360"
          height="260"
          rx="2"
          strokeOpacity={0.5}
          pathLength={1}
          className="blueprint-draw"
          style={drawn(150, 600)}
        />
        {PLAN.map((line) => (
          <path
            key={line.d}
            d={line.d}
            strokeWidth={line.width ?? 1.25}
            strokeLinejoin="round"
            pathLength={1}
            className="blueprint-draw"
            style={drawn(line.at)}
          />
        ))}
        <path
          d="M292 266 C300 250 314 249 311 262 C308 274 294 270 303 257 C312 245 330 254 341 262 C351 269 359 266 366 256"
          strokeWidth={2}
          strokeLinejoin="round"
          pathLength={1}
          className="blueprint-draw"
          style={drawn(2450, 700)}
        />
      </svg>
      <span
        className="blueprint-stamp absolute top-[15%] left-[66%] max-w-[29%] rounded-md border-4 border-double border-current px-2.5 py-1 text-center text-[clamp(0.7rem,1.35vw,1.05rem)] leading-tight font-bold tracking-[0.12em] uppercase"
        style={{ animationDelay: motionDelay(1950) }}
      >
        {stamp}
      </span>
    </div>
  )
}
