export const FORMATION_LETTERS = ['D', 'I', 'F', 'Y']
export const PLAZA_CAPACITY = 126

// Compact 5-row retro arcade / TUI italic block glyphs.
// Single letter fits ~16 contributors; >= 38 contributors automatically unlocks full "DIFY".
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

export const FULL_WORD_THRESHOLD = FORMATION_LETTERS.reduce(
  (sum, ch) => sum + GLYPHS[ch].join('').replaceAll('.', '').length,
  0
) // 12 + 9 + 10 + 7 = 38

const STEP_X = 2.05
const STEP_Z = 2.15
const ITALIC_SHEAR = 0.78
const STACK_Y = 2.52
const STACK_OFFSET_X = 0.18
const STACK_OFFSET_Z = -0.24
const WORD_GAP_COLS = 1

export function pickFormationLetter(random = Math.random) {
  const index = Math.floor(random() * FORMATION_LETTERS.length)
  return FORMATION_LETTERS[Math.max(0, Math.min(FORMATION_LETTERS.length - 1, index))]
}

export function resolveFormationLabel(letter, count) {
  return count >= FULL_WORD_THRESHOLD ? 'DIFY' : letter
}

function projectGrid(col, row, centerCol, centerRow, stepX = STEP_X, stepZ = STEP_Z, shear = ITALIC_SHEAR) {
  const relRow = row - centerRow
  const x = (col - centerCol) * stepX - relRow * shear
  const z = relRow * stepZ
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
      if (rows[row][col] === '#') cells.push({ col, row, localCol: col, localCols: colCount })
    }
  }
  return { cells, rowCount, colCount }
}

function fullWordCells() {
  const rowCount = 5
  let colOffset = 0
  const letterLayouts = FORMATION_LETTERS.map(ch => {
    const rows = GLYPHS[ch]
    const width = rows[0].length
    const startCol = colOffset
    colOffset += width + WORD_GAP_COLS
    return { rows, width, startCol }
  })
  const colCount = colOffset - WORD_GAP_COLS // 4+1+3+1+4+1+5 = 19 cols
  const cells = []
  // Fill full "DIFY" left-to-right from top-left row-by-row so it reads naturally as one banner.
  for (let row = 0; row < rowCount; row++) {
    for (const part of letterLayouts) {
      for (let localCol = 0; localCol < part.width; localCol++) {
        if (part.rows[row][localCol] === '#') {
          cells.push({ col: part.startCol + localCol, row, localCol, localCols: part.width })
        }
      }
    }
  }
  return { cells, rowCount, colCount }
}

function stackPoseFor(cell, rowCount) {
  if (cell.row === 0) return { pose: 'cheer', tiltZ: 0 }
  if (cell.localCol === 0) return { pose: 'wing-left', tiltZ: 0.14 }
  if (cell.localCol === cell.localCols - 1) return { pose: 'wing-right', tiltZ: -0.14 }
  if (cell.row === rowCount - 1) return { pose: 'stack', tiltZ: 0 }
  return { pose: 'stack', tiltZ: 0 }
}

function ringPerimeter(minCol, maxCol, minRow, maxRow, step = 1) {
  const points = []
  // Start from top-left and walk clockwise around the formation.
  for (let col = minCol; col <= maxCol + 1e-6; col += step) points.push({ col, row: minRow })
  for (let row = minRow + step; row <= maxRow + 1e-6; row += step) points.push({ col: maxCol, row })
  for (let col = maxCol - step; col >= minCol - 1e-6; col -= step) points.push({ col, row: maxRow })
  for (let row = maxRow - step; row > minRow + 1e-6; row -= step) points.push({ col: minCol, row })
  return points
}

export function buildFormationSlots(letter, count) {
  if (count <= 0) return []
  const fullWord = count >= FULL_WORD_THRESHOLD
  const { cells, rowCount, colCount } = fullWord ? fullWordCells() : glyphCells(letter)
  const centerCol = (colCount - 1) / 2
  const centerRow = (rowCount - 1) / 2
  // Slightly tighten horizontal spacing for the 4-letter DIFY banner so it stays bold and readable.
  const stepX = fullWord ? 1.72 : STEP_X
  const stepZ = fullWord ? 2.02 : STEP_Z
  const shear = fullWord ? 0.66 : ITALIC_SHEAR
  const baseScale = fullWord ? 0.92 : 0.98
  const stackScale = fullWord ? 0.88 : 0.94
  const slots = []

  // 1. Base wall layer: top-left to bottom-right forming the italic block letter(s).
  for (const cell of cells) {
    const { x, z } = projectGrid(cell.col, cell.row, centerCol, centerRow, stepX, stepZ, shear)
    slots.push({
      x,
      y: 0.02,
      z,
      rotationY: 0.08,
      tiltZ: 0,
      scale: baseScale,
      pose: 'base',
      layer: 0,
      zone: 'letter-base',
      fullWord,
      col: cell.col,
      row: cell.row
    })
  }

  // 2. Stacked human-wall upper layer: adds TUI/arcade block extrusion + acrobat poses.
  for (const cell of cells) {
    const { x, z } = projectGrid(cell.col, cell.row, centerCol, centerRow, stepX, stepZ, shear)
    const { pose, tiltZ } = stackPoseFor(cell, rowCount)
    slots.push({
      x: x + STACK_OFFSET_X,
      y: 0.02 + STACK_Y * (baseScale / 0.98),
      z: z + STACK_OFFSET_Z,
      rotationY: 0.04,
      tiltZ,
      scale: stackScale,
      pose,
      layer: 1,
      zone: 'letter-stack',
      fullWord,
      col: cell.col,
      row: cell.row
    })
  }

  // 3. Overflow rings surrounding the italic letter(s), starting from top-left clockwise.
  let ringIndex = 0
  while (slots.length < count) {
    const padCol = (fullWord ? 1.8 : 1.9) + ringIndex * 1.45
    const padRow = (fullWord ? 1.75 : 1.8) + ringIndex * 1.35
    const step = ringIndex === 0 ? (fullWord ? 1.25 : 1.12) : 1.3
    const perimeter = ringPerimeter(-padCol, colCount - 1 + padCol, -padRow, rowCount - 1 + padRow, step)
    for (let i = 0; i < perimeter.length && slots.length < count; i++) {
      const point = perimeter[i]
      const { x, z } = projectGrid(point.col, point.row, centerCol, centerRow, stepX, stepZ, shear)
      const faceCenter = Math.atan2(-x, -z) * 0.35
      slots.push({
        x,
        y: 0.02,
        z,
        rotationY: faceCenter,
        tiltZ: 0,
        scale: fullWord ? 0.86 : 0.92,
        pose: i % 3 === 0 ? 'cheer' : 'stand',
        layer: 0,
        zone: 'ring',
        ring: ringIndex + 1,
        fullWord,
        col: point.col,
        row: point.row
      })
    }
    ringIndex++
  }

  return slots.slice(0, count)
}

export function letterWallCapacity(letter) {
  const { cells } = letter === 'DIFY' ? fullWordCells() : glyphCells(letter)
  return { base: cells.length, total: cells.length * 2 }
}

export function formationBounds(slots) {
  if (!slots.length) {
    return { minX: -5, maxX: 5, minZ: -5, maxZ: 5, spanX: 10, spanZ: 10, centerX: 0, centerZ: 0, maxY: 3.5 }
  }
  let minX = Infinity, maxX = -Infinity
  let minZ = Infinity, maxZ = -Infinity
  let maxY = 0
  for (const s of slots) {
    const pad = 1.05 * s.scale
    minX = Math.min(minX, s.x - pad)
    maxX = Math.max(maxX, s.x + pad)
    minZ = Math.min(minZ, s.z - pad)
    maxZ = Math.max(maxZ, s.z + pad)
    maxY = Math.max(maxY, s.y + 3.45 * s.scale)
  }
  return {
    minX,
    maxX,
    minZ,
    maxZ,
    spanX: maxX - minX,
    spanZ: maxZ - minZ,
    centerX: (minX + maxX) / 2,
    centerZ: (minZ + maxZ) / 2,
    maxY
  }
}
