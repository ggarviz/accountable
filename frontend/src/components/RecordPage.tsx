import type { ReactNode } from 'react'
import { PencilIcon, Trash2Icon } from 'lucide-react'
import { Link } from 'react-router'

import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { NotFoundError } from '@/lib/api'
import { formatNumber } from '@/lib/format'

type Props = {
  /** The record's name. */
  title: string
  badge?: ReactNode
  onEdit: () => void
  onDelete: () => void
  /** Across the page, above the two panels. */
  top?: ReactNode
  /** The left panel: the record's details and linked records, each part a RecordSection. */
  details: ReactNode
  /** The right panel: the timeline. */
  children: ReactNode
}

const panelClass = 'divide-y divide-divider rounded-panel bg-panel px-6 shadow-soft'

/** The page of one record (5.4): its name, Edit and Delete, its details on the left and its timeline on the right. */
export function RecordPage({ title, badge, onEdit, onDelete, top, details, children }: Props) {
  return (
    <>
      <PageHeader
        title={title}
        badge={badge}
        actions={
          <>
            <Button variant="secondary" onClick={onEdit}>
              <PencilIcon />
              Edit
            </Button>
            {/* The page color when pointed at, not Lane: this red on Lane falls below AA (4.30:1). */}
            <Button variant="secondary" className="text-raspberry-ink hover:bg-page" onClick={onDelete}>
              <Trash2Icon />
              Delete
            </Button>
          </>
        }
      />
      {top && <div className="mb-5">{top}</div>}
      <div className="grid grid-cols-12 items-start gap-5">
        <div className={`col-span-4 ${panelClass}`}>{details}</div>
        <div className={`col-span-8 ${panelClass}`}>{children}</div>
      </div>
    </>
  )
}

/** One part of a record page's panel, under its own heading, with the number of things in it. */
export function RecordSection({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
  return (
    <section aria-label={title} className="py-6">
      <h2 className="mb-4 flex items-baseline gap-2 text-base/6 font-semibold">
        {title}
        {count !== undefined && <span className="num text-xs font-medium text-muted-ink">{formatNumber(count)}</span>}
      </h2>
      {children}
    </section>
  )
}

type NoRecordProps = {
  /** What it is: "deal". */
  noun: string
  /** The address of its table. */
  table: string
  /** Why there's none. Null while it loads. */
  error: Error | null
}

/** In place of a record's page while it loads, when it doesn't exist, or when it couldn't be loaded. */
export function NoRecord({ noun, table, error }: NoRecordProps) {
  if (error === null) return <LoadingRecord />
  const missing = error instanceof NotFoundError
  const kind = noun[0].toUpperCase() + noun.slice(1)
  return (
    <>
      <PageHeader title={missing ? `${kind} not found` : `Couldn't load the ${noun}`} />
      <div className="rounded-panel bg-panel shadow-soft">
        <EmptyState
          action={
            <Button asChild>
              <Link to={table}>Go to {noun}s</Link>
            </Button>
          }
        >
          {missing ? `This ${noun} doesn't exist. It may have been deleted.` : 'Try again in a moment.'}
        </EmptyState>
      </div>
    </>
  )
}

function LoadingRecord() {
  return (
    <div role="status" aria-label="Loading">
      <Skeleton className="mb-5 h-10 w-80 bg-panel" />
      <div className="grid grid-cols-12 items-start gap-5">
        <Skeleton className="col-span-4 h-96 rounded-panel bg-panel" />
        <Skeleton className="col-span-8 h-96 rounded-panel bg-panel" />
      </div>
    </div>
  )
}
