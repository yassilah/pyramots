import type { Ref } from 'vue'
import type { GameState } from '../game'
import { computed, ref, watch } from 'vue'
import { clearRow, createState, isComplete, placeTile, removeTile, revealHint, selectRow, shareText, shuffle, usedIds } from '../game'
import { PUZZLES } from '../puzzles'

/**
 * Reactive game for the puzzle at `index`, saved in localStorage per puzzle.
 */
export function useGame(index: Ref<number>) {
   /**
    * Puzzle being played.
    */
   const puzzle = computed(() => {
      return PUZZLES[index.value]!
   })

   /**
    * Progress on the current puzzle.
    */
   const state = ref<GameState>(load(index.value))

   /**
    * Row that is shaking after a wrong answer.
    */
   const shakingRow = ref<number>()

   /**
    * Row that just got solved, for the pop animation.
    */
   const poppedRow = ref<number>()

   /**
    * Tiles still available, in pool order.
    */
   const pool = computed(() => {
      const used = usedIds(state.value)
      return state.value.order.map(id => ({ tile: tileById(id), used: used.has(id) }))
   })

   /**
    * Whether the pyramid is finished.
    */
   const complete = computed(() => {
      return isComplete(state.value)
   })

   /**
    * Text to share once the pyramid is finished.
    */
   const share = computed(() => {
      return shareText(state.value, puzzle.value, index.value + 1)
   })

   watch(index, (value) => {
      state.value = load(value)
      shakingRow.value = undefined
   })

   watch(state, (value) => {
      localStorage.setItem(storageKey(index.value), JSON.stringify(value))
   }, { deep: true })

   /**
    * Tile record for an id.
    */
   function tileById(id: string) {
      return state.value.tiles.find(tile => tile.id === id)!
   }

   /**
    * Plays a tile from the pool.
    */
   function place(id: string) {
      if (shakingRow.value === undefined)
         play(() => placeTile(state.value, puzzle.value, id))
   }

   /**
    * Sends a placed tile back to the pool.
    */
   function remove(row: number, position: number) {
      if (shakingRow.value === undefined)
         removeTile(state.value, row, position)
   }

   /**
    * Makes a row the target of the next tiles.
    */
   function select(row: number) {
      selectRow(state.value, row)
   }

   /**
    * Places the next correct syllable of the active row.
    */
   function hint() {
      if (shakingRow.value === undefined)
         play(() => revealHint(state.value, puzzle.value))
   }

   /**
    * Reorders the pool randomly.
    */
   function reshuffle() {
      state.value.order = shuffle(state.value.order, Date.now())
   }

   /**
    * Empties the active row.
    */
   function clearActive() {
      clearRow(state.value, state.value.activeRow)
   }

   /**
    * Starts the puzzle over.
    */
   function restart() {
      state.value = createState(puzzle.value, index.value + 1)
   }

   /**
    * Runs a move and animates the row it completed or got wrong.
    */
   function play(move: () => ReturnType<typeof placeTile>) {
      const before = [...state.value.solved]
      const result = move()
      const row = state.value.activeRow
      if (result === 'wrong') {
         shakingRow.value = row
         setTimeout(() => {
            clearRow(state.value, row)
            shakingRow.value = undefined
         }, 550)
      }
      if (result === 'solved') {
         poppedRow.value = state.value.solved.findIndex((solved, rowIndex) => solved && !before[rowIndex])
         setTimeout(() => {
            poppedRow.value = undefined
         }, 400)
      }
   }

   return { puzzle, state, pool, complete, share, shakingRow, poppedRow, place, remove, select, hint, reshuffle, clearActive, restart }
}

/**
 * Storage key of a puzzle's progress.
 */
function storageKey(index: number) {
   return `pyramots:v1:${index}`
}

/**
 * Saved progress for a puzzle, or a fresh state.
 */
function load(index: number) {
   const saved = localStorage.getItem(storageKey(index))
   if (saved)
      return JSON.parse(saved)
   return createState(PUZZLES[index]!, index + 1)
}
