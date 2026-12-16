import { useMemo } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { api } from '@/lib/api'
import { queryKeys, refreshRecords } from '@/lib/queryKeys'
import { compareNames, type Contact, type ContactDetail, type ContactFields } from './contact'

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

/** A contact, with the deals they are the main contact for, for their own page. */
export function useContact(id: number) {
  return useQuery({
    queryKey: queryKeys.record({ type: 'contact', id }),
    queryFn: () => api.get<ContactDetail>(`/contacts/${id}`),
  })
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
    onSuccess: (_, id) => refreshRecords(client, { type: 'contact', id }),
  })
}
