import { describe, expect, it } from 'vitest'
import { createState, isComplete, placeTile, removeTile, revealHint, shareText } from './game'
import { PUZZLES, syllables } from './puzzles'

/**
 * Puzzle used by the logic tests.
 */
const puzzle = PUZZLES[0]!

/**
 * Places the tiles spelling a row, in order.
 */
function spell(state: ReturnType<typeof createState>, row: number) {
   return syllables(puzzle.rows[row]!.word).map((_, index) => placeTile(state, puzzle, `${row}-${index}`))
}

describe('puzzles', () => {
   it.each(PUZZLES.map((entry, index) => [index + 1, entry] as const))('n°%i forms a 2-to-5 syllable pyramid', (_, entry) => {
      expect(entry.rows.map(row => syllables(row.word).length)).toEqual([2, 3, 4, 5])
      for (const row of entry.rows) {
         expect(row.word).toMatch(/^[A-ZÀ-ÜŒ]+(-[A-ZÀ-ÜŒ]+)+$/)
         expect(row.clue.toUpperCase()).not.toContain(row.word.replaceAll('-', ''))
      }
   })
})

describe('game', () => {
   it('solves rows and moves to the next unsolved one', () => {
      const state = createState(puzzle, 1)
      expect(spell(state, 0)).toEqual(['placed', 'solved'])
      expect(state.activeRow).toBe(1)
      for (const row of [1, 2, 3])
         spell(state, row)
      expect(isComplete(state)).toBe(true)
      expect(shareText(state, puzzle, 1)).toContain('Sans faute !')
   })

   it('counts a mistake when a full row is wrong', () => {
      const state = createState(puzzle, 1)
      placeTile(state, puzzle, '0-1')
      expect(placeTile(state, puzzle, '0-0')).toBe('wrong')
      expect(state.mistakes[0]).toBe(1)
      expect(state.solved[0]).toBe(false)
   })

   it('accepts tiles from another row when the letters match', () => {
      const state = createState(PUZZLES[11]!, 1)
      placeTile(state, PUZZLES[11]!, '3-0')
      placeTile(state, PUZZLES[11]!, '0-1')
      state.activeRow = 1
      expect(placeTile(state, PUZZLES[11]!, '1-0')).toBe('placed')
   })

   it('lets a placed tile go back to the pool', () => {
      const state = createState(puzzle, 1)
      placeTile(state, puzzle, '0-0')
      removeTile(state, 0, 0)
      expect(state.rows[0]).toEqual([])
   })

   it('hints by keeping the right prefix and adding the next syllable', () => {
      const state = createState(puzzle, 1)
      state.activeRow = 3
      placeTile(state, puzzle, '3-0')
      placeTile(state, puzzle, '2-0')
      revealHint(state, puzzle)
      expect(state.rows[3]!.map(id => state.tiles.find(tile => tile.id === id)!.text)).toEqual(['A', 'GRI'])
      expect(state.hinted[3]).toBe(true)
   })

   it('shuffles the same way for the same seed', () => {
      expect(createState(puzzle, 7).order).toEqual(createState(puzzle, 7).order)
   })
})
