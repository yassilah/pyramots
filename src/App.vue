<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import PyramidBoard from './components/pyramid-board.vue'
import SyllableTile from './components/syllable-tile.vue'
import { useDragDrop } from './composables/useDragDrop'
import { useGame } from './composables/useGame'
import { useTheme } from './composables/useTheme'
import { FLOORS } from './game'

/**
 * Night-sky stars, spread deterministically.
 */
const STARS = Array.from({ length: 46 }, (_, index) => ({
   left: `${(index * 37 + 11) % 100}%`,
   top: `${(index * 53 + 7) % 62}%`,
   size: `${1 + (index % 3)}px`,
   delay: `${(index % 7) * 0.45}s`,
}))

const { floors, state, pool, linkStates, correct, solved, words, share, place, drop, tapCell, hint, reshuffle, reset, goToLevel } = useGame()

const { dragging, hovered, start, isDropClick } = useDragDrop(drop)

const { dark, toggle } = useTheme()

/**
 * Whether the rules overlay is open.
 */
const showHelp = ref(localStorage.getItem('pyramots:seen-help') === null)

/**
 * Feedback after sharing the result.
 */
const shareLabel = ref('Partager')

/**
 * Number of links that already spell a word.
 */
const linkedCount = computed(() => {
   return linkStates.value.filter(link => link.linked).length
})

/**
 * Number of syllables sitting in their solution spot.
 */
const correctCount = computed(() => {
   return correct.value.filter(Boolean).length
})

watch(
   () => [`${state.value.floors}:${state.value.level}`, linkedCount.value, correctCount.value, solved.value] as const,
   ([level, linked, inPlace, done], [previousLevel, previousLinked, previousInPlace, wasDone]) => {
      if (level !== previousLevel)
         return
      if (done && !wasDone)
         buzz([30, 60, 30, 60, 90])
      else if (inPlace > previousInPlace)
         buzz([10, 40, 18])
      else if (linked > previousLinked)
         buzz(12)
   },
)

/**
 * Short vibration where the device supports it.
 */
function buzz(pattern: number | number[]) {
   if ('vibrate' in navigator)
      navigator.vibrate(pattern)
}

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
         relative isolate flex min-h-dvh flex-col overflow-x-hidden px-3 font-sans select-none
         pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]
      "
   >
      <div
         class="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
         aria-hidden="true"
      >
         <div
            class="
               absolute inset-0 bg-[radial-gradient(ellipse_at_70%_0%,color-mix(in_oklab,var(--color-gold-300)_45%,transparent),transparent_55%),linear-gradient(var(--color-sand-50),var(--color-sand-100))]
               dark:bg-[radial-gradient(ellipse_at_70%_0%,#3b3366,transparent_60%),linear-gradient(#1d1936,var(--color-sand-100))]
            "
         />
         <div class="absolute -top-20 -left-16 size-56 rounded-full bg-gold-300/50 blur-3xl lg:size-96 dark:hidden" />
         <span
            v-for="(star, index) in STARS"
            :key="index"
            class="absolute hidden animate-twinkle rounded-full bg-[#f6ecda] dark:block"
            :style="{ left: star.left, top: star.top, width: star.size, height: star.size, animationDelay: star.delay }"
         />
         <svg
            class="absolute inset-x-0 bottom-0 h-[26vh] w-full"
            viewBox="0 0 1200 260"
            preserveAspectRatio="none"
         >
            <path
               d="M0 150 C 220 70, 380 70, 600 140 S 980 210, 1200 120 L1200 260 L0 260 Z"
               class="fill-sand-200/70"
            />
            <path
               d="M0 210 C 260 150, 480 170, 720 215 S 1050 230, 1200 190 L1200 260 L0 260 Z"
               class="fill-sand-300/50"
            />
         </svg>
      </div>

      <main class="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 lg:max-w-3xl lg:justify-center xl:max-w-7xl">
         <header class="flex flex-col items-center gap-3">
            <div class="flex w-full items-center justify-between">
               <button
                  class="group relative grid size-10 place-items-center rounded-full"
                  :aria-label="dark ? 'Passer en mode clair' : 'Passer en mode sombre'"
                  data-testid="theme-btn"
                  @click="toggle"
               >
                  <span
                     class="
                        absolute size-8 rounded-full bg-gold-300 shadow-[0_0_18px_6px_color-mix(in_oklab,var(--color-gold-300)_70%,transparent)] transition duration-500
                        group-hover:scale-110 dark:scale-50 dark:-rotate-90 dark:opacity-0
                     "
                  />
                  <span
                     class="
                        absolute size-8 scale-50 rotate-90 rounded-full opacity-0 shadow-[inset_-8px_-3px_0_0_#f6ecda] transition duration-500
                        group-hover:scale-110 dark:scale-100 dark:rotate-0 dark:opacity-100 dark:group-hover:scale-110
                     "
                  />
               </button>
               <h1
                  class="
                     bg-linear-to-b from-gold-500 to-clay-ink bg-clip-text font-display text-3xl font-bold tracking-[0.22em] text-transparent
                     sm:text-4xl lg:text-5xl
                  "
               >
                  PYRAMOTS
               </h1>
               <button
                  class="grid size-10 place-items-center rounded-full border border-sand-300 bg-sand-50/60 font-display text-lg font-bold text-sand-700 backdrop-blur transition hover:bg-sand-50"
                  aria-label="Règles du jeu"
                  data-testid="help-btn"
                  @click="showHelp = true"
               >
                  ?
               </button>
            </div>
            <div class="flex flex-col items-center gap-2">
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
               <div
                  class="flex rounded-full bg-sand-200/70 p-1 text-sm font-semibold backdrop-blur"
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
            </div>
         </header>

         <div class="flex flex-col gap-5 xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(0,38rem)_minmax(0,1fr)] xl:items-center xl:gap-10">
            <PyramidBoard
               :key="`${state.floors}:${state.level}`"
               class="animate-rise xl:col-start-2"
               :state="state"
               :links="linkStates"
               :correct="correct"
               :solved="solved"
               :dragging-tile-id="dragging?.tileId"
               :hovered="hovered"
               @grab="grab"
               @tap="tapBoardCell"
            />

            <section
               v-if="!solved"
               class="mx-auto flex w-full max-w-md flex-col gap-3 xl:col-start-3"
            >
               <div class="flex flex-col items-center gap-1.5">
                  <p class="text-xs text-sand-700">
                     <span
                        :key="linkedCount"
                        class="inline-block animate-tick font-bold text-nile-ink"
                     >{{ linkedCount }}</span>
                     / {{ linkStates.length }} mots formés
                  </p>
                  <div class="h-1.5 w-40 overflow-hidden rounded-full bg-sand-200">
                     <div
                        class="h-full rounded-full bg-nile-500 transition-[width] duration-500 ease-out"
                        :style="{ width: `${(linkedCount / linkStates.length) * 100}%` }"
                     />
                  </div>
               </div>
               <div
                  class="flex flex-wrap justify-center gap-2 rounded-2xl p-3 backdrop-blur-sm transition-colors"
                  :class="hovered === 'pool' ? 'bg-sand-300/50' : 'bg-sand-200/50'"
                  aria-label="Syllabes disponibles"
                  data-drop="pool"
               >
                  <button
                     v-for="{ tile, used } in pool"
                     :key="tile.id"
                     class="h-11 min-w-14 cursor-grab touch-none transition duration-200 active:cursor-grabbing sm:h-12 sm:min-w-16"
                     :class="used ? 'pointer-events-none scale-75 opacity-0' : dragging?.tileId === tile.id ? 'opacity-35' : 'hover:-translate-y-0.5'"
                     :tabindex="used ? -1 : 0"
                     :data-testid="`tile-${tile.id}`"
                     @pointerdown="grab($event, tile.id, tile.text)"
                     @click="tapTile(tile.id)"
                  >
                     <SyllableTile
                        :text="tile.text"
                        class="size-full px-2 text-sm sm:text-base"
                     />
                  </button>
               </div>
               <div class="flex justify-center gap-2 text-sm font-semibold">
                  <button
                     class="rounded-full border border-sand-300 bg-sand-50/50 px-4 py-2 text-sand-700 backdrop-blur transition hover:bg-sand-50"
                     data-testid="shuffle-btn"
                     @click="reshuffle"
                  >
                     Mélanger
                  </button>
                  <button
                     class="rounded-full border border-sand-300 bg-sand-50/50 px-4 py-2 text-sand-700 backdrop-blur transition hover:bg-sand-50"
                     data-testid="reset-btn"
                     @click="reset"
                  >
                     Vider
                  </button>
                  <button
                     class="rounded-full bg-sand-900 px-4 py-2 text-sand-50 transition hover:opacity-85"
                     data-testid="hint-btn"
                     @click="hint"
                  >
                     Indice{{ state.hints ? ` (${state.hints})` : '' }}
                  </button>
               </div>
            </section>

            <section
               v-else
               class="mx-auto flex w-full max-w-md animate-rise flex-col items-center gap-3 rounded-2xl xl:col-start-3 bg-sand-50/80 p-5 text-center shadow-lg backdrop-blur [animation-delay:600ms]"
               data-testid="victory"
            >
               <p class="font-display text-3xl font-bold text-nile-ink">
                  Pyramide bâtie !
               </p>
               <p class="text-sm text-sand-700">
                  {{ state.hints ? `${state.hints} indice${state.hints > 1 ? 's' : ''}` : 'Sans indice, bravo !' }}
               </p>
               <ul class="flex flex-wrap justify-center gap-1.5">
                  <li
                     v-for="(word, index) in words"
                     :key="index"
                     class="animate-rise rounded-full bg-nile-500/12 px-2.5 py-0.5 text-sm font-semibold text-nile-ink"
                     :style="{ animationDelay: `${800 + index * 50}ms` }"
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
                     class="rounded-full bg-sand-900 px-5 py-2 text-sand-50 transition hover:opacity-85"
                     data-testid="next-btn"
                     @click="go(1)"
                  >
                     Niveau suivant
                  </button>
               </div>
            </section>
         </div>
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

      <SyllableTile
         v-if="dragging"
         :text="dragging.text"
         class="
            pointer-events-none fixed z-20 h-14 min-w-20 -translate-x-1/2 -translate-y-1/2 scale-110 rotate-3 px-3 text-lg
            shadow-[0_12px_28px_rgb(0_0_0/0.25)]
         "
         :style="{ left: `${dragging.x}px`, top: `${dragging.y}px` }"
      />

      <Transition
         enter-from-class="opacity-0"
         leave-to-class="opacity-0"
         enter-active-class="transition duration-200"
         leave-active-class="transition duration-200"
      >
         <div
            v-if="showHelp"
            class="fixed inset-0 z-30 grid place-items-center bg-black/45 p-4 backdrop-blur-sm"
            data-testid="help-dialog"
            @click.self="closeHelp"
         >
            <div
               class="max-w-sm animate-rise rounded-2xl bg-sand-50 p-6 shadow-xl"
               role="dialog"
               aria-labelledby="help-title"
            >
               <h2
                  id="help-title"
                  class="mb-3 font-display text-2xl font-bold text-clay-ink"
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
      </Transition>
   </div>
</template>
