import { expect, test } from '@playwright/test'
import { dragTo, openGame, solveWithHints } from '../../helpers/game'

test('a player drags a syllable, undoes it, builds the pyramid and finds it built after a reload', async ({ page }) => {
   await openGame(page, '3-1')
   await expect(page.getByTestId('level-label')).toContainText('1')

   const tile = page.locator('[data-testid^="tile-"]').first()
   const tileId = await tile.getAttribute('data-testid')
   await dragTo(page, tileId!, 'cell-0')
   await expect(page.getByTestId('cell-0')).not.toHaveAttribute('aria-label', /vide/)

   await page.getByTestId('undo-btn').click()
   await expect(page.getByTestId('cell-0')).toHaveAttribute('aria-label', /vide/)

   await solveWithHints(page)
   await page.reload()
   await expect(page.getByTestId('victory')).toBeVisible()

   await page.getByTestId('next-btn').click()
   await expect(page).toHaveURL(url => url.hash === '#3-2')
   await expect(page.getByTestId('victory')).toBeHidden()
})
