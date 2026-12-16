import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { api } from '@/lib/api'
import { queryKeys, refreshRecords, type RecordRef } from '@/lib/queryKeys'
import type { Activity, ActivityFields, Entry, NewActivity } from './activity'

/** Everything that happened with a contact, a deal or an organization, newest first (ACT-5). */
export function useTimeline(record: RecordRef) {
  return useQuery({
    queryKey: queryKeys.timeline(record),
    queryFn: () => api.get<Entry[]>(`/${record.type}s/${record.id}/timeline`),
  })
}

export function useLogActivity() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (activity: NewActivity) => api.post<Activity>('/activities', activity),
    onSuccess: () => refreshRecords(client),
  })
}

/** Saves the changed fields of the activity with this id. */
export function useSaveActivity(id: number) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (fields: Partial<ActivityFields>) => api.patch<Activity>(`/activities/${id}`, fields),
    onSuccess: () => refreshRecords(client),
  })
}

export function useDeleteActivity() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api.delete(`/activities/${id}`),
    onSuccess: () => refreshRecords(client),
  })
}
