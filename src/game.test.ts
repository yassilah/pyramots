import { describe, expect, it } from 'vitest'
import { cellCount, cellText, clearAll, clearCell, correctCells, createState, FLOORS, generate, generateAsync, isSolved, isWord, links, mirror, moveTile, placeTile, revealHint, vocabularySize } from './game'

/**
 * New game for a level.
 */
function fresh(floors: number, level: number) {
   return createState({ floors, level }, generate(floors, level))
}

/**
 * Plays the generated solution tile by tile.
 */
function playSolution(state: ReturnType<typeof createState>) {
   state.solution.forEach((text, cell) => {
      state.selected = cell
      placeTile(state, state.tiles.find(tile => tile.text === text)!.id)
   })
}

describe('generate', () => {
   it.each(FLOORS)('builds %i-floor pyramids of distinct syllables whose links all spell words', (floors) => {
      for (const level of [1, 2, 3, 50, 999]) {
         const cells = generate(floors, level)
         expect(cells).toHaveLength(cellCount(floors))
         expect(new Set(cells).size).toBe(cells.length)
         for (const link of links(floors))
            expect(isWord(cells[link.top]!, cells[link.bottom]!)).toBe(true)
      }
   })

   it('builds the same pyramid in the background as in one go', async () => {
      expect(await generateAsync(5, 3)).toEqual(generate(5, 3))
   })

   it('draws later levels from a wider vocabulary, up to the whole lexicon', () => {
      expect(vocabularySize(4, 1)).toBeLessThan(vocabularySize(4, 30))
      expect(vocabularySize(4, 10_000)).toBe(vocabularySize(5, 10_000))
   })

   it('gives everyone the same pyramid for a level', () => {
      expect(generate(4, 12)).toEqual(generate(4, 12))
      expect(generate(4, 12)).not.toEqual(generate(4, 13))
   })
})

describe('game', () => {
   it('is solved once every link spells a word', () => {
      const state = fresh(3, 1)
      playSolution(state)
      expect(isSolved(state)).toBe(true)
      clearCell(state, 0)
      expect(isSolved(state)).toBe(false)
   })

   it('accepts any arrangement whose links are words, not only the generated one', () => {
      const state = fresh(4, 7)
      const mirrored = mirror(state.solution, 4)
      expect(mirrored).not.toEqual(state.solution)
      mirrored.forEach((text, cell) => {
         state.selected = cell
         placeTile(state, state.tiles.find(tile => tile.text === text)!.id)
      })
      expect(isSolved(state)).toBe(true)
   })

   it('marks syllables in their solution spot, following the mirror once the player builds it', () => {
      const state = fresh(4, 7)
      const tileFor = (text: string) => state.tiles.find(tile => tile.text === text)!.id
      moveTile(state, tileFor(state.solution[1]!), 1)
      moveTile(state, tileFor(state.solution[4]!), 3)
      expect(correctCells(state).slice(0, 4)).toEqual([false, true, false, false])
      const mirrored = mirror(state.solution, 4)
      clearAll(state)
      moveTile(state, tileFor(mirrored[1]!), 1)
      moveTile(state, tileFor(mirrored[3]!), 3)
      expect(correctCells(state).slice(0, 4)).toEqual([false, true, false, true])
      revealHint(state)
      expect(cellText(state, 0)).toBe(mirrored[0])
   })

   it('fills the selected cell then moves to the next empty one', () => {
      const state = fresh(3, 1)
      placeTile(state, state.order[0]!)
      expect(state.cells[0]).toBe(state.order[0])
      expect(state.selected).toBe(1)
      placeTile(state, state.order[0]!)
      expect(state.cells[1]).toBe('')
   })

   it('drops a dragged tile on a cell, swapping with the tile already there', () => {
      const state = fresh(3, 1)
      const [first, second, third] = state.order
      moveTile(state, first!, 2)
      moveTile(state, second!, 4)
      moveTile(state, first!, 4)
      expect(state.cells[4]).toBe(first)
      expect(state.cells[2]).toBe(second)
      moveTile(state, third!, 4)
      expect(state.cells[4]).toBe(third)
      expect(state.cells.includes(first!)).toBe(false)
   })

   it('hints with the generated syllable, moving it from a wrong cell', () => {
      const state = fresh(3, 1)
      const topTile = state.tiles.find(tile => tile.text === state.solution[0])!
      state.selected = 4
      placeTile(state, topTile.id)
      revealHint(state)
      expect(state.cells[0]).toBe(topTile.id)
      expect(state.cells[4]).toBe('')
      expect(state.hints).toBe(1)
   })
})
