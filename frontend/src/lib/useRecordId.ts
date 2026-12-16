import { useParams } from 'react-router'

/** The record's id in the page address, or 0, which no record has, when it isn't a number. */
export function useRecordId(): number {
  const { id = '' } = useParams()
  return /^\d{1,15}$/.test(id) ? Number(id) : 0
}
