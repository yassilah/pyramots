import { ref } from 'vue'

/**
 * Notices a newer deploy while the app stays open, by comparing the script the live page loads with the running one.
 */
export function useAppUpdate() {
   /**
    * Whether a newer version is online.
    */
   const available = ref(false)

   /**
    * Script of the running version.
    */
   const running = document.querySelector<HTMLScriptElement>('script[type="module"][src]')?.src

   document.addEventListener('visibilitychange', check)

   /**
    * Fetches the live page and compares its script with the running one.
    */
   async function check() {
      if (document.visibilityState !== 'visible' || !navigator.onLine || !running || available.value)
         return
      const page = await fetch(import.meta.env.BASE_URL, { cache: 'no-store' }).then(response => response.text()).catch(() => '')
      const live = /<script type="module"[^>]*src="([^"]+)"/.exec(page)?.[1]
      if (live && new URL(live, location.href).href !== running)
         available.value = true
   }

   /**
    * Loads the newer version.
    */
   function reload() {
      location.reload()
   }

   return { available, reload }
}
