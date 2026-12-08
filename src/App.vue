<script setup lang="ts">
import { computed, ref } from 'vue'
import { useDragDrop } from './composables/useDragDrop'
import { useGame } from './composables/useGame'
import { cellIndex, cellText, FLOORS } from './game'

/**
 * Horizontal distance between two cell centres, in board units.
 */
const STEP = 100

/**
 * Cell size in board units; the rest of the step is gap and link.
 */
const CELL = { width: 84, height: 58 }

const { floors, state, pool, linkStates, correct, solved, words, share, place, drop, tapCell, hint, reshuffle, reset, goToLevel } = useGame()

const { dragging, hovered, start, isDropClick } = useDragDrop(drop)

/**
 * Whether the rules overlay is open.
 */
const showHelp = ref(localStorage.getItem('pyramots:seen-help') === null)

/**
 * Feedback after sharing the result.
 */
const shareLabel = ref('Partager')

/**
 * Board size in units.
 */
const board = computed(() => {
   return { width: state.value.floors * STEP, height: (state.value.floors - 1) * STEP + CELL.height }
})

/**
 * Every cell with its position in board units and its syllable.
 */
const cells = computed(() => {
   return Array.from({ length: state.value.floors }, (_, row) => {
      return Array.from({ length: row + 1 }, (_, col) => {
         const index = cellIndex(row, col)
         return {
            index,
            x: (col + (state.value.floors - 1 - row) / 2 + 0.5) * STEP,
            y: row * STEP,
            tileId: state.value.cells[index]!,
            text: cellText(state.value, index),
            correct: correct.value[index]!,
            selected: !solved.value && state.value.selected === index,
         }
      })
   }).flat()
})

/**
 * Links as SVG line endpoints.
 */
const lines = computed(() => {
   return linkStates.value.map((link) => {
      const top = cells.value[link.top]!
      const bottom = cells.value[link.bottom]!
      return { key: `${link.top}-${link.bottom}`, x1: top.x, y1: top.y + CELL.height, x2: bottom.x, y2: bottom.y, linked: link.linked }
   })
})

/**
 * Syllable font size, scaled to the cell width.
 */
const fontSize = computed(() => {
   return `min(1.35rem, ${(CELL.width / board.value.width) * 100 * 0.27}cqw)`
})

/**
 * Number of links that already spell a word.
 */
const linkedCount = computed(() => {
   return linkStates.value.filter(link => link.linked).length
})

/**
 * Starts dragging a tile unless the pyramid is already finished.
 */
function grab(event: PointerEvent, tileId: string, text: string) {
   if (!solved.value)
      start(event, tileId, text)
}

/**
 * Places a pool tile on tap, unless the tap ends a drag.
 */
function tapTile(tileId: string) {
   if (!isDropClick())
      place(tileId)
}

/**
 * Selects or empties a cell on tap, unless the tap ends a drag.
 */
function tapBoardCell(cell: number) {
   if (!isDropClick())
      tapCell(cell)
}

/**
 * Switches pyramid size.
 */
function pickFloors(value: number) {
   floors.value = value
   shareLabel.value = 'Partager'
}

/**
 * Moves to another level of the same size.
 */
function go(offset: number) {
   goToLevel(state.value.level + offset)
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
         flex min-h-dvh flex-col select-none bg-[radial-gradient(ellipse_at_top,var(--color-sand-50),var(--color-sand-100)_60%,var(--color-sand-200))]
         px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]
         font-sans
      "
   >
      <main class="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4">
         <header class="flex flex-col items-center gap-3">
            <div class="flex w-full items-center justify-between">
               <span class="size-10" />
               <h1 class="font-display text-3xl font-bold tracking-[0.2em] text-clay-600 sm:text-4xl">
                  PYRAMOTS
               </h1>
               <button
                  class="grid size-10 place-items-center rounded-full border border-sand-300 font-display text-lg font-bold text-sand-700 transition hover:bg-sand-200"
                  aria-label="Règles du jeu"
                  data-testid="help-btn"
                  @click="showHelp = true"
               >
                  ?
               </button>
            </div>
            <div class="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
               <div
                  class="flex rounded-full bg-sand-200/70 p-1 text-sm font-semibold"
                  role="radiogroup"
                  aria-label="Nombre de paliers"
               >
                  <button
                     v-for="value in FLOORS"
                     :key="value"
                     class="rounded-full px-3 py-1.5 transition"
                     :class="floors === value ? 'bg-clay-500 text-white shadow-sm' : 'text-sand-700 hover:text-sand-900'"
                     role="radio"
                     :aria-checked="floors === value"
                     :data-testid="`floors-${value}-btn`"
                     @click="pickFloors(value)"
                  >
                     {{ value }} paliers
                  </button>
               </div>
               <div class="flex items-center gap-1 text-sm text-sand-700">
                  <button
                     class="grid size-8 place-items-center rounded-full text-lg transition hover:bg-sand-200 disabled:opacity-30"
                     aria-label="Niveau précédent"
                     :disabled="state.level <= 1"
                     data-testid="prev-level-btn"
                     @click="go(-1)"
                  >
                     ‹
                  </button>
                  <span
                     class="min-w-20 text-center font-semibold text-sand-900"
                     data-testid="level-label"
                  >
                     Niveau {{ state.level }}
                  </span>
                  <button
                     class="grid size-8 place-items-center rounded-full text-lg transition hover:bg-sand-200"
                     aria-label="Niveau suivant"
                     data-testid="next-level-btn"
                     @click="go(1)"
                  >
                     ›
                  </button>
               </div>
            </div>
         </header>

         <section
            class="relative mx-auto w-full [container-type:inline-size]"
            :style="{ maxWidth: `${state.floors * 104}px`, aspectRatio: `${board.width} / ${board.height}` }"
            aria-label="Pyramide"
         >
            <svg
               class="absolute inset-0 size-full"
               :viewBox="`0 0 ${board.width} ${board.height}`"
               aria-hidden="true"
            >
               <line
                  v-for="line in lines"
                  :key="line.key"
                  :x1="line.x1"
                  :y1="line.y1"
                  :x2="line.x2"
                  :y2="line.y2"
                  stroke-linecap="round"
                  class="transition-[stroke,stroke-width] duration-300"
                  :class="line.linked ? 'stroke-nile-500' : 'stroke-sand-300'"
                  :stroke-width="line.linked ? 7 : 4"
               />
            </svg>
            <button
               v-for="cell in cells"
               :key="cell.index"
               class="absolute grid touch-none place-items-center rounded-[18%] font-bold tracking-wide uppercase transition"
               :class="[
                  solved
                     ? 'animate-pop bg-nile-500 text-white shadow-[0_3px_0_var(--color-nile-600)]'
                     : cell.correct
                        ? 'cursor-grab bg-nile-500 text-white shadow-[0_3px_0_var(--color-nile-600)] active:translate-y-px'
                        : cell.text
                           ? 'cursor-grab bg-sand-50 text-clay-600 shadow-[0_3px_0_var(--color-sand-300)] active:translate-y-px'
                           : 'border-2 border-dashed border-sand-300 bg-sand-100/70',
                  hovered === cell.index ? 'scale-110 bg-nile-500/15' : '',
                  dragging?.tileId === cell.tileId && cell.tileId ? 'opacity-40' : '',
               ]"
               :style="{
                  left: `${((cell.x - CELL.width / 2) / board.width) * 100}%`,
                  top: `${(cell.y / board.height) * 100}%`,
                  width: `${(CELL.width / board.width) * 100}%`,
                  height: `${(CELL.height / board.height) * 100}%`,
                  fontSize,
               }"
               :aria-label="cell.text ? `Retirer ${cell.text}` : 'Case vide'"
               :data-drop="cell.index"
               :data-testid="`cell-${cell.index}`"
               @pointerdown="cell.tileId && grab($event, cell.tileId, cell.text)"
               @click="tapBoardCell(cell.index)"
            >
               <span
                  v-if="cell.selected && !dragging"
                  class="pointer-events-none absolute -inset-1 rounded-[22%] ring-3 ring-clay-500"
               />
               {{ cell.text }}
            </button>
         </section>

         <section
            v-if="!solved"
            class="flex flex-col gap-3"
         >
            <p class="text-center text-xs text-sand-700">
               {{ linkedCount }} / {{ linkStates.length }} mots formés
            </p>
            <div
               class="flex flex-wrap justify-center gap-2 rounded-2xl p-3 transition"
               :class="hovered === 'pool' ? 'bg-sand-300/60' : 'bg-sand-200/50'"
               aria-label="Syllabes disponibles"
               data-drop="pool"
            >
               <button
                  v-for="{ tile, used } in pool"
                  :key="tile.id"
                  class="
                     h-11 min-w-14 cursor-grab touch-none rounded-lg bg-sand-50 px-2 text-sm font-bold tracking-wide text-sand-900 uppercase
                     shadow-[0_3px_0_var(--color-sand-300)] transition active:translate-y-px
                     sm:h-12 sm:min-w-16 sm:text-base
                  "
                  :class="used ? 'pointer-events-none opacity-0' : dragging?.tileId === tile.id ? 'opacity-40' : 'hover:bg-white'"
                  :tabindex="used ? -1 : 0"
                  :data-testid="`tile-${tile.id}`"
                  @pointerdown="grab($event, tile.id, tile.text)"
                  @click="tapTile(tile.id)"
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
                  data-testid="reset-btn"
                  @click="reset"
               >
                  Vider
               </button>
               <button
                  class="rounded-full bg-sand-900 px-4 py-2 text-sand-50 transition hover:bg-sand-700"
                  data-testid="hint-btn"
                  @click="hint"
               >
                  Indice{{ state.hints ? ` (${state.hints})` : '' }}
               </button>
            </div>
         </section>

         <section
            v-else
            class="flex flex-col items-center gap-3 rounded-2xl bg-sand-50 p-5 text-center shadow-sm"
            data-testid="victory"
         >
            <p class="font-display text-2xl font-bold text-nile-600">
               Pyramide bâtie !
            </p>
            <ul class="flex flex-wrap justify-center gap-1.5">
               <li
                  v-for="(word, index) in words"
                  :key="index"
                  class="rounded-full bg-nile-500/10 px-2.5 py-0.5 text-sm font-semibold text-nile-600"
               >
                  {{ word }}
               </li>
            </ul>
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
                  Niveau suivant
               </button>
            </div>
         </section>
      </main>

      <footer class="mt-6 text-center text-[11px] text-sand-700/80">
         Dictionnaire :
         <a
            class="underline underline-offset-2"
            href="http://www.lexique.org"
            target="_blank"
            rel="noopener"
         >Lexique 3.83</a>
         (New &amp; Pallier), licence CC BY-SA 4.0
      </footer>

      <div
         v-if="dragging"
         class="
            pointer-events-none fixed z-20 grid h-12 min-w-16 -translate-x-1/2 -translate-y-1/2 scale-110 place-items-center
            rounded-lg bg-sand-50 px-3 font-bold tracking-wide text-clay-600 uppercase shadow-lg ring-2 ring-clay-500
         "
         :style="{ left: `${dragging.x}px`, top: `${dragging.y}px` }"
      >
         {{ dragging.text }}
      </div>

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
               class="mb-3 font-display text-2xl font-bold text-clay-600"
            >
               Comment jouer
            </h2>
            <ul class="mb-5 flex list-disc flex-col gap-2 pl-5 text-sm">
               <li>Placez une syllabe dans chaque case de la pyramide.</li>
               <li>Chaque case est reliée aux deux cases juste en dessous : lues de haut en bas, les deux syllabes doivent former un mot.</li>
               <li>Une même syllabe sert donc à former plusieurs mots. Le lien devient vert quand le mot existe, et la case devient verte quand la syllabe est à sa place.</li>
               <li>Glissez les syllabes dans les cases, d’une case à l’autre, ou remettez-les dans la réserve.</li>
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
