import type { JSX } from 'solid-js'
import { clampInt } from '../lib/time'
import { IconPlus } from './icons'

interface StepperProps {
  value: number
  onChange: (value: number) => void
  min: number
  max: number
  step?: number
  label: string
  display?: (value: number) => string
}

export function Stepper(props: StepperProps): JSX.Element {
  const step = (): number => props.step ?? 1
  const display = (): string =>
    props.display ? props.display(props.value) : String(props.value)

  const change = (delta: number): void => {
    props.onChange(clampInt(props.value + delta, props.min, props.max))
  }

  return (
    <div class="flex items-center gap-0.5 rounded-xl border border-line/70 bg-ink/40 p-1">
      <button
        type="button"
        aria-label={`Decrease ${props.label}`}
        disabled={props.value <= props.min}
        onClick={() => change(-step())}
        class="grid h-8 w-8 place-items-center rounded-lg text-base text-muted transition enabled:hover:text-chalk enabled:active:bg-raised disabled:opacity-30 sm:h-9 sm:w-9"
      >
        <span aria-hidden="true" class="-mt-0.5">
          −
        </span>
      </button>
      <span class="min-w-8 text-center text-sm font-medium tabular-nums text-chalk sm:min-w-10">
        {display()}
      </span>
      <button
        type="button"
        aria-label={`Increase ${props.label}`}
        disabled={props.value >= props.max}
        onClick={() => change(step())}
        class="grid h-8 w-8 place-items-center rounded-lg text-muted transition enabled:hover:text-chalk enabled:active:bg-raised disabled:opacity-30 sm:h-9 sm:w-9"
      >
        <IconPlus class="h-3.5 w-3.5" />
      </button>
    </div>
  )
}
