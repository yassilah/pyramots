import { ref, watch } from 'vue'

/**
 * Storage key of the player's settings.
 */
const SETTINGS_KEY = 'pyramots:v2:settings'

/**
 * Player settings, saved in localStorage.
 */
export function useSettings() {
   const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}')

   /**
    * Hard mode hides which syllables sit in their solution spot.
    */
   const hard = ref<boolean>(saved.hard ?? false)

   /**
    * Whether feedback sounds play.
    */
   const sound = ref<boolean>(saved.sound ?? true)

   watch([hard, sound], () => {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({ hard: hard.value, sound: sound.value }))
   })

   return { hard, sound }
}
