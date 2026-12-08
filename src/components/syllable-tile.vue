<script setup lang="ts">
interface Props {
   text: string
   variant?: 'stone' | 'correct' | 'gold'
}

const { text, variant = 'stone' } = defineProps<Props>()

/**
 * Face of each variant: carved stone, faience once in place, gold when the pyramid is built.
 */
const VARIANTS = {
   stone: 'bg-sand-50 text-clay-ink shadow-[inset_0_1px_0_rgb(255_255_255/0.45),0_3px_0_var(--color-sand-300)]',
   correct: 'bg-nile-500 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.3),0_3px_0_var(--color-nile-600)]',
   gold: 'bg-linear-to-b from-gold-300 to-gold-500 text-[#4a2c08] shadow-[inset_0_1px_0_rgb(255_255_255/0.6),0_3px_0_#a8731a]',
}
</script>

<template>
   <span
      class="grid place-items-center rounded-[18%] font-bold tracking-wide uppercase transition-colors duration-300"
      :class="VARIANTS[variant]"
   >
      {{ text }}
   </span>
</template>
