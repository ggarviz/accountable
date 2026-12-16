import { stageInfo } from '@/features/deals/deal'
import { formatNumber, formatPercent } from '@/lib/format'
import { Key } from './ChartTip'
import type { Results } from './queries'

/** The share of the closed deals that were won, as a bar split in two (5.6). */
export function WinRateBar({ deals_won, deals_lost, win_rate_percent }: Results) {
  const parts = [
    { label: 'won', count: deals_won, color: stageInfo('won').color },
    { label: 'lost', count: deals_lost, color: stageInfo('lost').color },
  ]
  return (
    <div>
      <dl className="flex items-baseline justify-between">
        <dt className="text-[13.5px] text-mist">Win rate</dt>
        <dd className={win_rate_percent === null ? 'text-lg/[34px]' : 'num text-[28px]/[34px] font-medium'}>
          {win_rate_percent === null ? 'None yet' : formatPercent(win_rate_percent)}
        </dd>
      </dl>
      <div aria-hidden className="mt-2.5 flex h-3 gap-[3px] rounded-full bg-mist/15">
        {parts.map(
          ({ label, count, color }) =>
            count > 0 && <span key={label} className="rounded-full" style={{ flex: count, backgroundColor: color }} />,
        )}
      </div>
      <ul className="mt-2.5 flex gap-4.5 text-[13px] text-mist">
        {parts.map(({ label, count, color }) => (
          <li key={label} className="flex items-center gap-[7px]">
            <Key color={color} />
            <span>
              <span className="num mr-1 font-medium text-white">{formatNumber(count)}</span> {label}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
