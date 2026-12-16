/** E-38: `npm run seed` brings back the sample data (RUN-3), here in the tests' own database. */

import { execSync } from 'node:child_process'

import { expect, rowNames, rowOf, test } from './fixtures'

test('E-38: npm run seed brings back the sample data', async ({ page, api }) => {
  const { name } = await api.organization()
  // Searched for, since the other tests' organizations can fill more than one page.
  await page.goto(`/organizations?q=${name}`)
  await expect(rowOf(page, name)).toBeVisible()

  const said = execSync('npm run seed', {
    encoding: 'utf-8',
    env: { ...process.env, ACCOUNTABLE_DB: 'data/e2e.db', ACCOUNTABLE_TODAY: '2026-12-15', TZ: 'PST8PDT' },
  })
  expect(said).toContain('e2e.backup.db')

  await page.goto('/organizations')
  expect(await rowNames(page)).toContain('Brightline Logistics')
  await expect(rowOf(page, name)).toHaveCount(0)
  const organizations = await api.get<{ name: string }[]>('/organizations')
  expect(organizations.filter((organization) => / t\d+x\d+$/.test(organization.name))).toEqual([])
})
