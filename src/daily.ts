/**
 * Day of the first daily challenge, numbered 1.
 */
const LAUNCH = '2026-12-08'

/**
 * Milliseconds in a day.
 */
const DAY = 86_400_000

/**
 * Size of every daily pyramid.
 */
export const DAILY_FLOORS = 4

/**
 * Level whose vocabulary the daily pyramid draws from: past the easiest words, short of the rare ones.
 */
export const DAILY_LEVEL = 15

/**
 * Local calendar day, as `YYYY-MM-DD`.
 */
export function today(now = new Date()) {
   const month = String(now.getMonth() + 1).padStart(2, '0')
   const day = String(now.getDate()).padStart(2, '0')
   return `${now.getFullYear()}-${month}-${day}`
}

/**
 * Number of a daily challenge, counted from launch.
 */
export function dailyNumber(day: string) {
   return Math.round((Date.parse(day) - Date.parse(LAUNCH)) / DAY) + 1
}

/**
 * Generation seed of a day's pyramid, far from the regular levels' seeds.
 */
export function dailySeed(day: string) {
   return dailyNumber(day) * 15_485_863 + 99_991
}

/**
 * Current and best runs of consecutive days won; today not won yet does not break the current run.
 */
export function streaks(days: string[], now = today()) {
   const won = new Set(days)
   const sorted = [...won].sort()
   let best = 0
   let run = 0
   let previous = ''
   for (const day of sorted) {
      run = previous && Date.parse(day) - Date.parse(previous) === DAY ? run + 1 : 1
      best = Math.max(best, run)
      previous = day
   }
   let current = 0
   let cursor = won.has(now) ? Date.parse(now) : Date.parse(now) - DAY
   while (won.has(new Date(cursor).toISOString().slice(0, 10))) {
      current++
      cursor -= DAY
   }
   return { current, best }
}

/**
 * Time left until the next daily challenge, as `HH:MM:SS`.
 */
export function untilTomorrow(now = new Date()) {
   const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
   const seconds = Math.max(0, Math.floor((midnight.getTime() - now.getTime()) / 1000))
   return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map(value => String(value).padStart(2, '0')).join(':')
}
