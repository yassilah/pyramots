import { expect, test } from '@playwright/test'
import { openGame, solveWithHints } from '../../helpers/game'

test('winning the daily challenge starts a streak and counts down to the next one', async ({ page }) => {
   await openGame(page)
   await page.getByTestId('mode-daily-btn').click()
   await expect(page).toHaveURL(url => url.hash === '#jour')
   await expect(page.getByTestId('streak-label')).toContainText('0')

   await solveWithHints(page)
   await expect(page.getByTestId('countdown')).toBeVisible()
   await expect(page.getByTestId('streak-label')).toContainText('1')

   await page.getByTestId('stats-btn').click()
   await expect(page.getByTestId('stats-streak')).toHaveText('1')
   await expect(page.getByTestId('stats-total')).toHaveText('1')
})
