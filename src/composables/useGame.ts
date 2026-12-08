import type { GameState } from '../game'
import type { DropTarget } from './useDragDrop'
import { computed, ref, watch } from 'vue'
import { clearAll, clearCell, correctCells, createState, isLinked, isSolved, links, moveTile, placeTile, revealHint, shareText, shuffle, spelledWords } from '../game'

/**
 * Storage key of the chosen pyramid size.
 */
const FLOORS_KEY = 'pyramots:v2:floors'

/**
 * Game for the chosen pyramid size, each size keeping its own level and progress in localStorage.
 */
export function useGame() {
   /**
    * Pyramid size picked in the selector.
    */
   const floors = ref(Number(localStorage.getItem(FLOORS_KEY) ?? 4))

   /**
    * Progress on the current level.
    */
   const state = ref<GameState>(load(floors.value))

   /**
    * Pool tiles in display order, flagged when already placed.
    */
   const pool = computed(() => {
      return state.value.order.map((id) => {
         return { tile: state.value.tiles.find(tile => tile.id === id)!, used: state.value.cells.includes(id) }
      })
   })

   /**
    * Links with whether they currently spell a word.
    */
   const linkStates = computed(() => {
      return links(state.value.floors).map(link => ({ ...link, linked: isLinked(state.value, link) }))
   })

   /**
    * Cells whose syllable sits in its solution spot.
    */
   const correct = computed(() => {
      return correctCells(state.value)
   })

   /**
    * Whether the pyramid is complete and correct.
    */
   const solved = computed(() => {
      return isSolved(state.value)
   })

   /**
    * Words formed by the finished pyramid.
    */
   const words = computed(() => {
      return spelledWords(state.value)
   })

   /**
    * Result text to share.
    */
   const share = computed(() => {
      return shareText(state.value)
   })

   watch(floors, (value) => {
      localStorage.setItem(FLOORS_KEY, String(value))
      state.value = load(value)
   })

   watch(state, (value) => {
      localStorage.setItem(stateKey(value.floors), JSON.stringify(value))
   }, { deep: true })

   /**
    * Places a pool tile in the selected cell.
    */
   function place(tileId: string) {
      if (!solved.value)
         placeTile(state.value, tileId)
   }

   /**
    * Drops a dragged tile on a cell, or back in the pool.
    */
   function drop(tileId: string, target: DropTarget) {
      if (solved.value)
         return
      if (target !== 'pool')
         moveTile(state.value, tileId, target)
      else if (state.value.cells.includes(tileId))
         clearCell(state.value, state.value.cells.indexOf(tileId))
   }

   /**
    * Selects a cell, sending its tile back to the pool when it holds one.
    */
   function tapCell(cell: number) {
      if (solved.value)
         return
      if (state.value.cells[cell])
         clearCell(state.value, cell)
      else
         state.value.selected = cell
   }

   /**
    * Reveals one syllable of the generated solution.
    */
   function hint() {
      if (!solved.value)
         revealHint(state.value)
   }

   /**
    * Reorders the pool randomly.
    */
   function reshuffle() {
      state.value.order = shuffle(state.value.order, Date.now())
   }

   /**
    * Empties the pyramid.
    */
   function reset() {
      clearAll(state.value)
   }

   /**
    * Jumps to another level of the current size.
    */
   function goToLevel(level: number) {
      state.value = createState(floors.value, Math.max(1, level))
   }

   return { floors, state, pool, linkStates, correct, solved, words, share, place, drop, tapCell, hint, reshuffle, reset, goToLevel }
}

/**
 * Storage key of a size's current level.
 */
function stateKey(floors: number) {
   return `pyramots:v2:state:${floors}`
}

/**
 * Saved progress for a size, or its first level.
 */
function load(floors: number) {
   const saved = localStorage.getItem(stateKey(floors))
   return saved ? JSON.parse(saved) : createState(floors, 1)
}
