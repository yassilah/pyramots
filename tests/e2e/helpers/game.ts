import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'

/**
 * Opens a page of the game with the rules already seen, so their overlay stays shut.
 */
export async function openGame(page: Page, hash = '') {
   await page.addInitScript(() => localStorage.setItem('pyramots:seen-help', '1'))
   await page.goto(hash ? `./#${hash}` : './')
   await expect(page.getByTestId('cell-0')).toBeVisible()
}

/**
 * Finishes the pyramid on screen with hints, one syllable at a time.
 */
export async function solveWithHints(page: Page) {
   await expect(async () => {
      if (await page.getByTestId('victory').isVisible())
         return
      await page.getByTestId('hint-btn').click()
      await expect(page.getByTestId('victory')).toBeVisible({ timeout: 200 })
   }).toPass()
}

/**
 * Drags a tile onto a target with real pointer moves.
 */
export async function dragTo(page: Page, from: string, to: string) {
   const start = await page.getByTestId(from).boundingBox()
   const end = await page.getByTestId(to).boundingBox()
   if (!start || !end)
      throw new Error(`Cannot drag ${from} to ${to}: one of them has no box`)
   await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2)
   await page.mouse.down()
   await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2, { steps: 12 })
   await page.mouse.up()
}
