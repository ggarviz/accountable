/** F-22: what each kind of reply from the server becomes (spec 4.3, 4.4). */

import { act, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

import { api, NotFoundError, ServerUnreachableError, useServerReachable, ValidationError } from './api'

const answerWith = (reply: () => Promise<Response>) => vi.stubGlobal('fetch', vi.fn(reply))
const answer = (status: number, body?: unknown) =>
  answerWith(async () => new Response(body === undefined ? null : JSON.stringify(body), { status }))

afterEach(() => vi.unstubAllGlobals())

it.each([
  // What Vite answers for the backend when it's down: the way a user meets it.
  ['a 502', async () => new Response(null, { status: 502 })],
  ['no answer at all', () => Promise.reject(new TypeError('Failed to fetch'))],
])("takes %s for a server that can't be reached, until it answers again", async (_, reply) => {
  const { result: reachable } = renderHook(useServerReachable)
  expect(reachable.current).toBe(true)

  answerWith(reply)
  await act(() => expect(api.get('/deals')).rejects.toBeInstanceOf(ServerUnreachableError))
  expect(reachable.current).toBe(false)

  // Any answer shows that it's back, also one that says no.
  answer(404)
  await act(() => expect(api.get('/deals/9')).rejects.toBeInstanceOf(NotFoundError))
  expect(reachable.current).toBe(true)
})

it('names each field the server refused', async () => {
  answer(422, {
    detail: [
      { loc: ['body', 'name'], msg: "Can't be blank" },
      { loc: ['body', 'organization_id'], msg: "Organization 9 doesn't exist" },
    ],
  })
  const error = await api.post('/deals', {}).catch((reason: unknown) => reason)
  expect(error).toBeInstanceOf(ValidationError)
  expect((error as ValidationError).problems).toEqual([
    { field: 'name', message: "Can't be blank" },
    { field: 'organization_id', message: "Organization 9 doesn't exist" },
  ])
})

it('fails on any other error, with the server still reachable', async () => {
  const { result: reachable } = renderHook(useServerReachable)
  answer(500)
  await act(() => expect(api.patch('/deals/1', {})).rejects.toThrow('PATCH /deals/1 failed with status 500'))
  expect(reachable.current).toBe(true)
})

it('expects nothing back from a delete', async () => {
  answer(204)
  await expect(api.delete('/deals/1')).resolves.toBeUndefined()
})
