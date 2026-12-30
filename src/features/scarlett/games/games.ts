import type { PadButton } from '../../../core/gamepad/gamepad'
import type { AchievementId, GameId } from '../core/scarlett.catalog'
import { createBlocks } from './blocks'
import { createCircuit } from './circuit'
import { createForest } from './forest'
import type { Game } from './kit'
import { createOrbit } from './orbit'
import { createSignal } from './signal'
import { createSkate } from './skate'
import { createTide } from './tide'

interface GameDefinition {
  readonly create: (saved?: string) => Game
  /* Button and text of `play` for each control. */
  readonly controls: readonly (readonly [PadButton, string])[]
  /* For finishing once and for winning. */
  readonly first: AchievementId
  readonly best: AchievementId
}

export const games: Record<GameId, GameDefinition> = {
  circuit: { create: createCircuit, controls: [['left', 'steer'], ['rt', 'gas'], ['lt', 'brake']], first: 'racer', best: 'champion' },
  orbit: { create: createOrbit, controls: [['left', 'fly'], ['a', 'fire'], ['b', 'shield']], first: 'pilot', best: 'ace' },
  tide: { create: createTide, controls: [['left', 'dive'], ['a', 'sonar'], ['x', 'lamp']], first: 'diver', best: 'abyss' },
  forest: { create: createForest, controls: [['left', 'walk'], ['a', 'jump'], ['x', 'flare']], first: 'traveler', best: 'keeper' },
  blocks: { create: createBlocks, controls: [['left', 'move'], ['a', 'put'], ['x', 'take'], ['rb', 'switch'], ['y', 'rotate']], first: 'builder', best: 'architect' },
  signal: { create: createSignal, controls: [['left', 'explore'], ['a', 'run'], ['x', 'focus']], first: 'listener', best: 'answer' },
  skate: { create: createSkate, controls: [['left', 'spin'], ['a', 'ollie'], ['x', 'flipTrick'], ['y', 'grabTrick']], first: 'rider', best: 'legend' },
}
