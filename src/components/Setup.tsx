import { For, Show, createSignal, type JSX } from 'solid-js'
import type { Config, Phase, Settings } from '../types'
import {
  MAX_PHASES,
  MAX_READY_SECS,
  MAX_ROUNDS,
  MIN_ROUNDS,
  clampSecs,
  formatSecs,
} from '../lib/time'
import { isHapticsSupported } from '../lib/haptics'
import { uid } from '../lib/storage'
import { phaseColor, phaseLabel } from '../phases'
import { ColorPicker } from './ColorPicker'
import { PresetSheet } from './PresetSheet'
import { Stepper } from './Stepper'
import { TimeSheet } from './TimeSheet'
import { ToggleButton } from './ToggleButton'
import {
  IconHistory,
  IconPlus,
  IconShare,
  IconSound,
  IconSoundOff,
  IconTrash,
  IconVibrate,
} from './icons'

interface SetupProps {
  config: Config
  settings: Settings
  historyCount: number
  canStart: boolean
  totalSecs: number
  onConfig: (config: Config) => void
  onSettings: (settings: Settings) => void
  onStart: () => void
  onShare: () => void
  onHistory: () => void
}

export function Setup(props: SetupProps): JSX.Element {
  const [editingId, setEditingId] = createSignal<string | null>(null)
  const [presetOpen, setPresetOpen] = createSignal(false)

  const applyPreset = (config: Config): void => {
    props.onConfig({
      ...config,
      phases: config.phases.map((phase) => ({ ...phase, id: uid() })),
    })
    setPresetOpen(false)
  }

  const editing = (): Phase | null =>
    props.config.phases.find((phase) => phase.id === editingId()) ?? null

  const updatePhase = (id: string, patch: Partial<Phase>): void => {
    props.onConfig({
      ...props.config,
      phases: props.config.phases.map((phase) =>
        phase.id === id ? { ...phase, ...patch } : phase,
      ),
    })
  }

  const removePhase = (id: string): void => {
    props.onConfig({
      ...props.config,
      phases: props.config.phases.filter((phase) => phase.id !== id),
    })
    if (editingId() === id) setEditingId(null)
  }

  const addPhase = (): void => {
    if (props.config.phases.length >= MAX_PHASES) return
    const phase: Phase = { id: uid(), type: 'work', secs: 60 }
    props.onConfig({
      ...props.config,
      phases: [...props.config.phases, phase],
    })
  }

  const vibrationSupported = isHapticsSupported()
  const phaseCount = (): number => props.config.phases.length

  return (
    <div class="flex h-full flex-col">
      <header class="flex items-center justify-between gap-3 px-4 pb-2 pt-safe sm:px-5">
        <div class="min-w-0">
          <p class="text-[10px] uppercase tracking-[0.2em] text-muted">
            Session
          </p>
          <h1 class="mt-0.5 truncate text-lg font-semibold tracking-tight">
            Interval Timer
          </h1>
        </div>

        <div class="flex shrink-0 items-center gap-1.5">
          <ToggleButton
            pressed={props.settings.sound}
            label={props.settings.sound ? 'Mute sound' : 'Enable sound'}
            onClick={() =>
              props.onSettings({
                ...props.settings,
                sound: !props.settings.sound,
              })
            }
          >
            <Show
              when={props.settings.sound}
              fallback={<IconSoundOff class="h-[18px] w-[18px]" />}
            >
              <IconSound class="h-[18px] w-[18px]" />
            </Show>
          </ToggleButton>

          <ToggleButton
            pressed={props.settings.vibrate}
            label={
              vibrationSupported
                ? props.settings.vibrate
                  ? 'Disable vibration'
                  : 'Enable vibration'
                : 'Vibration is not supported on this device'
            }
            disabled={!vibrationSupported}
            onClick={() =>
              props.onSettings({
                ...props.settings,
                vibrate: !props.settings.vibrate,
              })
            }
          >
            <IconVibrate class="h-[18px] w-[18px]" />
          </ToggleButton>

          <button
            type="button"
            aria-label="Session history"
            title="Session history"
            onClick={props.onHistory}
            class="relative grid h-11 w-11 place-items-center rounded-full border border-line/70 text-muted/70 transition hover:text-chalk active:scale-95"
          >
            <IconHistory class="h-[18px] w-[18px]" />
            <Show when={props.historyCount > 0}>
              <span class="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-work" />
            </Show>
          </button>
        </div>
      </header>

      <main class="min-h-0 flex-1 overflow-y-auto px-2 pb-2 sm:px-4 sm:pb-3">
        <div class="mx-auto grid w-full max-w-5xl grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] items-start gap-2">
          <section class="min-w-0">
            <div class="rounded-2xl border border-line/70 bg-surface">
              <div class="flex items-center justify-between gap-1.5 border-b border-line/50 px-2 py-1.5">
                <p class="min-w-0 truncate text-[11px] font-medium text-chalk">
                  Intervals
                  <span class="ml-1.5 text-[10px] font-normal tabular-nums text-muted">
                    {phaseCount()} / {MAX_PHASES}
                  </span>
                </p>
                <button
                  type="button"
                  onClick={() => setPresetOpen(true)}
                  class="shrink-0 rounded-md border border-line/70 px-1.5 py-0.5 text-[10px] font-medium text-muted transition hover:text-chalk active:scale-95"
                >
                  Presets
                </button>
              </div>

              <Show
                when={phaseCount() > 0}
                fallback={
                  <div class="px-2 py-4 text-center">
                    <p class="text-[11px] text-muted">No intervals yet.</p>
                    <p class="mt-0.5 text-[10px] text-muted">
                      Add work, rest, hot, cold or a changeover.
                    </p>
                  </div>
                }
              >
                <div class="divide-y divide-line/40">
                  <For each={props.config.phases}>
                    {(phase, index) => (
                      <IntervalRow
                        phase={phase}
                        index={index()}
                        onChange={(patch) => updatePhase(phase.id, patch)}
                        onRemove={() => removePhase(phase.id)}
                        onEdit={() => setEditingId(phase.id)}
                      />
                    )}
                  </For>
                </div>
              </Show>

              <button
                type="button"
                onClick={addPhase}
                disabled={phaseCount() >= MAX_PHASES}
                class="flex w-full items-center justify-center gap-1 border-t border-line/50 py-1.5 text-[11px] font-medium text-muted transition hover:text-chalk active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <IconPlus class="h-3 w-3" />
                {phaseCount() >= MAX_PHASES
                  ? 'Interval limit reached'
                  : 'Add interval'}
              </button>
            </div>
          </section>

          <aside class="flex min-w-0 flex-col gap-1.5">
            <div class="rounded-2xl border border-line/70 bg-surface p-2">
              <div class="flex items-end justify-between gap-1.5">
                <div class="min-w-0">
                  <p class="text-[9px] uppercase tracking-[0.16em] text-muted">
                    Total
                  </p>
                  <p class="text-xl font-semibold leading-none tabular-nums sm:text-2xl">
                    {formatSecs(props.totalSecs)}
                  </p>
                </div>
                <p class="shrink-0 pb-0.5 text-right text-[9px] leading-tight text-muted">
                  {props.config.rounds}×
                  <br />
                  {phaseCount()} intervals
                </p>
              </div>

              <Show when={phaseCount() > 0}>
                <div class="mt-1.5">
                  <RoundStrip
                    phases={props.config.phases}
                    onEdit={setEditingId}
                    height="h-4 sm:h-5"
                  />
                </div>
              </Show>
            </div>

            <div class="rounded-2xl border border-line/70 bg-surface px-2 py-2.5 sm:px-4">
              <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <div class="min-w-0">
                  <p class="text-xs font-medium text-chalk sm:text-sm">
                    Rounds
                  </p>
                  <p class="mt-0.5 hidden text-[11px] text-muted sm:block">
                    Repeat the full sequence
                  </p>
                </div>
                <Stepper
                  label="rounds"
                  value={props.config.rounds}
                  min={MIN_ROUNDS}
                  max={MAX_ROUNDS}
                  onChange={(rounds) =>
                    props.onConfig({ ...props.config, rounds })
                  }
                />
              </div>
            </div>

            <div class="rounded-2xl border border-line/70 bg-surface px-2 py-2.5 sm:px-4">
              <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <div class="min-w-0">
                  <p class="text-xs font-medium text-chalk sm:text-sm">
                    Get ready
                  </p>
                  <p class="mt-0.5 hidden text-[11px] text-muted sm:block">
                    Pause before each interval
                  </p>
                </div>
                <Stepper
                  label="get ready time"
                  value={props.config.readySecs}
                  min={0}
                  max={MAX_READY_SECS}
                  step={5}
                  display={(secs) => (secs === 0 ? 'Off' : formatSecs(secs))}
                  onChange={(readySecs) =>
                    props.onConfig({ ...props.config, readySecs })
                  }
                />
              </div>
            </div>

            <button
              type="button"
              onClick={props.onShare}
              class="flex h-9 w-full items-center justify-center gap-2 rounded-2xl border border-line/70 bg-surface/40 text-xs text-muted transition hover:text-chalk active:scale-[0.99] sm:h-10 sm:text-sm"
            >
              <IconShare class="h-4 w-4" />
              Share setup
            </button>
          </aside>
        </div>
      </main>

      <footer class="shrink-0 border-t border-line/60 bg-ink/85 px-3 pb-safe pt-3 backdrop-blur sm:px-5 sm:pt-4">
        <div class="mx-auto flex w-full max-w-5xl items-center gap-3 sm:gap-4">
          <div class="min-w-0">
            <p class="text-[10px] uppercase tracking-[0.16em] text-muted">
              Total
            </p>
            <p
              data-testid="total"
              class="text-lg font-semibold leading-tight tabular-nums sm:text-xl"
            >
              {formatSecs(props.totalSecs)}
            </p>
          </div>
          <button
            type="button"
            data-testid="start"
            disabled={!props.canStart}
            onClick={props.onStart}
            class="h-12 flex-1 rounded-2xl bg-chalk text-base font-semibold text-ink transition enabled:hover:bg-white enabled:active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-surface disabled:text-muted/50 sm:h-14"
          >
            Start session
          </button>
        </div>
        <p class="mx-auto mt-2 hidden w-full max-w-5xl text-[11px] text-muted sm:block">
          Enter to start
        </p>
      </footer>

      <TimeSheet
        open={editing() !== null}
        value={editing()?.secs ?? 60}
        label={editing() ? phaseLabel(editing()!) : ''}
        color={editing() ? phaseColor(editing()!) : 'var(--color-muted)'}
        onChange={(secs) => {
          const phase = editing()
          if (phase) updatePhase(phase.id, { secs })
        }}
        onClose={() => setEditingId(null)}
      />

      <PresetSheet
        open={presetOpen()}
        onClose={() => setPresetOpen(false)}
        onApply={applyPreset}
      />
    </div>
  )
}

function IntervalRow(props: {
  phase: Phase
  index: number
  onChange: (patch: Partial<Phase>) => void
  onRemove: () => void
  onEdit: () => void
}): JSX.Element {
  return (
    <div class="flex items-center gap-1 px-1.5 py-0.5 sm:gap-1.5 sm:px-2">
      <span class="hidden w-4 shrink-0 text-[10px] tabular-nums text-muted/50 sm:block">
        {String(props.index + 1).padStart(2, '0')}
      </span>

      <ColorPicker
        color={phaseColor(props.phase)}
        onChange={(color) => props.onChange({ color })}
      />

      <input
        type="text"
        value={props.phase.name ?? ''}
        onInput={(event) => props.onChange({ name: event.currentTarget.value })}
        placeholder={phaseLabel(props.phase.type)}
        aria-label="Interval name"
        class="h-7 min-w-0 flex-1 rounded-md bg-transparent px-1 text-[13px] text-chalk placeholder:text-muted/60 focus:outline-none"
      />

      <button
        type="button"
        aria-label={`Edit duration, currently ${formatSecs(props.phase.secs)}`}
        onClick={props.onEdit}
        class="shrink-0 rounded-md px-1 py-0.5 text-[11px] font-semibold tabular-nums text-chalk transition hover:bg-raised active:scale-95 sm:text-sm"
      >
        {formatSecs(props.phase.secs)}
      </button>

      <div class="hidden items-center sm:flex">
        <button
          type="button"
          aria-label="Decrease duration"
          onClick={() =>
            props.onChange({ secs: clampSecs(props.phase.secs - 5) })
          }
          class="grid h-6 w-5 place-items-center rounded-md text-[11px] text-muted transition hover:text-chalk active:bg-raised"
        >
          −
        </button>
        <button
          type="button"
          aria-label="Increase duration"
          onClick={() =>
            props.onChange({ secs: clampSecs(props.phase.secs + 5) })
          }
          class="grid h-6 w-5 place-items-center rounded-md text-muted transition hover:text-chalk active:bg-raised"
        >
          +
        </button>
      </div>

      <button
        type="button"
        aria-label={`Remove ${phaseLabel(props.phase)} interval`}
        onClick={props.onRemove}
        class="grid h-7 w-6 shrink-0 place-items-center rounded-md text-muted/60 transition hover:text-chalk active:bg-raised sm:w-7"
      >
        <IconTrash class="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

function RoundStrip(props: {
  phases: Phase[]
  onEdit: (id: string) => void
  height: string
}): JSX.Element {
  const roundSecs = (): number =>
    props.phases.reduce((sum, phase) => sum + phase.secs, 0)

  return (
    <Show when={props.phases.length > 0 && roundSecs() > 0}>
      <div
        class={[
          'flex w-full gap-0.5 overflow-hidden rounded-lg',
          props.height,
        ].join(' ')}
      >
        <For each={props.phases}>
          {(phase) => (
            <button
              type="button"
              aria-label={`Edit ${phase.secs} seconds`}
              title={`${phaseLabel(phase)} · ${formatSecs(phase.secs)}`}
              onClick={() => props.onEdit(phase.id)}
              class="relative h-full min-w-[2px] transition hover:brightness-110"
              style={{
                flex: `${Math.max(phase.secs, 1)} 1 0%`,
                'background-color': phaseColor(phase),
              }}
            >
              <Show when={phase.secs / roundSecs() > 0.22}>
                <span class="absolute inset-0 grid place-items-center text-[9px] font-semibold tabular-nums text-ink/70">
                  {formatSecs(phase.secs)}
                </span>
              </Show>
            </button>
          )}
        </For>
      </div>
    </Show>
  )
}
