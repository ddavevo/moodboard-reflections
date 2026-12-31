import { test, expect } from '@playwright/test'

const origin = process.env.TEST_ORIGIN ?? 'http://127.0.0.1:3000'

test('week navigation crosses the year boundary in both directions', async ({ page }) => {
  await page.goto(origin + '/?week=2024-01-01')
  await page.getByRole('link', { name: 'Previous week' }).click()
  await expect(page).toHaveURL(/[?&]week=2023-12-25(&|$)/)
  await page.getByRole('link', { name: 'Next week' }).click()
  await expect(page).toHaveURL(/[?&]week=2024-01-01(&|$)/)
})

test('backup dialog returns focus and week browsing opens the selected Monday', async ({page}) => {
  await page.goto(origin + '/?week=2024-01-01')
  const open = page.getByRole('button', {name: 'Profile'})
  const dialog = page.getByRole('dialog', {name: 'Data & backup'})
  await open.click()
  await page.getByRole('menuitem', {name: 'Manage data'}).click()
  await expect(dialog.getByRole('button', {name: 'Close'})).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(open).toBeFocused()
  await open.click()
  await page.getByRole('menuitem', {name: 'Manage data'}).click()
  await dialog.getByRole('button', {name: 'Close'}).click()
  await expect(open).toBeFocused()
  await page.getByRole('button', {name: 'Browse weeks'}).click()
  await page.getByRole('button', {name: 'Previous month'}).click()
  await expect(page.getByText('December 2023', {exact:true})).toBeVisible()
  await page.getByRole('button', {name: 'Next month'}).click()
  await page.getByRole('link', {name: 'January 14, 2024'}).click()
  await expect(page).toHaveURL(/[?&]week=2024-01-08(&|$)/)
})

test('backup confirmations default to Cancel and discard pending actions', async ({page}) => {
  await page.goto(origin)
  await page.getByRole('button', {name: 'Profile'}).click()
  await page.getByRole('menuitem', {name: 'Manage data'}).click()
  const prompt = page.getByRole('alertdialog')
  await page.locator('input[type=file]').setInputFiles({
    name: 'empty.json', mimeType: 'application/json', buffer: Buffer.from('{"version":2,"weeks":[]}')
  })
  await expect(prompt.getByRole('button', {name: 'Cancel'})).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(prompt).toHaveCount(0)
  await page.getByRole('button', {name: 'Clear local data'}).click()
  await expect(prompt.getByRole('button', {name: 'Cancel'})).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(prompt).toHaveCount(0)
  await expect(page.getByRole('dialog', {name: 'Data & backup'})).toBeVisible()
})

test('theme changes reach shared controls and portaled dialogs', async ({page}) => {
  await page.goto(origin + '/?week=2024-01-01')
  const open = page.getByRole('button', {name: 'Profile'})
  await expect(open).toBeVisible()
  await page.addStyleTag({content: `
    :root {
      --color-border: rgb(30, 60, 90);
      --spacing-control-x: 17px;
      --radius-md: 11px;
      --text-header: 19px;
      --shadow-menu: 0 3px 4px rgb(70, 80, 90);
      --shadow-dialog: 0 2px 6px rgb(20, 40, 60);
    }
  `})
  await expect(page.locator('[data-slot="weekly-header"]')).toHaveCSS('font-size', '19px')
  await open.click()
  await page.getByRole('menuitem', {name: 'Manage data'}).click()
  const close = page.getByRole('button', {name: 'Close', exact: true})
  await expect(close).toHaveCSS('border-top-color', 'rgb(30, 60, 90)')
  await expect(close).toHaveCSS('padding-left', '17px')
  await expect(close).toHaveCSS('border-radius', '11px')
  await expect(page.getByRole('dialog')).toHaveCSS('box-shadow', /rgb\(20, 40, 60\)/)
  await page.keyboard.press('Escape')
  await page.getByRole('button', {name: 'Browse weeks'}).click()
  await expect(page.locator('[data-slot="week-browser"]')).toHaveCSS('box-shadow', /rgb\(70, 80, 90\)/)
})

test('empty week offers import and a shortcut back to this week', async ({page}) => {
  await page.goto(origin + '/?week=2020-12-28')
  await expect(page.getByRole('button', {name: 'Browse weeks'})).toHaveText('Dec 28 - Jan 3, 2021')
  await expect(page.getByRole('heading', {name: 'Let’s put a pin in it.'})).toBeVisible()
  await expect(page.getByRole('button', {name: 'Import week'})).toBeEnabled()
  await expect(page.getByRole('button', {name: 'Start reflection'})).toHaveCount(0)
  await page.getByRole('link', {name: 'Current week'}).click()
  await expect(page.getByRole('button', {name: 'Next week'})).toBeDisabled()
})

test('profile menu supports keyboard navigation and dismissal', async ({page}) => {
  await page.goto(origin)
  const profile = page.getByRole('button', {name: 'Profile'})
  await profile.press('ArrowDown')
  const link = page.getByRole('menuitem', {name: 'Open profile'})
  await expect(link).toBeFocused()
  await expect(link).toHaveAttribute('target', '_blank')
  await expect(link).toHaveAttribute('href', '/profile')
  await expect(link.locator('img')).toHaveCSS('width', '16px')
  await expect.poll(() => link.locator('img').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
  await page.keyboard.press('Escape')
  await expect(profile).toBeFocused()
  await profile.press('ArrowDown')
  await expect(link).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('menuitem', {name: 'Manage data'})).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog', {name: 'Data & backup'})).toBeVisible()
})

test('week calendar highlights Monday through Sunday across years', async ({page}) => {
  await page.setViewportSize({width:1131, height:699})
  await page.goto(origin + '/?week=2026-12-28')
  await page.getByRole('button', {name:'Browse weeks'}).click()
  const calendar = page.getByRole('dialog', {name:'Browse weeks'})
  await expect(calendar).toBeInViewport({ratio:1})
  await expect(calendar.locator('[aria-current="date"]')).toHaveText('28')
  await expect(calendar.getByRole('link', {name:'January 3, 2027'})).toHaveAttribute('href', '/?week=2026-12-28')
})
