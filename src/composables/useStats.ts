import type { GameState } from '../game'
import { computed, ref } from 'vue'
import { streaks } from '../daily'
import { FLOORS, puzzleId } from '../game'

/**
 * Storage key of every win, by puzzle id.
 */
const WINS_KEY = 'pyramots:v2:wins'

/**
 * Wins and streaks; each puzzle counts once, however often it is reloaded once solved.
 */
export function useStats() {
   /**
    * Hints used on each won puzzle, by puzzle id.
    */
   const wins = ref<Record<string, number>>(JSON.parse(localStorage.getItem(WINS_KEY) ?? '{}'))

   /**
    * Days whose challenge was won.
    */
   const dailyDays = computed(() => {
      return Object.keys(wins.value).filter(id => id.startsWith('jour:')).map(id => id.slice(5))
   })

   /**
    * Current and best daily streaks.
    */
   const streak = computed(() => {
      return streaks(dailyDays.value)
   })

   /**
    * Regular levels won per pyramid size.
    */
   const bySize = computed(() => {
      return FLOORS.map(floors => ({
         floors,
         count: Object.keys(wins.value).filter(id => id.startsWith(`${floors}:`)).length,
      }))
   })

   /**
    * Every win, daily or regular.
    */
   const total = computed(() => {
      return Object.keys(wins.value).length
   })

   /**
    * Share of wins without any hint, as a whole percentage.
    */
   const noHintRate = computed(() => {
      const values = Object.values(wins.value)
      return values.length ? Math.round((values.filter(hints => hints === 0).length / values.length) * 100) : 0
   })

   /**
    * Number of daily challenges won.
    */
   const dailyCount = computed(() => {
      return dailyDays.value.length
   })

   /**
    * Records a won puzzle, once.
    */
   function record(state: GameState) {
      const id = puzzleId(state)
      if (id in wins.value)
         return
      wins.value = { ...wins.value, [id]: state.hints }
      localStorage.setItem(WINS_KEY, JSON.stringify(wins.value))
   }

   return { streak, bySize, total, noHintRate, dailyCount, record }
}
