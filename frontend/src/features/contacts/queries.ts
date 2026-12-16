import { useMemo } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { api } from '@/lib/api'
import { queryKeys, refreshRecords } from '@/lib/queryKeys'
import { compareNames, type Contact, type ContactFields } from './contact'

export function useContacts() {
  return useQuery({ queryKey: queryKeys.contacts, queryFn: () => api.get<Contact[]>('/contacts') })
}

/** The contacts to pick from in a form, by last name, each with their organization (DEAL-1). */
export function useContactOptions() {
  const { data } = useContacts()
  return useMemo(
    () =>
      data
        ?.toSorted(compareNames)
        .map(({ id, name, organization_name }) => ({ id, label: name, detail: organization_name })),
    [data],
  )
}

/** Creates a contact, or saves the changed fields of the one with this id. */
export function useSaveContact(id?: number) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (fields: Partial<ContactFields>) =>
      id === undefined ? api.post<Contact>('/contacts', fields) : api.patch<Contact>(`/contacts/${id}`, fields),
    onSuccess: () => refreshRecords(client),
  })
}

export function useDeleteContact() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api.delete(`/contacts/${id}`),
    onSuccess: () => refreshRecords(client),
  })
}
