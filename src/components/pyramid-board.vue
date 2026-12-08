<script setup lang="ts">
import type { GameState, Link } from '../game'
import { computed, ref, watch } from 'vue'
import { cellIndex, cellText } from '../game'
import SyllableTile from './syllable-tile.vue'

interface Props {
   state: GameState
   links: (Link & { linked: boolean })[]
   correct: boolean[]
   solved: boolean
   flagged?: boolean[]
   pending?: boolean
   draggingTileId?: string
   hovered?: number | 'pool'
}

const { state, links, correct, solved, flagged, pending = false, draggingTileId, hovered } = defineProps<Props>()

const emit = defineEmits<{
   grab: [event: PointerEvent, tileId: string, text: string]
   tap: [cell: number]
}>()

/**
 * Horizontal distance between two cell centres, in board units.
 */
const STEP = 100

/**
 * Cell size in board units; the rest of the step is gap and link.
 */
const CELL = { width: 84, height: 58 }

/**
 * Words that just formed, shown briefly along their link.
 */
const flashes = ref<{ id: number, word: string, left: string, top: string }[]>([])

/**
 * Board size in units.
 */
const board = computed(() => {
   return { width: state.floors * STEP, height: (state.floors - 1) * STEP + CELL.height }
})

/**
 * Every cell with its position in board units, its tile and how it should look.
 */
const cells = computed(() => {
   return Array.from({ length: state.floors }, (_, row) => {
      return Array.from({ length: row + 1 }, (_, col) => {
         const index = cellIndex(row, col)
         const tileId = state.cells[index]!
         const variant = solved ? 'gold' as const : correct[index] ? 'correct' as const : 'stone' as const
         return {
            index,
            row,
            col,
            x: (col + (state.floors - 1 - row) / 2 + 0.5) * STEP,
            y: row * STEP,
            tileId,
            text: cellText(state, index),
            variant,
            selected: !solved && !draggingTileId && state.selected === index,
            flagged: Boolean(flagged?.[index]),
         }
      })
   }).flat()
})

/**
 * Links as SVG line endpoints.
 */
const lines = computed(() => {
   return links.map((link) => {
      const top = cells.value[link.top]!
      const bottom = cells.value[link.bottom]!
      return { key: `${link.top}-${link.bottom}`, x1: top.x, y1: top.y + CELL.height, x2: bottom.x, y2: bottom.y, linked: link.linked }
   })
})

/**
 * Syllable font size, scaled to the cell width.
 */
const fontSize = computed(() => {
   return `min(1.45rem, ${(CELL.width / board.value.width) * 100 * 0.27}cqw)`
})

/**
 * Keys of links that currently spell a word.
 */
const linkedKeys = computed(() => {
   return lines.value.filter(line => line.linked).map(line => line.key)
})

watch(linkedKeys, (now, before) => {
   if (solved)
      return
   for (const line of lines.value.filter(candidate => now.includes(candidate.key) && !before.includes(candidate.key)))
      flash(line)
})

/**
 * Position of a board point as a percentage of the board.
 */
function percent(x: number, y: number) {
   return { left: `${(x / board.value.width) * 100}%`, top: `${(y / board.value.height) * 100}%` }
}

/**
 * Shows a newly formed word at the middle of its link for a moment.
 */
function flash(line: (typeof lines.value)[number]) {
   const [top, bottom] = line.key.split('-').map(Number)
   const id = Date.now() + Math.random()
   const word = `${cellText(state, top!)}${cellText(state, bottom!)}`
   flashes.value.push({ id, word, ...percent((line.x1 + line.x2) / 2, (line.y1 + line.y2) / 2) })
   setTimeout(() => {
      flashes.value = flashes.value.filter(entry => entry.id !== id)
   }, 1400)
}

/**
 * Spoken description of a cell: its place, its syllable and whether it is in its spot.
 */
function describe(cell: (typeof cells.value)[number]) {
   const place = `Palier ${cell.row + 1}, case ${cell.col + 1}`
   if (!cell.text)
      return `${place}, vide`
   return `${place} : ${cell.text}${cell.variant === 'correct' ? ', bien placée' : ''}${cell.flagged ? ', mal placée' : ''}`
}

/**
 * Animation of a cell face: a cascade from the base once built, a bounce in place, a snap when dropped.
 */
function animation(cell: (typeof cells.value)[number]) {
   if (solved)
      return { class: 'animate-win', delay: `${(state.floors - 1 - cell.row) * 120}ms` }
   if (cell.flagged)
      return { class: 'animate-shake', delay: '0ms' }
   if (cell.variant === 'correct')
      return { class: 'animate-correct', delay: '0ms' }
   return { class: 'animate-land', delay: '0ms' }
}
</script>

<template>
   <section
      class="relative mx-auto w-full max-w-(--board-max) transition-opacity [container-type:inline-size] xl:max-w-[calc(var(--board-max)*1.4)]"
      :class="pending ? 'pointer-events-none animate-shimmer' : ''"
      :aria-busy="pending"
      :style="{ '--board-max': `${state.floors * 104}px`, 'aspectRatio': `${board.width} / ${board.height}` }"
      aria-label="Pyramide"
   >
      <svg
         class="absolute inset-0 size-full overflow-visible"
         :viewBox="`0 0 ${board.width} ${board.height}`"
         aria-hidden="true"
      >
         <g
            v-for="line in lines"
            :key="line.key"
         >
            <line
               :x1="line.x1"
               :y1="line.y1"
               :x2="line.x2"
               :y2="line.y2"
               stroke-linecap="round"
               stroke-width="4"
               class="stroke-sand-300"
            />
            <line
               v-if="line.linked"
               :x1="line.x1"
               :y1="line.y1"
               :x2="line.x2"
               :y2="line.y2"
               stroke-linecap="round"
               stroke-width="7"
               pathLength="1"
               stroke-dasharray="1"
               class="animate-draw transition-[stroke] duration-500"
               :class="solved ? 'stroke-gold-500' : 'stroke-nile-500'"
            />
         </g>
      </svg>

      <button
         v-for="cell in cells"
         :key="cell.index"
         class="
            absolute touch-none rounded-[18%] outline-none transition-transform duration-150
            focus-visible:ring-3 focus-visible:ring-nile-500 focus-visible:ring-offset-2 focus-visible:ring-offset-sand-100
         "
         :class="[
            hovered === cell.index ? 'scale-112' : '',
            cell.tileId && !solved ? 'cursor-grab active:cursor-grabbing' : '',
         ]"
         :style="{
            ...percent(cell.x - CELL.width / 2, cell.y),
            width: `${(CELL.width / board.width) * 100}%`,
            height: `${(CELL.height / board.height) * 100}%`,
            fontSize,
         }"
         :aria-label="describe(cell)"
         :aria-current="cell.selected || undefined"
         :data-drop="cell.index"
         :data-testid="`cell-${cell.index}`"
         @pointerdown="cell.tileId && !solved && emit('grab', $event, cell.tileId, cell.text)"
         @click="emit('tap', cell.index)"
      >
         <span
            v-if="cell.selected"
            class="pointer-events-none absolute -inset-1 animate-pulse rounded-[22%] ring-3 ring-clay-500"
         />
         <span
            v-if="cell.flagged"
            class="pointer-events-none absolute -inset-1.5 rounded-[24%] border-2 border-dashed border-clay-500"
         />
         <SyllableTile
            v-if="cell.text"
            :key="`${cell.tileId}:${cell.variant}:${cell.flagged}`"
            :text="cell.text"
            :variant="cell.variant"
            class="size-full"
            :class="[animation(cell).class, draggingTileId === cell.tileId ? 'opacity-35' : '']"
            :style="{ animationDelay: animation(cell).delay }"
         />
         <span
            v-else
            class="block size-full rounded-[18%] border-2 border-dashed transition-colors"
            :class="hovered === cell.index ? 'border-nile-500 bg-nile-500/15' : 'border-sand-300 bg-sand-100/50'"
         />
      </button>

      <span
         v-for="entry in flashes"
         :key="entry.id"
         class="
            pointer-events-none absolute z-10 animate-flash rounded-full bg-nile-500 px-2.5 py-0.5
            text-xs font-bold tracking-wide text-white uppercase shadow-md
            sm:text-sm
         "
         :style="{ left: entry.left, top: entry.top }"
      >
         {{ entry.word }}
      </span>
   </section>
</template>
