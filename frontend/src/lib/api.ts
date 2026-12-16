/** Calls to the backend's JSON API, its errors, and whether the server can be reached. */

import { useSyncExternalStore } from 'react'

/** The record doesn't exist, or no longer does (404). */
export class NotFoundError extends Error {}

/** The server didn't answer. ServerBanner tells the user. */
export class ServerUnreachableError extends Error {}

export type FieldProblem = { field: string; message: string }

/** The server refused some fields (422). */
export class ValidationError extends Error {
  readonly problems: FieldProblem[]

  constructor(problems: FieldProblem[]) {
    super(problems.map(({ field, message }) => `${field}: ${message}`).join('; '))
    this.problems = problems
  }
}

type ProblemsReply = { detail: { loc: (string | number)[]; msg: string }[] }

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    setServerReachable(false)
    throw new ServerUnreachableError("Can't reach the server")
  }
  // Vite's proxy answers 502 when the backend is down.
  if (response.status === 502) {
    setServerReachable(false)
    throw new ServerUnreachableError("Can't reach the server")
  }
  setServerReachable(true)
  if (response.status === 404) throw new NotFoundError(`${path} not found`)
  if (response.status === 422) {
    const { detail } = (await response.json()) as ProblemsReply
    throw new ValidationError(detail.map(({ loc, msg }) => ({ field: String(loc.at(-1)), message: msg })))
  }
  if (!response.ok) throw new Error(`${method} ${path} failed with status ${response.status}`)
  return (response.status === 204 ? undefined : await response.json()) as T
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body: unknown) => request<T>('POST', path, body),
  patch: <T>(path: string, body: unknown) => request<T>('PATCH', path, body),
  delete: (path: string) => request<void>('DELETE', path),
}

let serverReachable = true
const listeners = new Set<() => void>()

function setServerReachable(next: boolean): void {
  if (next === serverReachable) return
  serverReachable = next
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** False from a call the server didn't answer until the next one it does. */
export function useServerReachable(): boolean {
  return useSyncExternalStore(subscribe, () => serverReachable)
}
