import { useEffect, useId, useMemo, useRef, type ReactNode } from 'react'
import {
  columnFilteringFeature,
  constructSortFn,
  createColumnHelper,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_includesString,
  functionalUpdate,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_basic,
  tableFeatures,
  useTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table'
import { cn } from 'cn'
import { ArrowDownIcon, ArrowUpIcon, PencilIcon, SearchIcon, Trash2Icon } from 'lucide-react'

import { EmptyState } from '@/components/EmptyState'
import { FilterChips } from '@/components/FilterChips'
import { IconButton } from '@/components/IconButton'
import { useTableAddress, type Sort } from '@/components/tableAddress'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { formatNumber } from '@/lib/format'

/** Rows on a page (TBL-7). */
const PAGE_SIZE = 50

const collator = new Intl.Collator('en-US', { sensitivity: 'base', numeric: true })

const features = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  rowPaginationFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  filterFns: { includesString: filterFn_includesString },
  sortFns: {
    /** Numbers, and dates written as 2026-12-15. */
    basic: sortFn_basic,
    /** Words, ignoring case and accents. */
    text: constructSortFn({ sort: (a: string, b: string) => collator.compare(a, b) }),
  },
  columnMeta: {} as { align?: 'right'; className?: string },
})

type Features = typeof features
/** Its columns hold values of different types, so the type can't name one. */
export type Columns<T extends object> = ColumnDef<Features, T, any>[]

/**
 * Makes a table's columns. The search covers the columns with `enableGlobalFilter: true`.
 * A blank value should be `undefined`: those rows go last, whichever way the column is sorted.
 */
export const tableColumns = <T extends object>() => createColumnHelper<Features, T>()

export type TableFilter<T> = {
  /** What it filters by, for screen readers. */
  label: string
  defaultValue: string
  options: { value: string; label: string; matches: (row: T) => boolean }[]
}

type Props<T> = {
  /** What a row is: "deal" and "deals". */
  noun: { one: string; many: string }
  /** Every row, or undefined while they load. */
  rows: T[] | undefined
  /** Loading the rows failed. */
  failed?: boolean
  columns: Columns<T & object>
  defaultSort: Sort
  filter?: TableFilter<T>
  /** The record's name, for the names of its row's buttons. */
  nameOf: (row: T) => string
  onEdit: (row: T) => void
  onDelete: (row: T) => void
  /** The button an empty table offers. */
  newButton: ReactNode
}

const NO_ROWS: never[] = []

/** The Organizations, Contacts and Deals tables (TBL). */
export function DataTable<T extends { id: number }>({
  noun,
  rows,
  failed = false,
  columns,
  defaultSort,
  filter,
  nameOf,
  onEdit,
  onDelete,
  newButton,
}: Props<T>) {
  const address = useTableAddress({
    sortable: columns.flatMap((column) => column.id ?? ('accessorKey' in column ? String(column.accessorKey) : [])),
    defaultSort,
    filters: filter?.options.map((option) => option.value),
    defaultFilter: filter?.defaultValue,
  })
  const { search, sort, page } = address

  const filteredRows = useMemo(() => {
    const option = filter?.options.find(({ value }) => value === address.filter)
    return (option ? rows?.filter(option.matches) : rows) ?? NO_ROWS
  }, [rows, filter, address.filter])

  const sorting: SortingState = useMemo(() => [{ id: sort.id, desc: sort.desc }], [sort.id, sort.desc])
  const table = useTable({
    features,
    columns,
    data: filteredRows,
    getRowId: (row) => String(row.id),
    state: {
      sorting,
      globalFilter: search.trim(),
      pagination: { pageIndex: page - 1, pageSize: PAGE_SIZE },
    },
    // Searched only when the column says so.
    defaultColumn: { sortUndefined: 'last', enableGlobalFilter: false },
    enableMultiSort: false,
    enableSortingRemoval: false,
    sortDescFirst: false,
    autoResetPageIndex: false,
    globalFilterFn: 'includesString',
    // Without this, a column is left out of the search when its first row happens to be blank.
    getColumnCanGlobalFilter: () => true,
    onSortingChange: (updater) => {
      const [next] = functionalUpdate(updater, sorting)
      if (next) address.setSort(next)
    },
  })

  const total = table.getPrePaginatedRowModel().rows.length
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const visible = table.getRowModel().rows
  const loaded = rows !== undefined

  // A page that no longer exists, after a delete or in an old address, shows the last one instead.
  const { setPage } = address
  useEffect(() => {
    if (loaded && page > pageCount) setPage(pageCount)
  })

  const panel = useRef<HTMLElement>(null)
  const searchId = useId()

  function goTo(next: number) {
    setPage(next)
    panel.current?.scrollIntoView({ block: 'start' })
  }

  if (failed && !loaded) {
    return (
      <section className="rounded-panel bg-panel shadow-soft">
        <EmptyState>{`Couldn't load the ${noun.many}.`}</EmptyState>
      </section>
    )
  }
  if (loaded && rows.length === 0) {
    return (
      <section className="rounded-panel bg-panel shadow-soft">
        <EmptyState action={newButton}>{`No ${noun.many} yet.`}</EmptyState>
      </section>
    )
  }

  return (
    <section ref={panel} className="rounded-panel bg-panel p-6 pt-5 shadow-soft">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pb-3">
        {filter && (
          <FilterChips
            label={filter.label}
            chips={filter.options.map(({ value, label, matches }) => ({
              value,
              label,
              count: rows?.filter(matches).length,
            }))}
            value={address.filter}
            onChange={address.setFilter}
          />
        )}
        <p role="status" className="text-[13px] text-muted-ink">
          {loaded && (
            <>
              <span className="num">{formatNumber(total)}</span> {total === 1 ? noun.one : noun.many}
            </>
          )}
        </p>
        <div className="relative ml-auto w-72">
          <label htmlFor={searchId} className="sr-only">
            Search {noun.many}
          </label>
          <SearchIcon aria-hidden className="pointer-events-none absolute top-3 left-3 size-4 text-muted-ink" />
          <Input
            id={searchId}
            type="search"
            className="pl-9"
            placeholder={`Search ${noun.many}`}
            value={search}
            onChange={(event) => address.setSearch(event.target.value)}
          />
        </div>
      </div>

      {/* A little wider than the text above it, so a row's hover color has room beside its text. */}
      <table className="-mx-2 w-[calc(100%+1rem)] border-collapse" aria-label={noun.many} aria-busy={!loaded}>
        <thead>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => {
                const sorted = header.column.getIsSorted()
                const right = header.column.columnDef.meta?.align === 'right'
                const SortIcon = sorted === 'desc' ? ArrowDownIcon : ArrowUpIcon
                return (
                  <th
                    key={header.id}
                    scope="col"
                    aria-sort={sorted ? (sorted === 'desc' ? 'descending' : 'ascending') : 'none'}
                    className={cn(headCell, right && 'text-right')}
                  >
                    <button
                      type="button"
                      onClick={header.column.getToggleSortingHandler()}
                      className={cn(
                        'group inline-flex items-center gap-1 rounded-sm py-1 text-left font-medium hover:text-ink',
                        right && 'flex-row-reverse text-right',
                        sorted && 'text-ink',
                      )}
                    >
                      <table.FlexRender header={header} />
                      <SortIcon
                        aria-hidden
                        className={cn('size-3.5 shrink-0', !sorted && 'invisible group-hover:visible')}
                      />
                    </button>
                  </th>
                )
              })}
              <th scope="col" className={cn(headCell, 'w-20')}>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          ))}
        </thead>
        <tbody>
          {!loaded && <LoadingRows columns={columns.length + 1} />}
          {visible.map((row) => {
            const name = nameOf(row.original)
            return (
              // The page color, not Lane: links and late dates on Lane fall below AA (4.36:1 and 4.30:1).
              <tr key={row.id} className="transition-colors hover:bg-page">
                {row.getAllCells().map((cell, index) => {
                  const Cell = index === 0 ? 'th' : 'td'
                  const meta = cell.column.columnDef.meta
                  return (
                    <Cell
                      key={cell.id}
                      scope={index === 0 ? 'row' : undefined}
                      className={cn(
                        bodyCell,
                        'text-left font-normal wrap-anywhere',
                        meta?.align === 'right' && 'text-right whitespace-nowrap',
                        meta?.className,
                      )}
                    >
                      <table.FlexRender cell={cell} />
                    </Cell>
                  )
                })}
                <td className={cn(bodyCell, 'py-1.5 text-right whitespace-nowrap')}>
                  <IconButton icon={PencilIcon} name={`Edit ${name}`} tooltip="Edit" onClick={() => onEdit(row.original)} />
                  <IconButton
                    icon={Trash2Icon}
                    name={`Delete ${name}`}
                    tooltip="Delete"
                    onClick={() => onDelete(row.original)}
                  />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>

      {loaded && total === 0 && (
        <EmptyState>
          {search.trim() ? `No ${noun.many} match "${search.trim()}".` : `No ${noun.many} match this filter.`}
        </EmptyState>
      )}

      {total > 0 && (
        <nav aria-label={`Pages of ${noun.many}`} className="flex items-center justify-end gap-2 pt-4">
          <p className="num mr-2 text-[13px] text-muted-ink">
            {formatNumber((page - 1) * PAGE_SIZE + 1)}–{formatNumber(Math.min(page * PAGE_SIZE, total))} of{' '}
            {formatNumber(total)}
          </p>
          <PageButton disabled={page <= 1} onClick={() => goTo(page - 1)}>
            Previous
          </PageButton>
          <PageButton disabled={page >= pageCount} onClick={() => goTo(page + 1)}>
            Next
          </PageButton>
        </nav>
      )}
    </section>
  )
}

const headCell =
  'sticky top-0 z-10 bg-panel px-2 after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-divider pt-3 pb-2 text-left align-bottom text-xs font-medium text-muted-ink first:pl-2 last:pr-2 xl:px-3'
const bodyCell = 'border-b border-divider px-2 py-2.5 align-middle first:pl-2 last:pr-2 xl:px-3'

/** Stays focusable when it's off, so the focus isn't lost on reaching the last page. */
function PageButton({ disabled, onClick, children }: { disabled: boolean; onClick: () => void; children: string }) {
  return (
    <Button variant="secondary" size="sm" aria-disabled={disabled} onClick={disabled ? undefined : onClick}>
      {children}
    </Button>
  )
}

function LoadingRows({ columns }: { columns: number }) {
  return Array.from({ length: 8 }, (_, row) => (
    <tr key={row}>
      {Array.from({ length: columns }, (_, column) => (
        <td key={column} className={bodyCell}>
          <Skeleton className="h-5" />
        </td>
      ))}
    </tr>
  ))
}
