import { keepPreviousData, useQuery } from '@tanstack/react-query'

import type { Entry, Related } from '@/features/activities/activity'
import type { Stage } from '@/features/deals/deal'
import { api } from '@/lib/api'
import { queryKeys } from '@/lib/queryKeys'
import type { Months } from './range'

/** The range's figures (DASH-3). */
export type Results = {
  revenue_won_cents: number
  deals_won: number
  deals_lost: number
  /** Null when no deal was won or lost. */
  win_rate_percent: number | null
  /** Null when no deal was won, and so is the best month. */
  average_won_cents: number | null
  best_month: { month: string; revenue_won_cents: number } | null
}

export type Month = { month: string; revenue_won_cents: number; won: number; lost: number }

export type OpenPipeline = {
  value_cents: number
  expected_cents: number
  count: number
  stages: { stage: Stage; count: number; value_cents: number; expected_cents: number; share_percent: number }[]
}

export type FunnelStage = {
  stage: Stage
  count: number
  value_cents: number
  /** The share of the stage before that went on to this one. Null for New, and when none got that far. */
  share_from_previous_percent: number | null
}

export type FollowUp = {
  activity_id: number
  description: string
  follow_up_date: string
  /** Days from today: negative when overdue. */
  days: number
  related: Related
}

export type Dashboard = {
  range: Months
  results: Results
  months: Month[]
  open: OpenPipeline
  funnel: FunnelStage[]
  follow_ups: FollowUp[]
  recent: Entry[]
}

/** Every figure of the dashboard, worked out by the backend. The last range stays until the next one loads. */
export function useDashboard({ from, to }: Months) {
  return useQuery({
    queryKey: [...queryKeys.dashboard, from, to],
    queryFn: () => api.get<Dashboard>(`/dashboard?from=${from}&to=${to}`),
    placeholderData: keepPreviousData,
  })
}
