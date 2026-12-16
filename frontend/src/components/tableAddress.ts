import { useSearchParams } from 'react-router'

export type Sort = { id: string; desc: boolean }

type Options = {
  /** The columns the table can sort by. Any other name in the address is ignored. */
  sortable: string[]
  defaultSort: Sort
  /** The filter's choices, when the table has one. */
  filters?: string[]
  defaultFilter?: string
}

/**
 * A table's search, filter, sort and page, kept in the page address (TBL-6) as `q`, `filter`, `sort`,
 * `dir` and `page`. A value that is the default is left out of the address.
 *
 * A new search, filter or sort goes back to the first page (TBL-7).
 */
export function useTableAddress({ sortable, defaultSort, filters = [], defaultFilter = '' }: Options) {
  const [params, setParams] = useSearchParams()

  function update(changes: Record<string, string | null>) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        for (const [name, value] of Object.entries(changes)) {
          if (value === null) next.delete(name)
          else next.set(name, value)
        }
        return next
      },
      // Typing a search mustn't add a step to the Back button for every letter.
      { replace: true },
    )
  }

  const sortId = params.get('sort')
  const filter = params.get('filter')
  return {
    search: params.get('q') ?? '',
    filter: filter !== null && filters.includes(filter) ? filter : defaultFilter,
    sort: sortId !== null && sortable.includes(sortId) ? { id: sortId, desc: params.get('dir') === 'desc' } : defaultSort,
    page: Math.max(1, Number.parseInt(params.get('page') ?? '', 10) || 1),

    setSearch: (search: string) => update({ q: search || null, page: null }),
    setFilter: (next: string) => update({ filter: next === defaultFilter ? null : next, page: null }),
    setSort: (next: Sort) => {
      const isDefault = next.id === defaultSort.id && next.desc === defaultSort.desc
      update({ sort: isDefault ? null : next.id, dir: isDefault ? null : next.desc ? 'desc' : 'asc', page: null })
    },
    setPage: (page: number) => update({ page: page === 1 ? null : String(page) }),
  }
}
