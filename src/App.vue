<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import ModalDialog from './components/modal-dialog.vue'
import PyramidBoard from './components/pyramid-board.vue'
import SyllableTile from './components/syllable-tile.vue'
import { useAppUpdate } from './composables/useAppUpdate'
import { useDragDrop } from './composables/useDragDrop'
import { useGame } from './composables/useGame'
import { useSettings } from './composables/useSettings'
import { useSound } from './composables/useSound'
import { useStats } from './composables/useStats'
import { useTheme } from './composables/useTheme'
import { dailyNumber, untilTomorrow } from './daily'
import { cellText, FLOORS, puzzleId } from './game'

/**
 * Night-sky stars, spread deterministically.
 */
const STARS = Array.from({ length: 46 }, (_, index) => ({
   left: `${(index * 37 + 11) % 100}%`,
   top: `${(index * 53 + 7) % 62}%`,
   size: `${1 + (index % 3)}px`,
   delay: `${(index % 7) * 0.45}s`,
}))

/**
 * How long misplaced syllables stay flagged after a check, in milliseconds.
 */
const FLAG_TIME = 1600

/**
 * Shared look of the secondary buttons under the pool.
 */
const SOFT_BUTTON = 'rounded-full border border-sand-300 bg-sand-50/50 px-3.5 py-2 text-sand-700 backdrop-blur transition hover:bg-sand-50 disabled:opacity-40 disabled:hover:bg-sand-50/50'

const {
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
} = useGame()

const { dragging, hovered, start, isDropClick } = useDragDrop(dropTile)

const { dark, toggle } = useTheme()

const { hard, sound } = useSettings()

const { play } = useSound(sound)

const { streak, bySize, total, noHintRate, dailyCount, record } = useStats()

const { available, reload } = useAppUpdate()

/**
 * Whether the rules overlay is open.
 */
const showHelp = ref(localStorage.getItem('pyramots:seen-help') === null)

/**
 * Whether the stats and settings overlay is open.
 */
const showStats = ref(false)

/**
 * Feedback after sharing the result.
 */
const shareLabel = ref('Partager')

/**
 * Cells flagged as misplaced by the last check.
 */
const flagged = ref<boolean[]>()

/**
 * Message read out by screen readers.
 */
const announcement = ref('')

/**
 * Time left before the next daily challenge.
 */
const countdown = ref(untilTomorrow())

/**
 * Timer that clears the flags of the last check.
 */
let flagTimer: ReturnType<typeof setTimeout> | undefined

/**
 * Timer that ticks the daily countdown.
 */
let clock: ReturnType<typeof setInterval> | undefined

/**
 * Words currently spelled along the links.
 */
const formed = computed(() => {
   return linkStates.value
      .filter(link => link.linked)
      .map(link => `${cellText(state.value, link.top)}${cellText(state.value, link.bottom)}`)
})

/**
 * Number of syllables sitting in their solution spot.
 */
const correctCount = computed(() => {
   return correct.value.filter(Boolean).length
})

/**
 * Correct spots shown on the board: none in hard mode.
 */
const shownCorrect = computed(() => {
   return hard.value && !solved.value ? correct.value.map(() => false) : correct.value
})

/**
 * Whether any syllable is on the board.
 */
const anyPlaced = computed(() => {
   return state.value.cells.some(Boolean)
})

/**
 * Number of today's challenge.
 */
const dailyLabel = computed(() => {
   return state.value.day ? `Défi n°${dailyNumber(state.value.day)}` : ''
})

watch(
   () => [puzzleId(state.value), formed.value, correctCount.value, solved.value] as const,
   ([id, spelled, inPlace, done], [previousId, previousSpelled, previousInPlace, wasDone]) => {
      if (id !== previousId) {
         shareLabel.value = 'Partager'
         flagged.value = undefined
         return
      }
      if (done && !wasDone) {
         record(state.value)
         buzz([30, 60, 30, 60, 90])
         play('win')
         announcement.value = 'Pyramide bâtie, bravo !'
         return
      }
      const fresh = spelled.filter(word => !previousSpelled.includes(word))
      if (inPlace > previousInPlace && !hard.value) {
         buzz([10, 40, 18])
         play('correct')
      }
      else if (fresh.length) {
         buzz(12)
         play('word')
      }
      if (fresh.length)
         announcement.value = `Mot formé : ${fresh.join(', ')}`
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
 * Drops a dragged tile with a soft click.
 */
function dropTile(...args: Parameters<typeof drop>) {
   drop(...args)
   play('drop')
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
   if (isDropClick())
      return
   place(tileId)
   play('drop')
}

/**
 * Selects or empties a cell on tap, unless the tap ends a drag.
 */
function tapBoardCell(cell: number) {
   if (!isDropClick())
      tapCell(cell)
}

/**
 * Moves to another level of the same size.
 */
function go(offset: number) {
   goToLevel(state.value.level + offset)
}

/**
 * Flags the misplaced syllables for a moment.
 */
function verify() {
   if (!anyPlaced.value)
      return
   const wrong = check()
   clearTimeout(flagTimer)
   flagged.value = wrong ? [...misplaced.value] : undefined
   announcement.value = wrong
      ? `${misplaced.value.filter(Boolean).length} syllabe(s) mal placée(s)`
      : 'Toutes les syllabes posées sont bien placées'
   flagTimer = setTimeout(() => {
      flagged.value = undefined
   }, FLAG_TIME)
}

/**
 * Closes the rules and remembers they were seen.
 */
function closeHelp() {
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

/**
 * Wiktionnaire page of a word.
 */
function wiktionary(word: string) {
   return new URL(encodeURIComponent(word), 'https://fr.wiktionary.org/wiki/').href
}

/**
 * Refreshes the daily countdown.
 */
function tick() {
   countdown.value = untilTomorrow()
}

/**
 * Starts the daily countdown.
 */
function startClock() {
   clock = setInterval(tick, 1000)
}

/**
 * Stops the countdown and the pending flag timer.
 */
function stopTimers() {
   clearInterval(clock)
   clearTimeout(flagTimer)
}

watch(showHelp, (open) => {
   if (!open)
      closeHelp()
})

onMounted(startClock)
onBeforeUnmount(stopTimers)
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
               <div class="flex w-21 justify-start">
                  <button
                     class="group relative grid size-10 place-items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-nile-500"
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
               </div>
               <h1
                  class="
                     bg-linear-to-b from-gold-500 to-clay-ink bg-clip-text font-display text-3xl font-bold tracking-[0.22em] text-transparent
                     sm:text-4xl lg:text-5xl
                  "
               >
                  PYRAMOTS
               </h1>
               <div class="flex w-21 justify-end gap-1">
                  <button
                     class="grid size-10 place-items-center rounded-full border border-sand-300 bg-sand-50/60 text-sand-700 backdrop-blur transition hover:bg-sand-50"
                     aria-label="Statistiques et réglages"
                     data-testid="stats-btn"
                     @click="showStats = true"
                  >
                     <svg
                        class="size-4.5"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        aria-hidden="true"
                     >
                        <rect
                           x="3"
                           y="12"
                           width="4.5"
                           height="9"
                           rx="1.2"
                        />
                        <rect
                           x="9.75"
                           y="6"
                           width="4.5"
                           height="15"
                           rx="1.2"
                        />
                        <rect
                           x="16.5"
                           y="3"
                           width="4.5"
                           height="18"
                           rx="1.2"
                        />
                     </svg>
                  </button>
                  <button
                     class="grid size-10 place-items-center rounded-full border border-sand-300 bg-sand-50/60 font-display text-lg font-bold text-sand-700 backdrop-blur transition hover:bg-sand-50"
                     aria-label="Règles du jeu"
                     data-testid="help-btn"
                     @click="showHelp = true"
                  >
                     ?
                  </button>
               </div>
            </div>

            <div
               class="flex rounded-full bg-sand-200/70 p-1 text-sm font-semibold backdrop-blur"
               role="tablist"
               aria-label="Mode de jeu"
            >
               <button
                  class="rounded-full px-4 py-1.5 transition"
                  :class="!daily ? 'bg-sand-900 text-sand-50 shadow-sm' : 'text-sand-700 hover:text-sand-900'"
                  role="tab"
                  :aria-selected="!daily"
                  data-testid="mode-levels-btn"
                  @click="openFloors(floors)"
               >
                  Niveaux
               </button>
               <button
                  class="rounded-full px-4 py-1.5 transition"
                  :class="daily ? 'bg-sand-900 text-sand-50 shadow-sm' : 'text-sand-700 hover:text-sand-900'"
                  role="tab"
                  :aria-selected="daily"
                  data-testid="mode-daily-btn"
                  @click="openDaily"
               >
                  Défi du jour
               </button>
            </div>

            <div
               v-if="daily"
               class="flex min-h-19 flex-col items-center justify-center gap-1 text-sm text-sand-700"
            >
               <span
                  class="font-semibold text-sand-900"
                  data-testid="level-label"
               >{{ dailyLabel }}</span>
               <span data-testid="streak-label">
                  Série : <b class="text-clay-ink">{{ streak.current }} jour{{ streak.current > 1 ? 's' : '' }}</b>
               </span>
            </div>
            <div
               v-else
               class="flex flex-col items-center gap-2"
            >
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
                     @click="openFloors(value)"
                  >
                     {{ value }} paliers
                  </button>
               </div>
            </div>
         </header>

         <div class="flex flex-col gap-5 xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(0,38rem)_minmax(0,1fr)] xl:items-center xl:gap-10">
            <PyramidBoard
               :key="puzzleId(state)"
               class="animate-rise xl:col-start-2"
               :state="state"
               :links="linkStates"
               :correct="shownCorrect"
               :solved="solved"
               :flagged="flagged"
               :pending="pending"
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
                        :key="formed.length"
                        class="inline-block animate-tick font-bold text-nile-ink"
                     >{{ formed.length }}</span>
                     / {{ linkStates.length }} mots formés
                  </p>
                  <div class="h-1.5 w-40 overflow-hidden rounded-full bg-sand-200">
                     <div
                        class="h-full rounded-full bg-nile-500 transition-[width] duration-500 ease-out"
                        :style="{ width: `${(formed.length / linkStates.length) * 100}%` }"
                     />
                  </div>
               </div>
               <div
                  class="flex flex-wrap justify-center gap-2 rounded-2xl p-3 backdrop-blur-sm transition-colors"
                  :class="hovered === 'pool' ? 'bg-sand-300/50' : 'bg-sand-200/50'"
                  role="group"
                  aria-label="Syllabes disponibles"
                  data-drop="pool"
               >
                  <button
                     v-for="{ tile, used } in pool"
                     :key="tile.id"
                     class="
                        h-11 min-w-14 cursor-grab touch-none rounded-[18%] outline-none transition duration-200 active:cursor-grabbing
                        focus-visible:ring-3 focus-visible:ring-nile-500 focus-visible:ring-offset-2 focus-visible:ring-offset-sand-100
                        sm:h-12 sm:min-w-16
                     "
                     :class="used ? 'pointer-events-none scale-75 opacity-0' : dragging?.tileId === tile.id ? 'opacity-35' : 'hover:-translate-y-0.5'"
                     :tabindex="used ? -1 : 0"
                     :aria-hidden="used || undefined"
                     :aria-label="`Placer ${tile.text}`"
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
               <div class="flex flex-wrap justify-center gap-2 text-sm font-semibold">
                  <button
                     :class="SOFT_BUTTON"
                     :disabled="!canUndo"
                     aria-label="Annuler le dernier coup"
                     data-testid="undo-btn"
                     @click="undo"
                  >
                     ↶ Annuler
                  </button>
                  <button
                     :class="SOFT_BUTTON"
                     data-testid="shuffle-btn"
                     @click="reshuffle"
                  >
                     Mélanger
                  </button>
                  <button
                     :class="SOFT_BUTTON"
                     :disabled="!anyPlaced"
                     data-testid="reset-btn"
                     @click="reset"
                  >
                     Vider
                  </button>
               </div>
               <div class="flex justify-center gap-2 text-sm font-semibold">
                  <button
                     class="rounded-full bg-clay-500 px-4 py-2 text-white transition hover:bg-clay-600 disabled:opacity-40"
                     :disabled="!anyPlaced"
                     data-testid="check-btn"
                     @click="verify"
                  >
                     Vérifier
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
               class="mx-auto flex w-full max-w-md animate-rise flex-col items-center gap-3 rounded-2xl bg-sand-50/80 p-5 text-center shadow-lg backdrop-blur [animation-delay:600ms] xl:col-start-3"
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
                     class="animate-rise"
                     :style="{ animationDelay: `${800 + index * 50}ms` }"
                  >
                     <a
                        class="block rounded-full bg-nile-500/12 px-2.5 py-0.5 text-sm font-semibold text-nile-ink transition hover:bg-nile-500/25"
                        :href="wiktionary(word)"
                        target="_blank"
                        rel="noopener"
                        :aria-label="`${word}, définition sur le Wiktionnaire`"
                     >{{ word }}</a>
                  </li>
               </ul>
               <p class="text-[11px] text-sand-700/80">
                  Touchez un mot pour sa définition.
               </p>
               <p
                  v-if="daily"
                  class="text-sm text-sand-700"
                  data-testid="countdown"
               >
                  Prochain défi dans <b class="font-mono text-sand-900">{{ countdown }}</b>
               </p>
               <div class="flex flex-wrap justify-center gap-2 text-sm font-semibold">
                  <button
                     class="rounded-full bg-nile-500 px-5 py-2 text-white transition hover:bg-nile-600"
                     data-testid="share-btn"
                     @click="shareResult"
                  >
                     {{ shareLabel }}
                  </button>
                  <button
                     v-if="daily"
                     class="rounded-full bg-sand-900 px-5 py-2 text-sand-50 transition hover:opacity-85"
                     data-testid="next-btn"
                     @click="openFloors(floors)"
                  >
                     Jouer les niveaux
                  </button>
                  <button
                     v-else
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

      <p
         class="sr-only"
         aria-live="polite"
         data-testid="announcer"
      >
         {{ announcement }}
      </p>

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
         enter-from-class="translate-y-4 opacity-0"
         leave-to-class="translate-y-4 opacity-0"
         enter-active-class="transition duration-300"
         leave-active-class="transition duration-200"
      >
         <div
            v-if="available"
            class="fixed inset-x-3 bottom-[max(1rem,env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-sm items-center justify-between gap-3 rounded-2xl bg-sand-900 py-2.5 pr-2.5 pl-4 text-sm text-sand-50 shadow-xl"
            role="status"
            data-testid="update-toast"
         >
            Nouvelle version disponible
            <button
               class="rounded-full bg-gold-300 px-3.5 py-1.5 font-semibold text-[#3b2a10] transition hover:bg-gold-500"
               data-testid="update-btn"
               @click="reload"
            >
               Recharger
            </button>
         </div>
      </Transition>

      <ModalDialog
         v-model="showHelp"
         title="Comment jouer"
         testid="help-dialog"
      >
         <ul class="mb-5 flex list-disc flex-col gap-2 pl-5 text-sm">
            <li>Placez une syllabe dans chaque case de la pyramide.</li>
            <li>Chaque case est reliée aux deux cases juste en dessous : lues de haut en bas, les deux syllabes doivent former un mot.</li>
            <li>Une même syllabe sert donc à former plusieurs mots. Le lien devient vert quand le mot existe, et la case devient verte quand la syllabe est à sa place.</li>
            <li>Glissez les syllabes dans les cases, d’une case à l’autre, ou remettez-les dans la réserve. Au clavier : choisissez une case, puis une syllabe.</li>
            <li>Un nouveau défi du jour vous attend chaque jour à minuit.</li>
         </ul>
         <button
            class="w-full rounded-full bg-clay-500 py-2.5 font-semibold text-white transition hover:bg-clay-600"
            data-testid="help-close-btn"
            @click="showHelp = false"
         >
            C’est parti
         </button>
      </ModalDialog>

      <ModalDialog
         v-model="showStats"
         title="Statistiques"
         testid="stats-dialog"
      >
         <dl class="mb-4 grid grid-cols-3 gap-2 text-center">
            <div class="rounded-xl bg-sand-200/60 p-2">
               <dt class="text-[11px] text-sand-700">
                  Victoires
               </dt>
               <dd
                  class="font-display text-2xl font-bold text-sand-900"
                  data-testid="stats-total"
               >
                  {{ total }}
               </dd>
            </div>
            <div class="rounded-xl bg-sand-200/60 p-2">
               <dt class="text-[11px] text-sand-700">
                  Série
               </dt>
               <dd
                  class="font-display text-2xl font-bold text-clay-ink"
                  data-testid="stats-streak"
               >
                  {{ streak.current }}
               </dd>
            </div>
            <div class="rounded-xl bg-sand-200/60 p-2">
               <dt class="text-[11px] text-sand-700">
                  Record
               </dt>
               <dd class="font-display text-2xl font-bold text-sand-900">
                  {{ streak.best }}
               </dd>
            </div>
         </dl>
         <ul class="mb-5 flex flex-col gap-1.5 text-sm">
            <li class="flex justify-between">
               <span>Défis du jour réussis</span><b>{{ dailyCount }}</b>
            </li>
            <li
               v-for="size in bySize"
               :key="size.floors"
               class="flex justify-between"
            >
               <span>Niveaux à {{ size.floors }} paliers</span><b>{{ size.count }}</b>
            </li>
            <li class="flex justify-between">
               <span>Réussis sans indice</span><b>{{ noHintRate }} %</b>
            </li>
         </ul>
         <h3 class="mb-2 font-display text-lg font-bold text-clay-ink">
            Réglages
         </h3>
         <div class="flex flex-col gap-3 text-sm">
            <label class="flex cursor-pointer items-center justify-between gap-4">
               <span>
                  <span class="block font-semibold">Mode difficile</span>
                  <span class="text-xs text-sand-700">Les cases bien placées ne sont plus signalées.</span>
               </span>
               <input
                  v-model="hard"
                  type="checkbox"
                  class="size-5 accent-clay-500"
                  data-testid="hard-toggle"
               >
            </label>
            <label class="flex cursor-pointer items-center justify-between gap-4">
               <span class="font-semibold">Sons</span>
               <input
                  v-model="sound"
                  type="checkbox"
                  class="size-5 accent-clay-500"
                  data-testid="sound-toggle"
               >
            </label>
         </div>
      </ModalDialog>
   </div>
</template>
