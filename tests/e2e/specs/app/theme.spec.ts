import { expect, test } from '@playwright/test'
import { openGame } from '../../helpers/game'

test('the chosen theme survives a reload', async ({ page }) => {
   await openGame(page)
   const root = page.locator('html')
   await expect(root).not.toHaveClass(/dark/)

   await page.getByTestId('theme-btn').click()
   await expect(root).toHaveClass(/dark/)

   await page.reload()
   await expect(root).toHaveClass(/dark/)
})
