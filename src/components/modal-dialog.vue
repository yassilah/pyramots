<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'

interface Props {
   title: string
   testid: string
}

const { title, testid } = defineProps<Props>()

const open = defineModel<boolean>({ required: true })

/**
 * Closes the dialog on Escape.
 */
function onKeydown(event: KeyboardEvent) {
   if (open.value && event.key === 'Escape')
      open.value = false
}

/**
 * Starts listening for Escape.
 */
function listen() {
   window.addEventListener('keydown', onKeydown)
}

/**
 * Stops listening for Escape.
 */
function unlisten() {
   window.removeEventListener('keydown', onKeydown)
}

onMounted(listen)
onBeforeUnmount(unlisten)
</script>

<template>
   <Transition
      enter-from-class="opacity-0"
      leave-to-class="opacity-0"
      enter-active-class="transition duration-200"
      leave-active-class="transition duration-200"
   >
      <div
         v-if="open"
         class="fixed inset-0 z-30 grid place-items-center bg-black/45 p-4 backdrop-blur-sm"
         :data-testid="testid"
         @click.self="open = false"
      >
         <div
            class="max-h-[90dvh] w-full max-w-sm animate-rise overflow-y-auto rounded-2xl bg-sand-50 p-6 shadow-xl"
            role="dialog"
            aria-modal="true"
            :aria-labelledby="`${testid}-title`"
         >
            <h2
               :id="`${testid}-title`"
               class="mb-3 font-display text-2xl font-bold text-clay-ink"
            >
               {{ title }}
            </h2>
            <slot />
         </div>
      </div>
   </Transition>
</template>
