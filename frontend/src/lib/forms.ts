import { z } from 'zod'

/** An optional text field: spaces around it are removed, and a blank one is saved as empty. */
export const textOrNull = z
  .string()
  .trim()
  .transform((text) => text || null)

/**
 * The values that differ from the record's.
 *
 * Edit forms send only these, so the server can tell a field the user changed from one left alone.
 */
export function changedFields<Values extends object>(record: Values, values: Values): Partial<Values> {
  const names = Object.keys(values) as (keyof Values)[]
  return Object.fromEntries(
    names.filter((name) => values[name] !== record[name]).map((name) => [name, values[name]]),
  ) as Partial<Values>
}
