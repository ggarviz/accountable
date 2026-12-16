/** E-34 to E-37. Each phase adds the pages it builds. */

import { AxeBuilder } from '@axe-core/playwright'
import type { Locator, Page } from '@playwright/test'

import { expect, rowOf, test, unique } from './fixtures'

const PAGES = ['/', '/organizations', '/contacts', '/deals', '/pipeline', '/nowhere']
const TABLES = ['/organizations', '/contacts', '/deals']

async function checkWithAxe(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(violations.map(({ id, nodes }) => ({ id, where: nodes.map(({ html }) => html) }))).toEqual([])
}

async function open(page: Page, address: string) {
  await page.goto(address)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  if (TABLES.includes(address)) await expect(page.getByRole('rowheader').first()).toBeVisible()
}

test.describe('E-34: axe finds no WCAG AA problems, contrast included', () => {
  // So that axe never measures a color halfway through a fade.
  test.use({ contextOptions: { reducedMotion: 'reduce' } })

  for (const address of PAGES) {
    test(`on ${address}`, async ({ page }) => {
      await open(page, address)
      await checkWithAxe(page)
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    })
  }

  test('on a table row under the pointer', async ({ page }) => {
    await open(page, '/deals')
    // A late deal, for its link and its date in Raspberry ink.
    await rowOf(page, 'Loyalty program').hover()
    await checkWithAxe(page)
  })

  test('on an open form with errors, its lists, and a message', async ({ page }) => {
    await open(page, '/deals')
    await page.getByRole('button', { name: 'New deal' }).click()
    const form = page.getByRole('dialog', { name: 'New deal' })
    await form.getByRole('button', { name: 'Save' }).click()
    await expect(form.getByText('Enter a name.')).toBeVisible()
    await checkWithAxe(page)

    await form.getByRole('combobox', { name: 'Main contact' }).click()
    await expect(page.getByRole('option', { name: 'Maria Chen' })).toBeVisible()
    await checkWithAxe(page)
    await page.keyboard.press('Escape')

    await form.getByRole('combobox', { name: 'Stage' }).click()
    await expect(page.getByRole('option', { name: 'Won' })).toBeVisible()
    await checkWithAxe(page)
    await page.keyboard.press('Escape')

    await form.getByLabel('Name').fill(unique('Axe deal'))
    await form.getByLabel('Value').fill('10')
    await form.getByRole('button', { name: 'Save' }).click()
    await expect(page.getByText('Deal saved.')).toBeVisible()
    await checkWithAxe(page)
  })

  test('on an open delete dialog', async ({ page }) => {
    await open(page, '/organizations')
    await page.getByRole('button', { name: 'Delete Brightline Logistics' }).click()
    await expect(page.getByRole('alertdialog').getByText('will stay')).toBeVisible()
    await checkWithAxe(page)
  })
})

/** Presses Tab until the control has the focus, as a person would. */
async function tabTo(page: Page, control: Locator) {
  for (let presses = 0; presses < 150; presses++) {
    if (await control.evaluate((element) => element === document.activeElement)) return
    await page.keyboard.press('Tab')
  }
  throw new Error('Tab never reached the control')
}

test('E-35: a deal can be added, edited and deleted with the keyboard alone', async ({ page }) => {
  const name = unique('Keyboard deal')
  const { keyboard } = page
  await open(page, '/deals')

  // Escape closes a dialog, and the focus goes back to the button that opened it.
  const newDeal = page.getByRole('button', { name: 'New deal' })
  await tabTo(page, newDeal)
  await keyboard.press('Enter')
  const form = page.getByRole('dialog', { name: 'New deal' })
  await expect(form.getByLabel('Name')).toBeFocused()
  await keyboard.press('Escape')
  await expect(form).toBeHidden()
  await expect(newDeal).toBeFocused()

  // Add
  await keyboard.press('Enter')
  await expect(form.getByLabel('Name')).toBeFocused()
  await keyboard.type(name)
  await tabTo(page, form.getByRole('combobox', { name: 'Organization' }))
  await keyboard.press('Enter')
  await expect(page.getByPlaceholder('Search organizations')).toBeFocused()
  await keyboard.type('copper')
  await expect(page.getByRole('option')).toHaveText(['Copperleaf Hotels'])
  await keyboard.press('Enter')
  await expect(form.getByRole('combobox', { name: 'Organization' })).toHaveText('Copperleaf Hotels')
  await expect(form.getByRole('combobox', { name: 'Organization' })).toBeFocused()

  await tabTo(page, form.getByRole('combobox', { name: 'Stage' }))
  await keyboard.press('Enter')
  await expect(page.getByRole('option', { name: 'New' })).toBeFocused()
  await keyboard.press('ArrowDown')
  await expect(page.getByRole('option', { name: 'Qualified' })).toBeFocused()
  await keyboard.press('Enter')
  await expect(form.getByRole('combobox', { name: 'Stage' })).toHaveText('Qualified')
  await tabTo(page, form.getByLabel('Value'))
  await keyboard.type('2500')
  // The focus stays inside the dialog.
  for (let presses = 0; presses < 15; presses++) {
    await keyboard.press('Tab')
    expect(await form.evaluate((dialog) => dialog.contains(document.activeElement))).toBe(true)
  }
  await tabTo(page, form.getByRole('button', { name: 'Save' }))
  await keyboard.press('Enter')
  await expect(form).toBeHidden()
  await expect(rowOf(page, name)).toContainText('Qualified')

  // Edit
  const editButton = page.getByRole('button', { name: `Edit ${name}` })
  await tabTo(page, editButton)
  await keyboard.press('Enter')
  const edit = page.getByRole('dialog', { name: 'Edit deal' })
  await tabTo(page, edit.getByLabel('Value'))
  await keyboard.press('Control+A')
  await keyboard.type('3000')
  await keyboard.press('Enter')
  await expect(edit).toBeHidden()
  await expect(rowOf(page, name)).toContainText('$3,000.00')
  await expect(editButton).toBeFocused()

  // Delete: the dialog opens on Cancel
  const deleteButton = page.getByRole('button', { name: `Delete ${name}` })
  await tabTo(page, deleteButton)
  await keyboard.press('Enter')
  const dialog = page.getByRole('alertdialog')
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused()
  await keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(deleteButton).toBeFocused()

  await keyboard.press('Enter')
  const confirm = dialog.getByRole('button', { name: 'Delete deal' })
  await expect(confirm).toBeEnabled()
  await tabTo(page, confirm)
  await keyboard.press('Enter')
  await expect(rowOf(page, name)).toHaveCount(0)
  // Its button went with it, so the focus is on the main area rather than lost.
  await expect(page.locator('main')).toBeFocused()
})

test('E-36: at 1024 px wide, no page scrolls sideways', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 })
  for (const address of [...PAGES, '/deals?filter=all']) {
    await page.goto(address)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await page.waitForLoadState('networkidle')
    const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(extra, address).toBe(0)
  }
})

test.describe('E-37: animations', () => {
  async function animationOfDialog(page: Page) {
    await open(page, '/organizations')
    await page.getByRole('button', { name: 'New organization' }).click()
    return page.getByRole('dialog').evaluate((dialog) => getComputedStyle(dialog).animationName)
  }

  test('a dialog fades in', async ({ page }) => {
    expect(await animationOfDialog(page)).not.toBe('none')
  })

  test.describe('when the computer asks for reduced motion', () => {
    test.use({ contextOptions: { reducedMotion: 'reduce' } })

    test('nothing animates', async ({ page }) => {
      expect(await animationOfDialog(page)).toBe('none')
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
      const moving = await page.evaluate(
        () => [...document.querySelectorAll('*')].filter((element) => getComputedStyle(element).transitionProperty !== 'none').length,
      )
      expect(moving).toBe(0)
    })
  })
})
