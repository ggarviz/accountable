import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { renderInApp } from '@/test/app'
import type { Results } from './queries'
import { RevenuePanel } from './RevenuePanel'

const RESULTS: Results = {
  revenue_won_cents: 67_975_000,
  deals_won: 18,
  deals_lost: 8,
  win_rate_percent: 69,
  average_won_cents: 3_776_389,
  best_month: { month: '2026-11', revenue_won_cents: 10_840_000 },
}
const NOTHING_WON: Results = {
  revenue_won_cents: 0,
  deals_won: 0,
  deals_lost: 0,
  win_rate_percent: null,
  average_won_cents: null,
  best_month: null,
}

function show(results: Results) {
  const months = [{ month: '2026-12', revenue_won_cents: 0, won: 0, lost: 0 }]
  renderInApp(<RevenuePanel range={{ from: '2026-01', to: '2026-12' }} results={results} months={months} />)
}

/** The figure beside or under a label. */
const figure = (label: string) =>
  within(screen.getByText(label, { selector: 'dt' }).parentElement!)
    .getAllByRole('definition')
    .map(({ textContent }) => textContent)

describe('F-17: the revenue panel', () => {
  it('shows the figures of the range', () => {
    show(RESULTS)
    expect(screen.getByText('$679,750.00')).toBeInTheDocument()
    expect(screen.getByText('from January to December 2026')).toBeInTheDocument()
    expect(figure('Win rate')).toEqual(['69%'])
    expect(screen.getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual(
      expect.arrayContaining(['18 won', '8 lost']),
    )
    expect(figure('Average deal won')).toEqual(['$37,763.89'])
    expect(figure('Best month')).toEqual(['Nov 2026', '$108,400.00'])
  })

  it('says "None yet" when no deal was won', () => {
    show(NOTHING_WON)
    expect(screen.getByText('$0.00', { selector: 'p' })).toBeInTheDocument()
    for (const label of ['Win rate', 'Average deal won', 'Best month']) expect(figure(label)).toEqual(['None yet'])
  })

  it('says "None yet" when every closed deal was lost, and how many were', () => {
    show({ ...NOTHING_WON, deals_lost: 3 })
    for (const label of ['Win rate', 'Average deal won', 'Best month']) expect(figure(label)).toEqual(['None yet'])
    expect(screen.getByText('lost', { selector: 'li span' })).toHaveTextContent('3 lost')
  })
})
