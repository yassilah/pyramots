<script setup lang="ts">
import { computed, ref } from 'vue'
import { useGame } from './composables/useGame'
import { dailyIndex, PUZZLES, syllables } from './puzzles'

/**
 * Puzzle of the day.
 */
const today = dailyIndex()

/**
 * Puzzle currently shown.
 */
const index = ref(today)

const { puzzle, state, pool, complete, share, shakingRow, poppedRow, place, remove, select, hint, reshuffle, clearActive, restart } = useGame(index)

/**
 * Whether the rules overlay is open.
 */
const showHelp = ref(localStorage.getItem('pyramots:seen-help') === null)

/**
 * Feedback after sharing the result.
 */
const shareLabel = ref('Partager')

/**
 * Rows with their syllable count and placed tiles.
 */
const rows = computed(() => {
   return puzzle.value.rows.map((row, rowIndex) => {
      const placed = state.value.rows[rowIndex]!
      return {
         clue: row.clue,
         size: syllables(row.word).length,
         tiles: placed.map(id => state.value.tiles.find(tile => tile.id === id)!),
         solved: state.value.solved[rowIndex]!,
         active: !complete.value && state.value.activeRow === rowIndex,
      }
   })
})

/**
 * Total wrong attempts on this puzzle.
 */
const mistakes = computed(() => {
   return state.value.mistakes.reduce((sum, value) => sum + value, 0)
})

/**
 * Moves to another puzzle.
 */
function go(offset: number) {
   index.value = (index.value + offset + PUZZLES.length) % PUZZLES.length
   shareLabel.value = 'Partager'
}

/**
 * Closes the rules and remembers they were seen.
 */
function closeHelp() {
   showHelp.value = false
   localStorage.setItem('pyramots:seen-help', '1')
}

/**
 * Shares the result through the system sheet or the clipboard.
 */
async function shareResult() {
   if (navigator.share) {
      await navigator.share({ text: share.value }).catch(() => {})
      return
   }
   await navigator.clipboard.writeText(share.value)
   shareLabel.value = 'Copié !'
}
</script>

<template>
   <div
      class="
         min-h-dvh bg-[radial-gradient(ellipse_at_top,var(--color-sand-50),var(--color-sand-100)_60%,var(--color-sand-200))]
         px-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]
         font-sans
      "
   >
      <main class="mx-auto flex max-w-xl flex-col gap-5">
         <header class="flex items-center justify-between gap-2">
            <button
               class="grid size-10 place-items-center rounded-full text-xl text-sand-700 transition hover:bg-sand-200"
               aria-label="Puzzle précédent"
               data-testid="prev-puzzle-btn"
               @click="go(-1)"
            >
               ‹
            </button>
            <div class="text-center">
               <h1 class="font-display text-3xl font-bold tracking-[0.2em] text-clay-600 sm:text-4xl">
                  PYRAMOTS
               </h1>
               <p class="text-sm text-sand-700">
                  n°{{ index + 1 }} · {{ puzzle.theme }}
                  <button
                     v-if="index !== today"
                     class="ml-1 underline underline-offset-2"
                     data-testid="today-btn"
                     @click="go(today - index)"
                  >
                     aujourd’hui
                  </button>
               </p>
            </div>
            <button
               class="grid size-10 place-items-center rounded-full text-xl text-sand-700 transition hover:bg-sand-200"
               aria-label="Puzzle suivant"
               data-testid="next-puzzle-btn"
               @click="go(1)"
            >
               ›
            </button>
         </header>

         <section
            class="flex flex-col items-center gap-3 sm:gap-4"
            aria-label="Pyramide"
         >
            <div
               v-for="(row, rowIndex) in rows"
               :key="rowIndex"
               class="flex w-full cursor-pointer flex-col items-center gap-1"
               :data-testid="`row-${rowIndex}`"
               @click="select(rowIndex)"
            >
               <p
                  class="text-center text-xs transition sm:text-sm"
                  :class="row.solved ? 'text-nile-600' : row.active ? 'font-semibold text-sand-900' : 'text-sand-700'"
               >
                  {{ row.clue }}
               </p>
               <div
                  class="flex gap-1.5 rounded-xl p-1 transition sm:gap-2"
                  :class="[
                     row.active ? 'bg-sand-50/80 ring-2 ring-clay-500/60' : '',
                     shakingRow === rowIndex ? 'animate-shake' : '',
                     poppedRow === rowIndex ? 'animate-pop' : '',
                  ]"
               >
                  <button
                     v-for="slot in row.size"
                     :key="slot"
                     class="
                        grid h-11 w-[3.6rem] place-items-center rounded-lg text-sm font-bold tracking-wide transition
                        sm:h-14 sm:w-20 sm:text-base
                     "
                     :class="row.tiles[slot - 1]
                        ? row.solved
                           ? 'bg-nile-500 text-white shadow-[0_3px_0_var(--color-nile-600)]'
                           : shakingRow === rowIndex
                              ? 'bg-clay-600 text-white'
                              : 'bg-clay-500 text-white shadow-[0_3px_0_var(--color-clay-600)] active:translate-y-px'
                        : 'border-2 border-dashed border-sand-300 bg-sand-100/60'"
                     :disabled="row.solved || !row.tiles[slot - 1]"
                     :aria-label="row.tiles[slot - 1] ? `Retirer ${row.tiles[slot - 1]!.text}` : 'Case vide'"
                     :data-testid="`slot-${rowIndex}-${slot - 1}`"
                     @click.stop="remove(rowIndex, slot - 1)"
                  >
                     {{ row.tiles[slot - 1]?.text }}
                  </button>
               </div>
            </div>
         </section>

         <section
            v-if="!complete"
            class="flex flex-col gap-4"
         >
            <div
               class="flex flex-wrap justify-center gap-2 rounded-2xl bg-sand-200/50 p-3"
               aria-label="Syllabes disponibles"
            >
               <button
                  v-for="{ tile, used } in pool"
                  :key="tile.id"
                  class="
                     h-11 min-w-[3.6rem] rounded-lg bg-sand-50 px-2 text-sm font-bold tracking-wide text-sand-900
                     shadow-[0_3px_0_var(--color-sand-300)] transition active:translate-y-px
                     sm:h-12 sm:min-w-16 sm:text-base
                  "
                  :class="used ? 'pointer-events-none opacity-0' : 'hover:bg-white'"
                  :tabindex="used ? -1 : 0"
                  :data-testid="`tile-${tile.id}`"
                  @click="place(tile.id)"
               >
                  {{ tile.text }}
               </button>
            </div>
            <div class="flex justify-center gap-2 text-sm font-semibold">
               <button
                  class="rounded-full border border-sand-300 px-4 py-2 text-sand-700 transition hover:bg-sand-200"
                  data-testid="shuffle-btn"
                  @click="reshuffle"
               >
                  Mélanger
               </button>
               <button
                  class="rounded-full border border-sand-300 px-4 py-2 text-sand-700 transition hover:bg-sand-200"
                  data-testid="clear-btn"
                  @click="clearActive"
               >
                  Effacer
               </button>
               <button
                  class="rounded-full bg-sand-900 px-4 py-2 text-sand-50 transition hover:bg-sand-700"
                  data-testid="hint-btn"
                  @click="hint"
               >
                  Indice
               </button>
            </div>
            <p class="text-center text-xs text-sand-700">
               {{ mistakes }} erreur{{ mistakes > 1 ? 's' : '' }}
               ·
               <button
                  class="underline underline-offset-2"
                  data-testid="help-btn"
                  @click="showHelp = true"
               >
                  règles
               </button>
            </p>
         </section>

         <section
            v-else
            class="flex flex-col items-center gap-3 rounded-2xl bg-sand-50 p-5 text-center shadow-sm"
            data-testid="victory"
         >
            <p class="font-display text-2xl font-bold text-nile-600">
               Pyramide bâtie !
            </p>
            <pre class="font-sans text-sm leading-tight">{{ share }}</pre>
            <div class="flex flex-wrap justify-center gap-2 text-sm font-semibold">
               <button
                  class="rounded-full bg-nile-500 px-5 py-2 text-white transition hover:bg-nile-600"
                  data-testid="share-btn"
                  @click="shareResult"
               >
                  {{ shareLabel }}
               </button>
               <button
                  class="rounded-full bg-sand-900 px-5 py-2 text-sand-50 transition hover:bg-sand-700"
                  data-testid="next-btn"
                  @click="go(1)"
               >
                  Pyramide suivante
               </button>
               <button
                  class="rounded-full border border-sand-300 px-5 py-2 text-sand-700 transition hover:bg-sand-200"
                  data-testid="restart-btn"
                  @click="restart"
               >
                  Rejouer
               </button>
            </div>
         </section>
      </main>

      <div
         v-if="showHelp"
         class="fixed inset-0 z-10 grid place-items-center bg-sand-900/40 p-4"
         data-testid="help-dialog"
         @click.self="closeHelp"
      >
         <div
            class="max-w-sm rounded-2xl bg-sand-50 p-6 shadow-xl"
            role="dialog"
            aria-labelledby="help-title"
         >
            <h2
               id="help-title"
               class="font-display mb-3 text-2xl font-bold text-clay-600"
            >
               Comment jouer
            </h2>
            <ul class="mb-5 flex list-disc flex-col gap-2 pl-5 text-sm">
               <li>Chaque étage de la pyramide cache un mot, de 2 à 5 syllabes, tous liés au thème du jour.</li>
               <li>Touchez les syllabes dans l’ordre pour former le mot de l’étage sélectionné, guidé par sa définition.</li>
               <li>Touchez une syllabe posée pour la retirer, ou un étage pour le sélectionner.</li>
               <li>Toutes les syllabes servent une seule fois. Bâtissez la pyramide avec le moins d’erreurs possible !</li>
            </ul>
            <button
               class="w-full rounded-full bg-clay-500 py-2.5 font-semibold text-white transition hover:bg-clay-600"
               data-testid="help-close-btn"
               @click="closeHelp"
            >
               C’est parti
            </button>
         </div>
      </div>
   </div>
</template>
