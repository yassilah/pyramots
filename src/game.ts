import type { Puzzle } from './puzzles'
import { syllables } from './puzzles'

/**
 * Fresh state for a puzzle, with the syllable tiles shuffled by a seed.
 */
export function createState(puzzle: Puzzle, seed: number) {
   const tiles = puzzle.rows.flatMap((row, rowIndex) => {
      return syllables(row.word).map((text, index) => ({ id: `${rowIndex}-${index}`, text }))
   })
   return {
      order: shuffle(tiles.map(tile => tile.id), seed),
      tiles,
      rows: puzzle.rows.map((): string[] => []),
      solved: puzzle.rows.map(() => false),
      mistakes: puzzle.rows.map(() => 0),
      hinted: puzzle.rows.map(() => false),
      activeRow: 0,
   } satisfies GameState
}

/**
 * Puts a tile in the active row and checks the row once it is full.
 */
export function placeTile(state: GameState, puzzle: Puzzle, tileId: string) {
   if (usedIds(state).has(tileId))
      return
   const row = writableRow(state)
   if (row === undefined)
      return
   state.activeRow = row
   state.rows[row]!.push(tileId)
   return checkRow(state, puzzle, row)
}

/**
 * Takes a tile out of an unsolved row.
 */
export function removeTile(state: GameState, row: number, index: number) {
   if (state.solved[row])
      return
   state.rows[row]!.splice(index, 1)
   state.activeRow = row
}

/**
 * Empties an unsolved row.
 */
export function clearRow(state: GameState, row: number) {
   if (!state.solved[row])
      state.rows[row] = []
}

/**
 * Makes an unsolved row the one that receives tiles.
 */
export function selectRow(state: GameState, row: number) {
   if (!state.solved[row])
      state.activeRow = row
}

/**
 * Keeps the correct start of the active row and adds its next syllable.
 */
export function revealHint(state: GameState, puzzle: Puzzle) {
   const row = writableRow(state)
   if (row === undefined)
      return
   const answer = syllables(puzzle.rows[row]!.word)
   const placed = state.rows[row]!
   let keep = 0
   while (keep < placed.length && tileText(state, placed[keep]!) === answer[keep])
      keep++
   placed.splice(keep)
   const wanted = answer[keep]!
   const used = usedIds(state)
   let tile = state.tiles.find(candidate => candidate.text === wanted && !used.has(candidate.id))
   if (!tile) {
      tile = state.tiles.find(candidate => candidate.text === wanted && state.rows.some((ids, index) => !state.solved[index] && index !== row && ids.includes(candidate.id)))
      if (!tile)
         return
      for (const ids of state.rows) {
         const index = ids.indexOf(tile.id)
         if (index !== -1)
            ids.splice(index, 1)
      }
   }
   state.activeRow = row
   state.hinted[row] = true
   placed.push(tile.id)
   return checkRow(state, puzzle, row)
}

/**
 * Ids of every tile currently sitting in a row.
 */
export function usedIds(state: GameState) {
   return new Set(state.rows.flat())
}

/**
 * Whether every row of the pyramid is built.
 */
export function isComplete(state: GameState) {
   return state.solved.every(Boolean)
}

/**
 * Spoiler-free result to paste in a chat.
 */
export function shareText(state: GameState, puzzle: Puzzle, number: number) {
   const width = syllables(puzzle.rows.at(-1)!.word).length
   const lines = puzzle.rows.map((row, index) => {
      const count = syllables(row.word).length
      const square = state.mistakes[index] ? '🟧' : state.hinted[index] ? '🟨' : '🟩'
      return `${' '.repeat(width - count)}${square.repeat(count)}`
   })
   const mistakes = state.mistakes.reduce((sum, value) => sum + value, 0)
   return [
      `Pyramots n°${number} · ${puzzle.theme}`,
      ...lines,
      mistakes ? `${mistakes} erreur${mistakes > 1 ? 's' : ''}` : 'Sans faute !',
   ].join('\n')
}

/**
 * Deterministic shuffle so a puzzle keeps the same layout across visits.
 */
export function shuffle<T>(items: T[], seed: number) {
   const result = [...items]
   let value = seed >>> 0
   for (let index = result.length - 1; index > 0; index--) {
      value = (value + 0x6D2B79F5) >>> 0
      let mixed = Math.imul(value ^ (value >>> 15), value | 1)
      mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61)
      const random = ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
      const swap = Math.floor(random * (index + 1))
      ;[result[index], result[swap]] = [result[swap]!, result[index]!]
   }
   return result
}

/**
 * Row that receives the next tile: the active one, else the first unsolved one.
 */
function writableRow(state: GameState) {
   if (!state.solved[state.activeRow])
      return state.activeRow
   const next = state.solved.findIndex(solved => !solved)
   return next === -1 ? undefined : next
}

/**
 * Syllable shown on a tile.
 */
function tileText(state: GameState, tileId: string) {
   return state.tiles.find(tile => tile.id === tileId)!.text
}

/**
 * Marks a full row solved or wrong and moves on to the next unsolved row.
 */
function checkRow(state: GameState, puzzle: Puzzle, row: number) {
   const answer = syllables(puzzle.rows[row]!.word)
   const placed = state.rows[row]!
   if (placed.length < answer.length)
      return 'placed'
   if (placed.map(id => tileText(state, id)).join('') !== answer.join('')) {
      state.mistakes[row]!++
      return 'wrong'
   }
   state.solved[row] = true
   const next = state.solved.findIndex(solved => !solved)
   state.activeRow = next === -1 ? row : next
   return 'solved'
}

export interface Tile {
   id: string
   text: string
}

export interface GameState {
   order: string[]
   tiles: Tile[]
   rows: string[][]
   solved: boolean[]
   mistakes: number[]
   hinted: boolean[]
   activeRow: number
}

export type PlaceResult = ReturnType<typeof placeTile>
