import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { renderInApp } from '@/test/app'
import { FunnelRibbon } from './FunnelRibbon'
import type { FunnelStage } from './queries'

const STAGES = ['new', 'qualified', 'proposal', 'negotiation', 'won'] as const

function funnelOf(figures: [count: number, dollars: number, share: number | null][]): FunnelStage[] {
  return figures.map(([count, dollars, share], index) => ({
    stage: STAGES[index],
    count,
    value_cents: dollars * 100,
    share_from_previous_percent: share,
  }))
}

const bars = () => screen.getAllByRole('img')
const heights = () => bars().map((bar) => Number(bar.getAttribute('height')))
const rows = () =>
  within(screen.getByRole('table', { name: 'Deals that reached each stage' }))
    .getAllByRole('row')
    .slice(1)
    .map((row) => [...row.children].map(({ textContent }) => textContent))

describe('F-16: the funnel ribbon', () => {
  it('follows the figures it is given', () => {
    const { unmount } = renderInApp(
      <FunnelRibbon
        funnel={funnelOf([
          [38, 1_000_000, null],
          [29, 800_000, 76],
          [23, 500_000, 79],
          [18, 250_000, 78],
          [1, 100_000.5, 6],
        ])}
      />,
    )
    const [first, second, third, fourth] = heights()
    expect(second / first).toBeCloseTo(0.8)
    expect(third / first).toBeCloseTo(0.5)
    expect(fourth / first).toBeCloseTo(0.25)
    expect(bars().map((bar) => bar.getAttribute('aria-label'))[4]).toBe('Won: $100,000.50, 1 deal')
    expect(rows()).toEqual([
      ['New', '$1,000,000.00', '38', '–'],
      ['Qualified', '$800,000.00', '29', '76%'],
      ['Proposal', '$500,000.00', '23', '79%'],
      ['Negotiation', '$250,000.00', '18', '78%'],
      ['Won', '$100,000.50', '1', '6%'],
    ])
    // On the bands and under the bars, besides the table.
    expect(screen.getAllByText('76%')).toHaveLength(2)
    expect(screen.getAllByText('$800,000.00')).toHaveLength(2)
    expect(screen.getByText('29 deals')).toBeInTheDocument()
    unmount()

    renderInApp(
      <FunnelRibbon
        funnel={funnelOf([
          [4, 60_000, null],
          [4, 60_000, 100],
          [1, 6_000, 25],
          [0, 0, 0],
          [0, 0, null],
        ])}
      />,
    )
    const [all, same, tenth, none, noneAfter] = heights()
    expect(same).toBe(all)
    expect(tenth / all).toBeCloseTo(0.1)
    // Still there to point at.
    expect(none).toBeGreaterThan(0)
    expect(noneAfter).toBe(none)
    expect(rows().map((row) => row[3])).toEqual(['–', '100%', '25%', '0%', '–'])
    expect(screen.queryByText('76%')).not.toBeInTheDocument()
  })

  it('copes with deals worth nothing, and with no deals', () => {
    const { unmount } = renderInApp(
      <FunnelRibbon funnel={funnelOf([[2, 0, null], [1, 0, 50], [0, 0, 0], [0, 0, null], [0, 0, null]])} />,
    )
    expect(new Set(heights()).size).toBe(1)
    unmount()

    renderInApp(<FunnelRibbon funnel={funnelOf(STAGES.map(() => [0, 0, null]))} />)
    expect(screen.getByText('No deals were created in these months.')).toBeInTheDocument()
  })
})
