import type { ExperienceMode } from '../../../../core/types/system.types'

/* Timing of slides 62–69 of the original concept (times in ms). */

export type PostOOBECue =
  | 'moment' | 'hello' | 'welcome' | 'preparing' | 'power'
  | 'almost' | 'congratulations' | 'enjoy'

export type PostOOBEStage = 'intro' | 'focus' | 'reveal'

interface Fade {
  from: number
  to: number
  fadeIn: number
  fadeOut: number
}

export interface PostOOBETimeline {
  cues: readonly (Fade & { cue: PostOOBECue })[]
  /** "Don't turn off your device" stays while the phrases above it change. */
  warning: Fade
  /** The artwork emerges from black together with the "preparing" phrase. */
  art: Fade
  focusAt: number
  revealAt: number
  endAt: number
  focusCycles: number
  focusRate: number
  revealRate: number
}

export interface PostOOBEFrame {
  stage: PostOOBEStage
  cue: PostOOBECue | null
  cueOpacity: number
  warningOpacity: number
  artOpacity: number
}

const FOCUS_CLIP_MS = 907 / 30 * 1000
const REVEAL_CLIP_MS = 493 / 30 * 1000

function build(options: {
  moment: Fade
  hello: number
  greetingFade: number
  focusAt: number
  /** Start of each focus phrase and end of the last, relative to focusAt. */
  phrases: readonly [number, number, number, number]
  phraseIn: number
  phraseOut: number
  focusCycles: number
  revealRate: number
}): PostOOBETimeline {
  const { hello, greetingFade, focusAt, phrases, phraseIn, phraseOut } = options
  const [, power, almost, focusMs] = phrases
  const revealAt = focusAt + focusMs
  const endAt = revealAt + REVEAL_CLIP_MS / options.revealRate

  const greeting = (cue: PostOOBECue, from: number) => ({
    cue,
    from,
    to: from + greetingFade * 2,
    fadeIn: greetingFade,
    fadeOut: greetingFade,
  })
  const phrase = (cue: PostOOBECue, from: number, to: number, fadeOut = phraseOut) => ({
    cue, from: focusAt + from, to: focusAt + to, fadeIn: phraseIn, fadeOut,
  })

  return {
    cues: [
      { cue: 'moment', ...options.moment },
      greeting('hello', hello),
      greeting('welcome', hello + greetingFade * 2),
      phrase('preparing', phrases[0], power),
      phrase('power', power, almost),
      phrase('almost', almost, focusMs, 500),
      greeting('congratulations', revealAt),
      greeting('enjoy', revealAt + greetingFade * 2),
    ],
    warning: { from: focusAt, to: revealAt, fadeIn: phraseIn, fadeOut: 500 },
    art: { from: focusAt, to: endAt, fadeIn: phraseIn, fadeOut: 300 },
    focusAt,
    revealAt,
    endAt,
    focusCycles: options.focusCycles,
    // Whole loops must fit the phrases: the reveal continues the last frame.
    focusRate: options.focusCycles * FOCUS_CLIP_MS / focusMs,
    revealRate: options.revealRate,
  }
}

const authentic = build({
  moment: { from: 0, to: 6000, fadeIn: 500, fadeOut: 500 },
  hello: 9000,
  greetingFade: 4000,
  focusAt: 29000,
  phrases: [0, 60500, 134500, 178000],
  phraseIn: 4000,
  phraseOut: 3000,
  focusCycles: 6,
  revealRate: 1,
})

const express = build({
  moment: { from: 0, to: 3000, fadeIn: 400, fadeOut: 400 },
  hello: 4500,
  greetingFade: 2000,
  focusAt: 14500,
  phrases: [0, 5000, 10000, FOCUS_CLIP_MS / 2],
  phraseIn: 1800,
  phraseOut: 1200,
  focusCycles: 1,
  revealRate: 2,
})

export function getPostOOBETimeline(mode: ExperienceMode): PostOOBETimeline {
  return mode === 'express' ? express : authentic
}

function opacityAt(fade: Fade, time: number): number {
  const linear = Math.max(0, Math.min(
    1,
    (time - fade.from) / fade.fadeIn,
    (fade.to - time) / fade.fadeOut,
  ))
  // Soft start and finish, so no phrase pops in or out.
  return (1 - Math.cos(Math.PI * linear)) / 2
}

export function resolvePostOOBEFrame(
  timeline: PostOOBETimeline,
  time: number,
): PostOOBEFrame {
  const active = timeline.cues.find(
    ({ from, to }) => time >= from && time < to,
  )

  return {
    stage: time < timeline.focusAt ? 'intro'
      : time < timeline.revealAt ? 'focus' : 'reveal',
    cue: active?.cue ?? null,
    cueOpacity: active ? opacityAt(active, time) : 0,
    warningOpacity: opacityAt(timeline.warning, time),
    artOpacity: opacityAt(timeline.art, time),
  }
}
