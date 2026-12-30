import { playTone } from '../../gamepad/sounds'
import { clamp, createPress, font, pick, type Game } from './kit'

/* An island to build on, seen from a corner. It has no end: it is saved. */
const SIZE = 10
const TALL = 9
const HALF = 40
const SLOPE = 20
const TILE = 34

/* top, left and right side of each cube */
const blocks = [
  { id: 'grass', faces: ['#6cc45c', '#8a6238', '#6d4c2a'] },
  { id: 'wood', faces: ['#d9a663', '#a8733a', '#86592a'] },
  { id: 'plank', faces: ['#e8c48a', '#c79a58', '#a67d42'] },
  { id: 'brick', faces: ['#df6a5e', '#b3473f', '#8f342f'] },
  { id: 'stone', faces: ['#b9c2cc', '#8d98a5', '#717c8a'] },
  { id: 'leaf', faces: ['#4fae57', '#37893f', '#2a6d32'] },
  { id: 'glass', faces: ['#c4f0ffb8', '#8fd4f0a0', '#77c2e2a0'] },
  { id: 'lamp', faces: ['#fff0a8', '#ffd45c', '#f2b838'] },
] as const
const GRASS = 0
const WOOD = 1
const LEAF = 5
const LAMP = 7

const goals = ['blocksTen', 'blocksKinds', 'blocksTower', 'blocksTrees', 'blocksLamps'] as const

interface Island { stacks: number[][]; placed: number; used: number[]; done: number; time: number }
const newIsland = (): Island => ({
  stacks: Array.from({ length: SIZE * SIZE }, (_, i) => {
    const far = Math.hypot(i % SIZE - 4.5, Math.floor(i / SIZE) - 4.5)
    return i === 27 ? [GRASS, WOOD, WOOD, LEAF] : far < 5.7 ? [GRASS] : []
  }),
  placed: 0, used: [], done: 0, time: 8,
})

function restore(saved?: string): Island {
  try { return saved ? JSON.parse(saved) as Island : newIsland() } catch { return newIsland() }
}

export function createBlocks(saved?: string): Game {
  const press = createPress()
  const island = restore(saved)
  const { stacks } = island
  const neighbours: { x: number; y: number; fromX: number; fromY: number; part: number; wait: number; color: string }[] = []
  let sparks: { x: number; y: number; vx: number; vy: number; life: number; color: string }[] = []
  let cursor = { x: 4, y: 5 }
  let view = 0
  let chosen = 0
  let repeat = 0
  let party = 0
  let drop = 1
  const status = { score: 0, over: false, won: false }

  /* Turning the island only changes how it is looked at. */
  const turn = (x: number, y: number, times: number): [number, number] => {
    let point: [number, number] = [x, y]
    for (let i = 0; i < times; i++) point = [SIZE - 1 - point[1], point[0]]
    return point
  }
  const at = (x: number, y: number) => stacks[y * SIZE + x] as number[] | undefined
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < SIZE && y < SIZE
  const screen = (x: number, y: number, z: number): [number, number] => {
    const [vx, vy] = turn(x, y, view)
    return [640 + (vx - vy) * HALF, 262 + (vx + vy) * SLOPE - z * TILE]
  }
  const reached = () => [
    island.placed >= 10,
    island.used.length >= 6,
    stacks.some(stack => stack.length >= 8),
    stacks.filter(stack => stack.at(-1) === LEAF && stack.at(-2) === WOOD).length >= 3,
    stacks.filter(stack => stack.includes(LAMP)).length >= 4,
  ]
  function arrive(index: number) {
    const spot = stacks.findIndex((stack, i) => stack.length === 1 && i % 7 === index % 7)
    const cell = spot < 0 ? 44 : spot
    const x = cell % SIZE
    const y = Math.floor(cell / SIZE)
    neighbours.push({ x, y, fromX: x, fromY: y, part: 1, wait: pick(0, 1), color: ['#3aa0ff', '#ff7ab0', '#ffb03a', '#9b7bff', '#35c98b'][index % 5] })
  }
  const complete = () => goals.filter((_, i) => island.done & 1 << i).length
  goals.forEach((_, i) => { if (island.done & 1 << i) arrive(i) })

  function change(color: string) {
    const height = at(cursor.x, cursor.y)?.length ?? 0
    const [x, y] = screen(cursor.x, cursor.y, height)
    for (let i = 0; i < 9; i++) sparks.push({ x, y: y + 16, vx: pick(-120, 120), vy: pick(-170, -20), life: pick(.2, .5), color })
  }

  return {
    status,
    save: () => JSON.stringify(island),
    update(seconds, { pad }) {
      island.time += seconds
      repeat -= seconds
      party -= seconds
      drop = Math.min(1, drop + seconds * 7)
      const across = Math.abs(pad.x) > .5 ? Math.sign(pad.x) : 0
      const down = across ? 0 : Math.abs(pad.y) > .5 ? Math.sign(pad.y) : 0
      if (!across && !down) repeat = 0
      else if (repeat <= 0) {
        repeat = .17
        const [vx, vy] = turn(cursor.x, cursor.y, view)
        const [x, y] = turn(clamp(vx + across, 0, SIZE - 1), clamp(vy + down, 0, SIZE - 1), (4 - view) % 4)
        if (x !== cursor.x || y !== cursor.y) { cursor = { x, y }; playTone(420, .025, .16) }
      }
      if (press(pad, 'next', 'rb')) { chosen = (chosen + 1) % blocks.length; playTone(560, .04, .25) }
      if (press(pad, 'before', 'lb')) { chosen = (chosen + blocks.length - 1) % blocks.length; playTone(500, .04, .25) }
      if (press(pad, 'turn', 'y')) { view = (view + 1) % 4; playTone(360, .06, .25) }
      const stack = stacks[cursor.y * SIZE + cursor.x]
      if (press(pad, 'put', 'a') && stack.length < TALL) {
        stack.push(chosen)
        drop = 0
        island.placed++
        if (!island.used.includes(chosen)) island.used.push(chosen)
        change(blocks[chosen].faces[0])
        playTone(180 + stack.length * 34, .08, .5, 'triangle')
      }
      if (press(pad, 'take', 'x', 'b') && stack.length) {
        const gone = stack.pop() ?? 0
        change(blocks[gone].faces[1])
        playTone(130, .08, .5, 'triangle')
      }
      reached().forEach((ok, i) => {
        if (!ok || island.done & 1 << i) return
        island.done |= 1 << i
        party = 2.6
        arrive(i)
        playTone(523, .14, .5); playTone(659, .14, .5, 'sine', .1); playTone(784, .3, .5, 'sine', .2)
      })
      if (party > 0) for (let i = 0; i < 3; i++) sparks.push({ x: pick(200, 1080), y: pick(60, 260), vx: pick(-90, 90), vy: pick(-60, 60), life: pick(.5, 1), color: ['#ffd45c', '#ff7ab0', '#6fe7ff', '#8aff9d'][i] })
      for (const one of neighbours) {
        if (one.part < 1) { one.part = Math.min(1, one.part + seconds * 1.7); continue }
        one.wait -= seconds
        if (one.wait > 0) continue
        one.wait = pick(.3, 2.2)
        const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(Math.random() * 4)]
        const here = at(one.x, one.y)?.length ?? 0
        const there = inside(one.x + dx, one.y + dy) ? at(one.x + dx, one.y + dy)?.length ?? 0 : 0
        if (there > 0 && Math.abs(there - here) <= 1) { one.fromX = one.x; one.fromY = one.y; one.x += dx; one.y += dy; one.part = 0 }
      }
      sparks = sparks.filter(spark => { spark.x += spark.vx * seconds; spark.y += spark.vy * seconds; spark.vy += 420 * seconds; spark.life -= seconds; return spark.life > 0 })
      status.score = island.placed * 10 + complete() * 200
      status.won = complete() === goals.length
    },
    draw(c, { width, height, say }) {
      // One day lasts a minute and a half.
      const day = Math.cos(island.time / 90 * Math.PI * 2)
      const night = clamp(.5 - day * 1.6, 0, 1)
      const mix = (from: readonly number[], to: readonly number[]) => `rgb(${from.map((value, i) => Math.round(value + (to[i] - value) * night)).join()})`
      const sky = c.createLinearGradient(0, 0, 0, height)
      sky.addColorStop(0, mix([92, 182, 240], [10, 18, 52])); sky.addColorStop(.42, mix([190, 232, 250], [36, 48, 98])); sky.addColorStop(.43, mix([52, 160, 206], [12, 44, 84])); sky.addColorStop(1, mix([22, 104, 164], [6, 22, 52]))
      c.fillStyle = sky; c.fillRect(0, 0, width, height)
      if (night > .3) for (let i = 0; i < 46; i++) { c.fillStyle = `rgba(255,255,255,${night * (.4 + (i % 5) * .12)})`; c.fillRect((i * 211) % width, (i * 67) % 290, 3, 3) }
      c.fillStyle = night > .5 ? '#eef3ff' : '#fff2b0'; const orbit = island.time / 90 * Math.PI * 2; c.beginPath(); c.arc(1010 + Math.sin(orbit) * 90, 120 + (night > .5 ? 0 : (1 - day) * 60), 38, 0, 7); c.fill()
      c.fillStyle = `rgba(255,255,255,${.85 - night * .62})`
      for (let i = 0; i < 4; i++) { const x = (i * 410 + island.time * 9) % (width + 320) - 200; const y = 62 + i * 53 % 130; c.fillRect(x, y, 150, 26); c.fillRect(x + 32, y - 20, 84, 22) }
      c.fillStyle = '#ffffff30'
      for (let i = 0; i < 34; i++) c.fillRect((i * 173 + Math.sin(island.time + i) * 18) % width, 322 + (i * 61) % 390, 44, 3)

      const cells = Array.from({ length: SIZE * SIZE }, (_, i) => ({ x: i % SIZE, y: Math.floor(i / SIZE) })).map(cell => { const [vx, vy] = turn(cell.x, cell.y, view); return { ...cell, order: vx + vy } }).sort((a, b) => a.order - b.order)
      const cube = (x: number, y: number, kind: number, alone: boolean) => {
        const [top, one, other] = blocks[kind].faces
        c.fillStyle = one; c.beginPath(); c.moveTo(x - HALF, y); c.lineTo(x, y + SLOPE); c.lineTo(x, y + SLOPE + TILE); c.lineTo(x - HALF, y + TILE); c.fill()
        c.fillStyle = other; c.beginPath(); c.moveTo(x + HALF, y); c.lineTo(x, y + SLOPE); c.lineTo(x, y + SLOPE + TILE); c.lineTo(x + HALF, y + TILE); c.fill()
        if (kind === GRASS) { c.fillStyle = '#58ad4b'; c.beginPath(); c.moveTo(x - HALF, y); c.lineTo(x, y + SLOPE); c.lineTo(x + HALF, y); c.lineTo(x + HALF, y + 8); c.lineTo(x, y + SLOPE + 8); c.lineTo(x - HALF, y + 8); c.fill() }
        if (kind === 3 || kind === 2) { c.strokeStyle = '#0002'; c.lineWidth = 2; for (const line of [11, 22]) { c.beginPath(); c.moveTo(x - HALF, y + line); c.lineTo(x, y + SLOPE + line); c.lineTo(x + HALF, y + line); c.stroke() } }
        if (alone) { c.fillStyle = top; c.beginPath(); c.moveTo(x, y - SLOPE); c.lineTo(x + HALF, y); c.lineTo(x, y + SLOPE); c.lineTo(x - HALF, y); c.fill(); c.strokeStyle = '#ffffff2e'; c.lineWidth = 1.5; c.stroke() }
      }
      const ring = (x: number, y: number, color: string, thick: number) => { c.strokeStyle = color; c.lineWidth = thick; c.beginPath(); c.moveTo(x, y - SLOPE); c.lineTo(x + HALF, y); c.lineTo(x, y + SLOPE); c.lineTo(x - HALF, y); c.closePath(); c.stroke() }

      for (const cell of cells) {
        const stack = stacks[cell.y * SIZE + cell.x]
        const [x, y] = screen(cell.x, cell.y, 0)
        const current = cell.x === cursor.x && cell.y === cursor.y
        if (!stack.length) { c.fillStyle = '#ffffff12'; c.beginPath(); c.moveTo(x, y + TILE - SLOPE); c.lineTo(x + HALF, y + TILE); c.lineTo(x, y + TILE + SLOPE); c.lineTo(x - HALF, y + TILE); c.fill() }
        stack.forEach((kind, z) => {
          const last = z === stack.length - 1
          const next = stack[z + 1] as number | undefined
          cube(x, y - z * TILE - (current && last ? (1 - drop) * 46 : 0), kind, last || blocks[next ?? 0].id === 'glass')
        })
        const top = y - (stack.length - 1) * TILE
        if (current) {
          ring(x, top, '#000a', 7); ring(x, top, '#fff', 3.5)
          if (stack.length < TALL) { c.globalAlpha = .42 + Math.sin(island.time * 5) * .12; cube(x, top - TILE, chosen, true); c.globalAlpha = 1 }
        }
        for (const one of neighbours) {
          if (one.x !== cell.x || one.y !== cell.y) continue
          const from = screen(one.fromX, one.fromY, (at(one.fromX, one.fromY)?.length ?? 1) - 1)
          const px = from[0] + (x - from[0]) * one.part
          const py = from[1] + (top - from[1]) * one.part - Math.sin(one.part * Math.PI) * 20 - (party > 0 ? Math.abs(Math.sin(island.time * 9 + one.x)) * 14 : 0)
          c.fillStyle = '#0003'; c.beginPath(); c.ellipse(px, py, 15, 7, 0, 0, 7); c.fill()
          c.fillStyle = one.color; c.fillRect(px - 9, py - 24, 18, 22); c.fillStyle = '#f4d3b0'; c.fillRect(px - 12, py - 46, 24, 23); c.fillStyle = '#5b3a26'; c.fillRect(px - 12, py - 47, 24, 8); c.fillStyle = '#23334a'; c.fillRect(px - 6, py - 35, 4, 5); c.fillRect(px + 3, py - 35, 4, 5)
        }
      }
      if (night > .02) {
        c.fillStyle = `rgba(8,12,46,${night * .5})`; c.fillRect(0, 0, width, height)
        c.globalCompositeOperation = 'lighter'
        for (const cell of cells) stacks[cell.y * SIZE + cell.x].forEach((kind, z) => {
          if (kind !== LAMP) return
          const [x, y] = screen(cell.x, cell.y, z)
          const glow = c.createRadialGradient(x, y + 10, 4, x, y + 10, 150); glow.addColorStop(0, `rgba(255,206,96,${night * .42})`); glow.addColorStop(1, 'rgba(255,206,96,0)')
          c.fillStyle = glow; c.fillRect(x - 150, y - 140, 300, 300)
        })
        c.globalCompositeOperation = 'source-over'
      }
      // The cursor is never lost behind a tower.
      const [cursorX, cursorY] = screen(cursor.x, cursor.y, Math.max(0, stacks[cursor.y * SIZE + cursor.x].length - 1))
      c.globalAlpha = .55; ring(cursorX, cursorY, '#fff', 2.5); c.globalAlpha = 1
      for (const spark of sparks) { c.globalAlpha = clamp(spark.life * 3, 0, 1); c.fillStyle = spark.color.slice(0, 7); c.fillRect(spark.x, spark.y, 8, 8) }
      c.globalAlpha = 1

      // The requests of the neighbours.
      c.fillStyle = '#0009'; c.beginPath(); c.roundRect(28, 26, 424, 212, 12); c.fill()
      c.textAlign = 'left'; c.fillStyle = '#fff'; c.font = font(24); c.fillText(`${say('blocksGoals')}  ${complete()}/${goals.length}`, 48, 62)
      goals.forEach((goal, i) => {
        const done = !!(island.done & 1 << i)
        c.strokeStyle = done ? '#7ddc6b' : '#ffffff80'; c.lineWidth = 2.5; c.strokeRect(49, 82 + i * 30, 16, 16)
        if (done) { c.beginPath(); c.moveTo(52, 90 + i * 30); c.lineTo(56, 95 + i * 30); c.lineTo(63, 84 + i * 30); c.stroke() }
        c.fillStyle = done ? '#a9e79c' : '#fff'; c.font = font(19, 400); c.fillText(say(goal), 78, 97 + i * 30)
      })
      const start = width / 2 - blocks.length * 35
      c.fillStyle = '#0009'; c.beginPath(); c.roundRect(start - 14, height - 92, blocks.length * 70 + 28, 78, 12); c.fill()
      blocks.forEach((_, i) => {
        const x = start + 35 + i * 70
        if (i === chosen) { c.fillStyle = '#ffffff2e'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.roundRect(x - 31, height - 86, 62, 66, 8); c.fill(); c.stroke() }
        c.save(); c.translate(x, height - 63); c.scale(.6, .6); cube(0, 0, i, true); c.restore()
      })
      c.font = font(20, 500); c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(say(blocks[chosen].id), width / 2, height - 104)
    },
  }
}
