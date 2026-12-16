import { useMemo } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { api } from '@/lib/api'
import { queryKeys, refreshRecords } from '@/lib/queryKeys'
import type { Organization, OrganizationDetail, OrganizationFields } from './organization'

export function useOrganizations() {
  return useQuery({ queryKey: queryKeys.organizations, queryFn: () => api.get<Organization[]>('/organizations') })
}

/** The organizations to pick from in a form, by name. */
export function useOrganizationOptions() {
  const { data } = useOrganizations()
  return useMemo(
    () => data?.map(({ id, name }) => ({ id, label: name })).sort((a, b) => a.label.localeCompare(b.label)),
    [data],
  )
}

/** An organization, with its contacts and deals, for its own page. */
export function useOrganization(id: number) {
  return useQuery({
    queryKey: queryKeys.record({ type: 'organization', id }),
    queryFn: () => api.get<OrganizationDetail>(`/organizations/${id}`),
  })
}

/** Creates an organization, or saves the changed fields of the one with this id. */
export function useSaveOrganization(id?: number) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (fields: Partial<OrganizationFields>) =>
      id === undefined
        ? api.post<Organization>('/organizations', fields)
        : api.patch<Organization>(`/organizations/${id}`, fields),
    onSuccess: () => refreshRecords(client),
  })
}

export function useDeleteOrganization() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api.delete(`/organizations/${id}`),
    onSuccess: (_, id) => refreshRecords(client, { type: 'organization', id }),
  })
}
