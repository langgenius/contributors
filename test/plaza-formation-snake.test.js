import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildFormationSlots,
  FORMATION_LETTERS,
  letterWallCapacity,
  pickFormationLetter
} from '../src/plaza-formation.js'
import {
  createPlazaSnake,
  playerStepInterval,
  roamActiveFraction,
  roamStepInterval
} from '../src/plaza-snake.js'

function advance(game, seconds, step = 0.05) {
  const events = []
  let remaining = seconds
  while (remaining > 1e-6) {
    const dt = Math.min(step, remaining)
    events.push(...game.update(dt))
    remaining -= dt
  }
  return events
}

test('pickFormationLetter always picks one of D, I, F, Y', () => {
  const picked = new Set([0, 0.25, 0.5, 0.75, 0.999].map(v => pickFormationLetter(() => v)))
  assert.deepEqual([...picked].sort(), [...FORMATION_LETTERS].sort())
})

test('italic human-wall letter fills from top-left, stacks second layer, and wraps overflow in outer rings', () => {
  for (const letter of FORMATION_LETTERS) {
    const cap = letterWallCapacity(letter)
    const slots = buildFormationSlots(letter, 96)
    assert.equal(slots.length, 96)

    // Base layer fills strictly top-left to bottom-right.
    const base = slots.slice(0, cap.base)
    assert.ok(base.every(slot => slot.zone === 'letter-base' && slot.layer === 0 && slot.pose === 'base'))
    for (let i = 1; i < base.length; i++) {
      const prev = base[i - 1]
      const curr = base[i]
      assert.ok(curr.row > prev.row || (curr.row === prev.row && curr.col > prev.col))
    }

    // Top row is sheared right relative to bottom row for retro italic slant.
    const sameColTop = base.find(slot => slot.row === 0)
    const sameColBottom = base.find(slot => slot.row === 4 && slot.col === sameColTop.col)
    if (sameColTop && sameColBottom) {
      assert.ok(sameColTop.x > sameColBottom.x)
      assert.ok(sameColTop.z < sameColBottom.z)
    }

    // Second layer stacks vertically above the base layer.
    const stack = slots.slice(cap.base, cap.total)
    assert.equal(stack.length, cap.base)
    assert.ok(stack.every(slot => slot.zone === 'letter-stack' && slot.layer === 1 && slot.y > 2))

    // Overflow entries wrap around the letter in outer rings.
    const rings = slots.slice(cap.total)
    assert.ok(rings.length > 0)
    assert.ok(rings.every(slot => slot.zone === 'ring' && slot.ring >= 1))
  }
})

test('16 contributors complete every letter base and start stacking the second wall layer', () => {
  const sampleCount = 16
  for (const letter of FORMATION_LETTERS) {
    const cap = letterWallCapacity(letter)
    assert.ok(cap.base < sampleCount, `${letter} base (${cap.base}) should complete within ${sampleCount} contributors`)
    const slots = buildFormationSlots(letter, sampleCount)
    assert.equal(slots.length, sampleCount)
    assert.ok(slots.some(slot => slot.layer === 1))
  }
})

test('snake scatters non-head figures, grows when catching them, and ends on wall collision', () => {
  const grid = { cols: 9, rows: 7, cellSize: 1.5 }
  const game = createPlazaSnake({
    actorCount: 16,
    headIndex: 3,
    initialDirection: 'right',
    grid,
    random: () => 0.42
  })

  const start = game.getSnapshot()
  assert.equal(start.status, 'playing')
  assert.deepEqual(start.snake, [3])

  // Verify unique coordinates and initial safety buffer around head.
  const coords = new Set()
  const head = start.actors[3]
  for (const actor of start.actors) {
    const key = `${actor.gx},${actor.gy}`
    assert.ok(!coords.has(key), `duplicate cell ${key}`)
    coords.add(key)
    if (actor.index !== 3) {
      assert.equal(actor.role, 'free')
      assert.ok(Math.abs(actor.gx - head.gx) + Math.abs(actor.gy - head.gy) >= 3)
    }
  }

  // Place a free actor directly in front of the head and verify catching grows the train.
  const target = start.actors.find(a => a.role === 'free')
  target.gx = head.gx + 1
  target.gy = head.gy
  const events = advance(game, 0.25)
  assert.ok(events.some(ev => ev.event === 'caught' && ev.actorIndex === target.index))
  assert.equal(game.getSnapshot().length, 2)
  assert.equal(game.getSnapshot().snake[0], 3)
  assert.equal(game.getSnapshot().snake[1], target.index)

  // Keep moving right until hitting the right wall.
  let overEvent = null
  for (let step = 0; step < 30 && !overEvent; step++) {
    const batch = advance(game, 0.1)
    overEvent = batch.find(ev => ev.event === 'gameover') || null
  }
  assert.ok(overEvent)
  assert.equal(overEvent.reason, 'wall')
  const ended = game.getSnapshot()
  assert.equal(ended.status, 'gameover')
  assert.equal(ended.endReason, 'wall')
  assert.ok(ended.elapsed > 0)
})

test('snake ends when colliding with its own train body', () => {
  const grid = { cols: 11, rows: 11, cellSize: 1.5 }
  const game = createPlazaSnake({
    actorCount: 12,
    headIndex: 0,
    initialDirection: 'right',
    grid,
    random: () => 0.1
  })

  // Force-feed 4 actors directly ahead so the train reaches length 5.
  for (let i = 1; i <= 4; i++) {
    const snap = game.getSnapshot()
    const head = snap.actors[0]
    const free = snap.actors.find(a => a.role === 'free')
    free.gx = head.gx + 1
    free.gy = head.gy
    advance(game, 0.23)
  }
  assert.equal(game.getSnapshot().length, 5)

  // Turn down, left, then up into our own body.
  game.queueDirection('down')
  advance(game, 0.23)
  game.queueDirection('left')
  advance(game, 0.23)
  game.queueDirection('up')
  const events = advance(game, 0.23)
  assert.ok(events.some(ev => ev.event === 'gameover' && ev.reason === 'self'))
  assert.equal(game.getSnapshot().endReason, 'self')
})

test('free figures begin wandering randomly slower than the player as the train grows', () => {
  assert.equal(roamStepInterval(1), Infinity)
  assert.equal(roamActiveFraction(1), 0)

  for (const len of [2, 5, 10, 20, 40]) {
    const player = playerStepInterval(len)
    const roam = roamStepInterval(len)
    assert.ok(Number.isFinite(roam))
    assert.ok(roam > player, `expected roam (${roam}) to stay slower than player (${player}) at length ${len}`)
  }
  assert.ok(roamStepInterval(15) < roamStepInterval(2))
  assert.ok(roamActiveFraction(15) > roamActiveFraction(2))

  // Simulate roaming after growing to length 6 and verify free actors actually move safely.
  const grid = { cols: 15, rows: 13, cellSize: 1.5 }
  let seed = 7
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
  const game = createPlazaSnake({ actorCount: 24, headIndex: 0, initialDirection: 'right', grid, random: rand })
  for (let i = 0; i < 5; i++) {
    const snap = game.getSnapshot()
    const head = snap.actors[0]
    const free = snap.actors.find(a => a.role === 'free')
    free.gx = head.gx + 1
    free.gy = head.gy
    advance(game, 0.23)
  }
  // Turn down so we don't hit the right wall while observing roaming.
  game.queueDirection('down')
  const before = new Map(game.getSnapshot().actors.filter(a => a.role === 'free').map(a => [a.index, `${a.gx},${a.gy}`]))
  advance(game, 0.8)
  const after = game.getSnapshot().actors.filter(a => a.role === 'free')
  const movedCount = after.filter(a => before.get(a.index) !== `${a.gx},${a.gy}`).length
  assert.ok(movedCount > 0, 'expected some scattered figures to wander randomly as the train grew')

  // No overlaps or out-of-bounds after roaming.
  const occupied = new Set()
  for (const a of game.getSnapshot().actors) {
    assert.ok(a.gx >= 0 && a.gx < grid.cols && a.gy >= 0 && a.gy < grid.rows)
    const key = `${a.gx},${a.gy}`
    assert.ok(!occupied.has(key), `overlap at ${key}`)
    occupied.add(key)
  }
})
