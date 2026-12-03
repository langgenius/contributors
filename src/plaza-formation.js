export const FORMATION_LETTERS = ['D', 'I', 'F', 'Y']
export const PLAZA_CAPACITY = 126

// Compact 5-row retro arcade / TUI italic block glyphs.
// Single letter fits small crowds; >= 38 contributors unlocks full "DIFY".
// Overflow keeps stacking vertically onto the letter(s) so the silhouette stays crisp and thick.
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

const STEP_X = 2.1
const STEP_Z = 2.25
const ITALIC_SHEAR = 0.78
const STACK_Y = 2.48
const STACK_OFFSET_X = 0.14
const STACK_OFFSET_Z = -0.18
const WORD_GAP_COLS = 1.65

export function pickFormationLetter(random = Math.random) {
  const index = Math.floor(random() * FORMATION_LETTERS.length)
  return FORMATION_LETTERS[Math.max(0, Math.min(FORMATION_LETTERS.length - 1, index))]
}

export function resolveFormationLabel(letter, count) {
  return count >= FULL_WORD_THRESHOLD ? 'DIFY' : letter
}

function projectGrid(col, row, centerCol, centerRow, stepX, stepZ, shear) {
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
  const colCount = colOffset - WORD_GAP_COLS
  const cells = []
  // Fill full "DIFY" left-to-right from top-left row-by-row.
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

function poseForLayer(cell, layer, isTopOfColumn) {
  if (layer === 0) return { pose: isTopOfColumn ? 'stand' : 'base', tiltZ: 0 }
  if (isTopOfColumn) {
    if (cell.row === 0) return { pose: 'cheer', tiltZ: 0 }
    if (cell.localCol === 0) return { pose: 'wing-left', tiltZ: 0.12 }
    if (cell.localCol === cell.localCols - 1) return { pose: 'wing-right', tiltZ: -0.12 }
    return { pose: 'cheer', tiltZ: 0 }
  }
  return { pose: 'stack', tiltZ: 0 }
}

export function buildFormationSlots(letter, count) {
  if (count <= 0) return []
  const fullWord = count >= FULL_WORD_THRESHOLD
  const { cells, colCount } = fullWord ? fullWordCells() : glyphCells(letter)
  const centerCol = (colCount - 1) / 2
  const centerRow = 2
  const stepX = fullWord ? 1.82 : STEP_X
  const stepZ = fullWord ? 2.18 : STEP_Z
  const shear = fullWord ? 0.68 : ITALIC_SHEAR
  const baseScale = fullWord ? 0.92 : 0.98
  const layerHeight = STACK_Y * (baseScale / 0.98)

  const cellCount = cells.length
  const slots = []

  // Continuously stack layer 0, layer 1, layer 2, ... directly onto the letter silhouette.
  for (let i = 0; i < count; i++) {
    const layer = Math.floor(i / cellCount)
    const cellIndex = i % cellCount
    const cell = cells[cellIndex]
    const isTopOfColumn = i + cellCount >= count
    const { x, z } = projectGrid(cell.col, cell.row, centerCol, centerRow, stepX, stepZ, shear)
    const { pose, tiltZ } = poseForLayer(cell, layer, isTopOfColumn)
    const scale = Math.max(0.84, baseScale - layer * 0.025)

    slots.push({
      x: x + layer * STACK_OFFSET_X,
      y: 0.02 + layer * layerHeight,
      z: z + layer * STACK_OFFSET_Z,
      rotationY: 0.06,
      tiltZ,
      scale,
      pose,
      layer,
      zone: layer === 0 ? 'letter-base' : 'letter-stack',
      fullWord,
      col: cell.col,
      row: cell.row
    })
  }

  return slots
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
