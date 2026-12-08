import lexicon from './lexicon.json'

/**
 * Pyramid sizes the player can pick, in floors.
 */
export const FLOORS = [3, 4, 5] as const

/**
 * Common words, used to generate every pyramid.
 */
const COMMON = lexicon.common.split(' ')

/**
 * Rarer words, also used for the tallest pyramids where common ones run out.
 */
const RARE = lexicon.rare.split(' ')

/**
 * Every accepted word, as `top-bottom` syllable pairs.
 */
const WORDS = new Set([...COMMON, ...RARE, ...lexicon.extra.split(' ')])

/**
 * Most search steps spent on one attempt before reseeding.
 */
const BUDGET = 50_000

/**
 * Syllable graphs by vocabulary, built on first use.
 */
const graphs = new Map<boolean, Map<string, string[]>>()

/**
 * Whether two syllables, read top then bottom, spell an accepted word.
 */
export function isWord(top: string, bottom: string) {
   return WORDS.has(`${top}-${bottom}`)
}

/**
 * Number of cells in a pyramid.
 */
export function cellCount(floors: number) {
   return (floors * (floors + 1)) / 2
}

/**
 * Flat index of the cell at a row and column.
 */
export function cellIndex(row: number, col: number) {
   return (row * (row + 1)) / 2 + col
}

/**
 * Every top-to-bottom link of a pyramid, as flat cell indices.
 */
export function links(floors: number) {
   const result: Link[] = []
   for (let row = 0; row < floors - 1; row++) {
      for (let col = 0; col <= row; col++) {
         const top = cellIndex(row, col)
         result.push({ top, bottom: cellIndex(row + 1, col) }, { top, bottom: cellIndex(row + 1, col + 1) })
      }
   }
   return result
}

/**
 * Deterministic pyramid for a size and level: one syllable per cell, every link a word.
 */
export function generate(floors: number, level: number) {
   const graph = syllableGraph(floors >= 5)
   for (let attempt = 0; ; attempt++) {
      const solution = search(graph, floors, random(level * 7919 + floors * 104_729 + attempt))
      if (solution)
         return solution
   }
}

/**
 * Fresh game for a size and level.
 */
export function createState(floors: number, level: number) {
   const solution = generate(floors, level)
   const tiles = solution.map((text, index) => ({ id: String(index), text }))
   return {
      floors,
      level,
      solution,
      tiles,
      order: shuffle(tiles.map(tile => tile.id), level * 31 + floors),
      cells: solution.map(() => ''),
      selected: 0,
      hints: 0,
   } satisfies GameState
}

/**
 * Drops a tile in the selected cell, swapping out what was there, and selects the next empty cell.
 */
export function placeTile(state: GameState, tileId: string) {
   if (state.cells.includes(tileId))
      return
   state.cells[state.selected] = tileId
   state.selected = nextEmpty(state)
}

/**
 * Drops a tile on a cell; a tile already there swaps into the dragged tile's old cell, or back to the pool.
 */
export function moveTile(state: GameState, tileId: string, cell: number) {
   const from = state.cells.indexOf(tileId)
   if (from === cell)
      return
   if (from !== -1)
      state.cells[from] = state.cells[cell]!
   state.cells[cell] = tileId
   state.selected = nextEmpty({ ...state, selected: cell })
}

/**
 * Sends a cell's tile back to the pool and selects that cell.
 */
export function clearCell(state: GameState, cell: number) {
   state.cells[cell] = ''
   state.selected = cell
}

/**
 * Empties the whole pyramid.
 */
export function clearAll(state: GameState) {
   state.cells = state.cells.map(() => '')
   state.selected = 0
}

/**
 * Puts the reference solution's syllable in the first cell that differs from it.
 */
export function revealHint(state: GameState) {
   const target = reference(state)
   const cell = target.findIndex((text, index) => cellText(state, index) !== text)
   if (cell === -1)
      return
   const tile = state.tiles.find(candidate => candidate.text === target[cell])!
   const from = state.cells.indexOf(tile.id)
   if (from !== -1)
      state.cells[from] = ''
   state.cells[cell] = tile.id
   state.hints++
   state.selected = nextEmpty(state)
}

/**
 * Generated solution or its left-right mirror, whichever the player is closer to; both are valid.
 */
export function reference(state: GameState) {
   const mirrored = mirror(state.solution, state.floors)
   const matches = (target: string[]) => target.filter((text, cell) => cellText(state, cell) === text).length
   return matches(mirrored) > matches(state.solution) ? mirrored : state.solution
}

/**
 * Cells holding the reference solution's syllable.
 */
export function correctCells(state: GameState) {
   const target = reference(state)
   return target.map((text, cell) => cellText(state, cell) === text)
}

/**
 * Pyramid flipped left to right, which keeps every link.
 */
export function mirror(cells: string[], floors: number) {
   return Array.from({ length: floors }, (_, row) => {
      return Array.from({ length: row + 1 }, (_, col) => cells[cellIndex(row, row - col)]!)
   }).flat()
}

/**
 * Syllable in a cell, empty when the cell is.
 */
export function cellText(state: GameState, cell: number) {
   return state.tiles.find(tile => tile.id === state.cells[cell])?.text ?? ''
}

/**
 * Whether a link holds two syllables that spell a word.
 */
export function isLinked(state: GameState, link: Link) {
   const top = cellText(state, link.top)
   const bottom = cellText(state, link.bottom)
   return Boolean(top && bottom && isWord(top, bottom))
}

/**
 * Whether every cell is filled and every link spells a word.
 */
export function isSolved(state: GameState) {
   return state.cells.every(Boolean) && links(state.floors).every(link => isLinked(state, link))
}

/**
 * Words spelled by the pyramid, top to bottom.
 */
export function spelledWords(state: GameState) {
   return links(state.floors).map(link => `${cellText(state, link.top)}${cellText(state, link.bottom)}`)
}

/**
 * Spoiler-free result to paste in a chat.
 */
export function shareText(state: GameState) {
   const rows = Array.from({ length: state.floors }, (_, row) => {
      return `${' '.repeat(state.floors - row - 1)}${'🟩'.repeat(row + 1)}`
   })
   const hints = state.hints ? `${state.hints} indice${state.hints > 1 ? 's' : ''}` : 'sans indice'
   return [`Pyramots · ${state.floors} paliers · niveau ${state.level}`, ...rows, `Réussi ${hints} !`].join('\n')
}

/**
 * Deterministic shuffle so a level keeps the same pool across visits.
 */
export function shuffle<T>(items: T[], seed: number) {
   const next = random(seed)
   const result = [...items]
   for (let index = result.length - 1; index > 0; index--) {
      const swap = Math.floor(next() * (index + 1))
      ;[result[index], result[swap]] = [result[swap]!, result[index]!]
   }
   return result
}

/**
 * Seeded pseudo-random generator (mulberry32).
 */
function random(seed: number) {
   let value = seed >>> 0
   return function next() {
      value = (value + 0x6D2B79F5) >>> 0
      let mixed = Math.imul(value ^ (value >>> 15), value | 1)
      mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61)
      return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
   }
}

/**
 * Syllables that can follow each syllable, from common words and optionally rare ones.
 */
function syllableGraph(withRare: boolean) {
   const cached = graphs.get(withRare)
   if (cached)
      return cached
   const graph = new Map<string, string[]>()
   for (const split of withRare ? [...COMMON, ...RARE] : COMMON) {
      const dash = split.indexOf('-')
      const top = split.slice(0, dash)
      graph.set(top, [...graph.get(top) ?? [], split.slice(dash + 1)])
   }
   graphs.set(withRare, graph)
   return graph
}

/**
 * Backtracking fill, row by row, of distinct syllables whose links all spell words.
 */
function search(graph: Map<string, string[]>, floors: number, next: () => number) {
   const cells: string[] = []
   const used = new Set<string>()
   const total = cellCount(floors)
   const tops = [...graph.keys()].filter(syllable => graph.get(syllable)!.length >= 2)
   let steps = 0

   function candidates(row: number, col: number) {
      if (row === 0)
         return shuffle(tops, Math.floor(next() * 2 ** 32))
      const left = col > 0 ? graph.get(cells[cellIndex(row - 1, col - 1)]!) ?? [] : undefined
      const right = col < row ? graph.get(cells[cellIndex(row - 1, col)]!) ?? [] : undefined
      const pool = left && right ? left.filter(syllable => right.includes(syllable)) : (left ?? right)!
      const fitting = pool.filter(syllable => !used.has(syllable) && (row === floors - 1 || (graph.get(syllable)?.length ?? 0) >= 2))
      return shuffle(fitting, Math.floor(next() * 2 ** 32))
   }

   function fill(index: number): boolean {
      if (++steps > BUDGET)
         return false
      if (index === total)
         return true
      const row = Math.floor((Math.sqrt(8 * index + 1) - 1) / 2)
      const col = index - cellIndex(row, 0)
      for (const syllable of candidates(row, col)) {
         cells[index] = syllable
         used.add(syllable)
         if (fill(index + 1))
            return true
         used.delete(syllable)
      }
      return false
   }

   return fill(0) ? cells : undefined
}

/**
 * First empty cell after the selected one, wrapping around, or the selected one when full.
 */
function nextEmpty(state: GameState) {
   const total = state.cells.length
   for (let offset = 1; offset <= total; offset++) {
      const cell = (state.selected + offset) % total
      if (!state.cells[cell])
         return cell
   }
   return state.selected
}

export interface Tile {
   id: string
   text: string
}

export interface Link {
   top: number
   bottom: number
}

export interface GameState {
   floors: number
   level: number
   solution: string[]
   tiles: Tile[]
   order: string[]
   cells: string[]
   selected: number
   hints: number
}
