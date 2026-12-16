import { useMutation, useQueryClient } from '@tanstack/react-query'

import type { Deal, Move, MoveReply } from '@/features/deals/deal'
import { api } from '@/lib/api'
import { queryKeys, refreshRecords } from '@/lib/queryKeys'
import { applyMove, placeDeal, placeOf } from './board'

const MOVES = ['board-move']

/**
 * Moves a deal on the board. It shows at once, in the list the deals table shares, and goes back if
 * the server can't save it (PIPE-3, PIPE-7).
 */
export function useBoardMove() {
  const client = useQueryClient()
  const { mutateAsync } = useMutation({
    mutationKey: MOVES,
    // One after another, in the order the cards were dropped.
    scope: { id: 'board' },
    mutationFn: ({ deal, move }: { deal: Deal; move: Move }) => api.post<MoveReply>(`/deals/${deal.id}/move`, move),
    onError: (_, { deal }) => {
      client.setQueryData<Deal[]>(queryKeys.deals, (deals) => deals && placeDeal(deals, deal, placeOf(deal)))
    },
    onSettled: () => {
      // Not while a later move waits: the server doesn't know it yet, so its card would jump back.
      if (client.isMutating({ mutationKey: MOVES }) === 1) void refreshRecords(client)
    },
  })

  return (deal: Deal, move: Move): Promise<MoveReply> => {
    // A load under way would bring back the board from before the move.
    void client.cancelQueries({ queryKey: queryKeys.deals, exact: true })
    client.setQueryData<Deal[]>(queryKeys.deals, (deals) => deals && applyMove(deals, deal.id, move))
    return mutateAsync({ deal, move })
  }
}
