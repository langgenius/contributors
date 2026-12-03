export const FORMATION_LETTERS = ['D', 'I', 'F', 'Y']
export const PLAZA_CAPACITY = 126

// Compact 5-row retro arcade / TUI italic block glyphs so even ~16 contributors
// complete any D/I/F/Y letter and start stacking the second human-wall layer.
const GLYPHS = {
  D: [
    '###.',
    '#..#',
    '#..#',
    '#..#',
    '###.'
  ],
  I: [
    '###',
    '.#.',
    '.#.',
    '.#.',
    '###'
  ],
  F: [
    '####',
    '#...',
    '###.',
    '#...',
    '#...'
  ],
  Y: [
    '#...#',
    '.#.#.',
    '..#..',
    '..#..',
    '..#..'
  ]
}

const STEP_X = 2.05
const STEP_Z = 2.15
const ITALIC_SHEAR = 0.78
const STACK_Y = 2.52
const STACK_OFFSET_X = 0.18
const STACK_OFFSET_Z = -0.24

export function pickFormationLetter(random = Math.random) {
  const index = Math.floor(random() * FORMATION_LETTERS.length)
  return FORMATION_LETTERS[Math.max(0, Math.min(FORMATION_LETTERS.length - 1, index))]
}

function projectGrid(col, row, centerCol, centerRow) {
  const relRow = row - centerRow
  const x = (col - centerCol) * STEP_X - relRow * ITALIC_SHEAR
  const z = relRow * STEP_Z
  return { x, z }
}

function glyphCells(letter) {
  const rows = GLYPHS[letter] || GLYPHS.D
  const rowCount = rows.length
  const colCount = rows[0].length
  const cells = []
  // Fill strictly from top-left, left-to-right, row-by-row.
  for (let row = 0; row < rowCount; row++) {
    for (let col = 0; col < colCount; col++) {
      if (rows[row][col] === '#') cells.push({ col, row })
    }
  }
  return { cells, rowCount, colCount }
}

function stackPoseFor(cell, rowCount, colCount) {
  if (cell.row === 0) return { pose: 'cheer', tiltZ: 0 }
  if (cell.col === 0) return { pose: 'wing-left', tiltZ: 0.14 }
  if (cell.col === colCount - 1) return { pose: 'wing-right', tiltZ: -0.14 }
  if (cell.row === rowCount - 1) return { pose: 'stack', tiltZ: 0 }
  return { pose: 'stack', tiltZ: 0 }
}

function ringPerimeter(minCol, maxCol, minRow, maxRow, step = 1) {
  const points = []
  // Start from top-left and walk clockwise around the letter.
  for (let col = minCol; col <= maxCol + 1e-6; col += step) points.push({ col, row: minRow })
  for (let row = minRow + step; row <= maxRow + 1e-6; row += step) points.push({ col: maxCol, row })
  for (let col = maxCol - step; col >= minCol - 1e-6; col -= step) points.push({ col, row: maxRow })
  for (let row = maxRow - step; row > minRow + 1e-6; row -= step) points.push({ col: minCol, row })
  return points
}

export function buildFormationSlots(letter, count) {
  if (count <= 0) return []
  const { cells, rowCount, colCount } = glyphCells(letter)
  const centerCol = (colCount - 1) / 2
  const centerRow = (rowCount - 1) / 2
  const slots = []

  // 1. Base wall layer: top-left to bottom-right forming the italic block letter.
  for (const cell of cells) {
    const { x, z } = projectGrid(cell.col, cell.row, centerCol, centerRow)
    slots.push({
      x,
      y: 0.02,
      z,
      rotationY: 0.08,
      tiltZ: 0,
      scale: 0.98,
      pose: 'base',
      layer: 0,
      zone: 'letter-base',
      col: cell.col,
      row: cell.row
    })
  }

  // 2. Stacked human-wall upper layer: adds TUI/arcade block extrusion + acrobat poses.
  for (const cell of cells) {
    const { x, z } = projectGrid(cell.col, cell.row, centerCol, centerRow)
    const { pose, tiltZ } = stackPoseFor(cell, rowCount, colCount)
    slots.push({
      x: x + STACK_OFFSET_X,
      y: 0.02 + STACK_Y,
      z: z + STACK_OFFSET_Z,
      rotationY: 0.04,
      tiltZ,
      scale: 0.94,
      pose,
      layer: 1,
      zone: 'letter-stack',
      col: cell.col,
      row: cell.row
    })
  }

  // 3. Overflow rings surrounding the italic letter, starting from top-left clockwise.
  let ringIndex = 0
  while (slots.length < count) {
    const padCol = 1.9 + ringIndex * 1.45
    const padRow = 1.8 + ringIndex * 1.35
    const step = ringIndex === 0 ? 1.12 : 1.22
    const perimeter = ringPerimeter(-padCol, colCount - 1 + padCol, -padRow, rowCount - 1 + padRow, step)
    for (let i = 0; i < perimeter.length && slots.length < count; i++) {
      const point = perimeter[i]
      const { x, z } = projectGrid(point.col, point.row, centerCol, centerRow)
      const faceCenter = Math.atan2(-x, -z) * 0.35
      slots.push({
        x,
        y: 0.02,
        z,
        rotationY: faceCenter,
        tiltZ: 0,
        scale: 0.92,
        pose: i % 3 === 0 ? 'cheer' : 'stand',
        layer: 0,
        zone: 'ring',
        ring: ringIndex + 1,
        col: point.col,
        row: point.row
      })
    }
    ringIndex++
  }

  return slots.slice(0, count)
}

export function letterWallCapacity(letter) {
  const { cells } = glyphCells(letter)
  return { base: cells.length, total: cells.length * 2 }
}

export function formationSpan(slots) {
  if (!slots.length) return { radius: 6, centerX: 0, centerZ: 0, maxY: 3.5 }
  let minX = Infinity, maxX = -Infinity
  let minZ = Infinity, maxZ = -Infinity
  let maxY = 0
  for (const s of slots) {
    minX = Math.min(minX, s.x - 1)
    maxX = Math.max(maxX, s.x + 1)
    minZ = Math.min(minZ, s.z - 1)
    maxZ = Math.max(maxZ, s.z + 1)
    maxY = Math.max(maxY, s.y + 3.4 * s.scale)
  }
  const spanX = maxX - minX
  const spanZ = maxZ - minZ
  return {
    radius: Math.max(5.5, Math.hypot(spanX, spanZ) * 0.5),
    centerX: (minX + maxX) / 2,
    centerZ: (minZ + maxZ) / 2,
    maxY
  }
}
