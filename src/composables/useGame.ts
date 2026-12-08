import type { GameState, Puzzle } from '../game'
import type { DropTarget } from './useDragDrop'
import { computed, ref, watch } from 'vue'
import { DAILY_FLOORS, DAILY_LEVEL, today } from '../daily'
import { clearAll, clearCell, correctCells, createState, generate, generatePuzzle, isLinked, isSolved, links, moveTile, placeTile, puzzleId, puzzleSeed, revealHint, shareText, shuffle, spelledWords } from '../game'

/**
 * Storage key of the pyramid size picked for regular levels.
 */
const FLOORS_KEY = 'pyramots:v2:floors'

/**
 * Most moves kept for undo.
 */
const HISTORY = 50

/**
 * Game for the daily challenge or a regular level, with progress saved in localStorage and mirrored in the URL hash.
 */
export function useGame() {
   /**
    * Pyramid size picked for regular levels.
    */
   const floors = ref(Number(localStorage.getItem(FLOORS_KEY) ?? 4))

   /**
    * Progress on the puzzle on screen.
    */
   const state = ref<GameState>(initialState())

   /**
    * Whether a new pyramid is being generated.
    */
   const pending = ref(false)

   /**
    * Earlier cell layouts, most recent last.
    */
   const history = ref<{ cells: string[], selected: number }[]>([])

   /**
    * Whether the daily challenge is on screen.
    */
   const daily = computed(() => {
      return Boolean(state.value.day)
   })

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
    * Filled cells whose syllable is not in its solution spot.
    */
   const misplaced = computed(() => {
      return state.value.cells.map((tileId, cell) => Boolean(tileId) && !correct.value[cell])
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
    * Whether there is a move to undo.
    */
   const canUndo = computed(() => {
      return history.value.length > 0 && !solved.value
   })

   /**
    * Address that opens this very puzzle.
    */
   const link = computed(() => {
      return new URL(`${location.pathname}#${hashOf(state.value)}`, location.origin).href
   })

   /**
    * Result text to share.
    */
   const share = computed(() => {
      return shareText(state.value, link.value)
   })

   /**
    * Latest request to open a puzzle, so a slow generation never overwrites a newer choice.
    */
   let request = 0

   watch(state, (value) => {
      localStorage.setItem(storageKey(value), JSON.stringify(value))
   }, { deep: true })

   watch(() => puzzleId(state.value), () => {
      history.value = []
      window.history.replaceState(null, '', `#${hashOf(state.value)}`)
   }, { immediate: true })

   window.addEventListener('hashchange', followHash)

   /**
    * Opens the puzzle a changed URL hash names.
    */
   function followHash() {
      const puzzle = parseHash(location.hash)
      if (puzzle && puzzleId(puzzle) !== puzzleId(state.value))
         open(puzzle)
   }

   /**
    * Shows a puzzle: its saved progress, or a freshly generated pyramid.
    */
   async function open(puzzle: Puzzle) {
      const ticket = ++request
      if (!puzzle.day)
         floors.value = puzzle.floors
      const saved = savedState(puzzle)
      if (saved) {
         pending.value = false
         state.value = saved
         return
      }
      pending.value = true
      const solution = await generatePuzzle(puzzle)
      if (ticket !== request)
         return
      state.value = createState(puzzle, solution)
      pending.value = false
   }

   /**
    * Opens today's challenge.
    */
   function openDaily() {
      return open(dailyPuzzle())
   }

   /**
    * Opens the level last played at a size.
    */
   function openFloors(value: number) {
      localStorage.setItem(FLOORS_KEY, String(value))
      return open(lastLevel(value))
   }

   /**
    * Jumps to another level of the current size.
    */
   function goToLevel(level: number) {
      return open({ floors: floors.value, level: Math.max(1, level) })
   }

   /**
    * Runs a move that changes the cells, keeping the layout before it for undo.
    */
   function move(action: () => void) {
      if (solved.value || pending.value)
         return
      const before = { cells: [...state.value.cells], selected: state.value.selected }
      action()
      if (state.value.cells.join() === before.cells.join())
         return
      history.value.push(before)
      if (history.value.length > HISTORY)
         history.value.shift()
   }

   /**
    * Places a pool tile in the selected cell.
    */
   function place(tileId: string) {
      move(() => placeTile(state.value, tileId))
   }

   /**
    * Drops a dragged tile on a cell, or back in the pool.
    */
   function drop(tileId: string, target: DropTarget) {
      move(() => {
         if (target !== 'pool')
            moveTile(state.value, tileId, target)
         else if (state.value.cells.includes(tileId))
            clearCell(state.value, state.value.cells.indexOf(tileId))
      })
   }

   /**
    * Selects a cell, sending its tile back to the pool when it holds one.
    */
   function tapCell(cell: number) {
      if (solved.value)
         return
      if (state.value.cells[cell])
         move(() => clearCell(state.value, cell))
      else
         state.value.selected = cell
   }

   /**
    * Reveals one syllable of the solution.
    */
   function hint() {
      move(() => revealHint(state.value))
   }

   /**
    * Counts a check of the misplaced syllables as a hint; returns whether any is misplaced.
    */
   function check() {
      if (solved.value || !state.value.cells.some(Boolean))
         return false
      state.value.hints++
      return misplaced.value.some(Boolean)
   }

   /**
    * Puts back the layout before the last move.
    */
   function undo() {
      const previous = history.value.pop()
      if (!previous || solved.value)
         return
      state.value.cells = previous.cells
      state.value.selected = previous.selected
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
      move(() => clearAll(state.value))
   }

   /**
    * First puzzle on load: the one in the URL hash, else the level last played; generated at once.
    */
   function initialState() {
      const puzzle: Puzzle = parseHash(location.hash) ?? lastLevel(floors.value)
      if (!puzzle.day)
         floors.value = puzzle.floors
      return savedState(puzzle) ?? createState(puzzle, generate(puzzle.floors, puzzle.level, puzzleSeed(puzzle)))
   }

   return {
      floors,
      state,
      pending,
      daily,
      pool,
      linkStates,
      correct,
      misplaced,
      solved,
      words,
      share,
      canUndo,
      place,
      drop,
      tapCell,
      hint,
      check,
      undo,
      reshuffle,
      reset,
      openDaily,
      openFloors,
      goToLevel,
   }
}

/**
 * Today's challenge.
 */
function dailyPuzzle() {
   return { floors: DAILY_FLOORS, level: DAILY_LEVEL, day: today() }
}

/**
 * Level last played at a size, or its first level.
 */
function lastLevel(floors: number) {
   const saved = localStorage.getItem(storageKey({ floors, level: 1 }))
   return { floors, level: saved ? Number(JSON.parse(saved).level) : 1 }
}

/**
 * URL hash naming a puzzle: `jour` for today's challenge, `<floors>-<level>` otherwise.
 */
function hashOf(puzzle: Puzzle) {
   return puzzle.day ? 'jour' : `${puzzle.floors}-${puzzle.level}`
}

/**
 * Puzzle named by a URL hash, if it names one.
 */
function parseHash(hash: string) {
   if (hash === '#jour')
      return dailyPuzzle()
   const match = /^#([345])-(\d{1,6})$/.exec(hash)
   if (match)
      return { floors: Number(match[1]), level: Math.max(1, Number(match[2])) }
}

/**
 * Storage slot of a puzzle: one per regular size, one for the daily challenge.
 */
function storageKey(puzzle: Puzzle) {
   return `pyramots:v2:state:${puzzle.day ? 'jour' : puzzle.floors}`
}

/**
 * Saved progress in a puzzle's slot, when the slot holds that very puzzle.
 */
function savedState(puzzle: Puzzle) {
   const saved = localStorage.getItem(storageKey(puzzle))
   if (!saved)
      return
   const state: GameState = JSON.parse(saved)
   if (puzzleId(state) === puzzleId(puzzle))
      return state
}
