import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { api } from '@/lib/api'
import { queryKeys, refreshRecords } from '@/lib/queryKeys'
import type { Deal, DealFields, Move, MoveReply, SavedDeal } from './deal'

/** Every deal. The deals table and the pipeline share this one list. */
export function useDeals() {
  return useQuery({ queryKey: queryKeys.deals, queryFn: () => api.get<Deal[]>('/deals') })
}

/** One deal, for its own page. */
export function useDeal(id: number) {
  return useQuery({
    queryKey: queryKeys.record({ type: 'deal', id }),
    queryFn: () => api.get<Deal>(`/deals/${id}`),
  })
}

/** Creates a deal, or saves the changed fields of the one with this id. */
export function useSaveDeal(id?: number) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (fields: Partial<DealFields>) =>
      id === undefined ? api.post<SavedDeal>('/deals', fields) : api.patch<SavedDeal>(`/deals/${id}`, fields),
    onSuccess: () => refreshRecords(client),
  })
}

/** Moves a deal to a stage and a place in its column, with the deal rules (PIPE-2). */
export function useMoveDeal(id: number) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (move: Move) => api.post<MoveReply>(`/deals/${id}/move`, move),
    onSuccess: () => refreshRecords(client),
  })
}

export function useDeleteDeal() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api.delete(`/deals/${id}`),
    onSuccess: (_, id) => refreshRecords(client, { type: 'deal', id }),
  })
}
