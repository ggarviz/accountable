import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { api } from '@/lib/api'
import { queryKeys, refreshRecords } from '@/lib/queryKeys'
import type { Deal, DealFields } from './deal'

/** Every deal. The deals table and the pipeline share this one list. */
export function useDeals() {
  return useQuery({ queryKey: queryKeys.deals, queryFn: () => api.get<Deal[]>('/deals') })
}

/** Creates a deal, or saves the changed fields of the one with this id. */
export function useSaveDeal(id?: number) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (fields: Partial<DealFields>) =>
      id === undefined ? api.post<Deal>('/deals', fields) : api.patch<Deal>(`/deals/${id}`, fields),
    onSuccess: () => refreshRecords(client),
  })
}

export function useDeleteDeal() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api.delete(`/deals/${id}`),
    onSuccess: () => refreshRecords(client),
  })
}
