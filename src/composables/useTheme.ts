import { ref, watch } from 'vue'

/**
 * Storage key of an explicit light or dark choice; absent means follow the system.
 */
const THEME_KEY = 'pyramots:theme'

/**
 * Browser chrome colour for each theme.
 */
const CHROME = { light: '#f6e8cc', dark: '#17142a' }

/**
 * Light or dark theme, following the system until the player picks one.
 * index.html applies the same rule before first paint, so nothing flashes.
 */
export function useTheme() {
   /**
    * System preference, watched while the player has made no choice.
    */
   const system = matchMedia('(prefers-color-scheme: dark)')

   /**
    * Whether the dark theme is on.
    */
   const dark = ref(document.documentElement.classList.contains('dark'))

   watch(dark, apply, { immediate: true })

   system.addEventListener('change', (event) => {
      if (!localStorage.getItem(THEME_KEY))
         dark.value = event.matches
   })

   /**
    * Switches theme and remembers the choice.
    */
   function toggle() {
      dark.value = !dark.value
      localStorage.setItem(THEME_KEY, dark.value ? 'dark' : 'light')
   }

   /**
    * Applies a theme to the page and the browser chrome.
    */
   function apply(value: boolean) {
      document.documentElement.classList.toggle('dark', value)
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', value ? CHROME.dark : CHROME.light)
   }

   return { dark, toggle }
}
