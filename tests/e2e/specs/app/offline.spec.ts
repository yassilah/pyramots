import { expect, test } from '@playwright/test'
import { openGame } from '../../helpers/game'

test('the game opens offline after a first visit', async ({ page, context }) => {
   await openGame(page)
   await page.evaluate(async () => {
      await navigator.serviceWorker.ready
   })
   await page.reload()
   await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true)

   await context.setOffline(true)
   await page.reload()
   await expect(page.getByTestId('cell-0')).toBeVisible()
   await expect(page.locator('[data-testid^="tile-"]').first()).toBeVisible()
})
