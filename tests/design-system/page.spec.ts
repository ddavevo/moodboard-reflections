import { expect, test } from '@playwright/test'

const origin = process.env.TEST_ORIGIN ?? 'http://127.0.0.1:3000'

for (const width of [390, 1280]) {
  test('preview and reset theme at width ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await page.goto(origin + '/design-system')
    // Radix makes the toolbar focusable once its controls have mounted.
    await expect(page.getByRole('toolbar', { name: 'Reference view' })).toHaveAttribute('tabindex', '0')
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await expect(button('Primary')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await button('Open dialog').click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(button('Open dialog')).toBeFocused()
    const primary = button('Primary')
    const original = await primary.evaluate(el => getComputedStyle(el).backgroundColor)
    await page.getByLabel('--color-primary', { exact: true }).fill('#123456')
    await expect(primary).toHaveCSS('background-color', 'rgb(18, 52, 86)')
    const tokens = page.getByRole('button', { name: /Theme tokens/ })
    await tokens.scrollIntoViewIfNeeded()
    await tokens.click()
    await expect(tokens).toHaveAttribute('aria-pressed', 'true')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await page.getByRole('searchbox').fill('--color-primary')
    await expect(page.locator('dd').filter({ hasText: '#123456' })).toBeVisible()
    await button('Reset theme').click()
    await button('UI Components').click()
    await expect(primary).toHaveCSS('background-color', original)
  })
}

for (const width of [390, 1280]) {
  test('application samples appear together at width ' + width, async ({ page }) => {
    test.setTimeout(60000)
    await page.setViewportSize({ width, height: 844 })
    await page.goto(origin + '/design-system')
    // Radix makes the toolbar focusable once its controls have mounted.
    await expect(page.getByRole('toolbar', { name: 'Reference view' })).toHaveAttribute('tabindex', '0')
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const fits = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await button('Application Components').click()
    const gallery = page.locator('[data-slot="application-examples"]')
    const samples = gallery.locator('[data-slot="application-sample"]')
    await expect(samples).toHaveCount(14)
    for (const sample of await samples.all()) {
      await expect(sample).toBeVisible()
      await expect(sample.locator('[inert]')).toBeVisible()
    }
    await expect(gallery.locator('[data-slot="weekly-pin"]')).toHaveCount(2)
    await expect(gallery.locator('[data-slot="empty-week"]')).toBeVisible()
    await expect(gallery.locator('[data-slot="moodboard-pin"][data-selected="true"]')).toBeVisible()
    await expect(gallery.locator('[data-slot="group-chip"][aria-pressed="true"]')).toBeVisible()
    await expect(gallery.locator('[data-slot="filmstrip-pin"]')).toBeVisible()
    await expect(gallery.locator('[data-slot="group-priority-choice"]')).toHaveCount(2)
    const answers = gallery.locator('[data-slot="pin-answer"]')
    await expect(answers.first()).toHaveValue('')
    await expect(answers.last()).not.toHaveValue('')
    const phrases = gallery.locator('[data-slot="editor-phrase"]')
    await expect(phrases).toHaveText(['Warm contrast', 'Space around the light'])
    await expect(phrases.first()).toHaveAttribute('title', 'Pin · Light')
    await expect(phrases.last().locator('[data-slot="phrase-group-mark"]')).toBeVisible()
    await expect(gallery.locator('[data-slot="takeaway-fields"], [data-slot="reflection-summary"]')).toHaveCount(0)
    await fits()
  })
}

test('icon buttons center a consistent icon in each square size', async ({ page }) => {
  await page.goto(origin + '/design-system')
  for (const [size, pixels] of Object.entries({ 'icon-xs': 24, 'icon-sm': 32, icon: 36, 'icon-lg': 40 })) {
    const button = page.getByRole('button', { name: `Info (${size})` })
    await expect(button).toHaveCSS('width', pixels + 'px')
    await expect(button).toHaveCSS('height', pixels + 'px')
    await expect(button.locator('svg')).toHaveCSS('width', '16px')
    await expect(button.locator('svg')).toHaveCSS('height', '16px')
  }
})
