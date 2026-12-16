import { Link } from 'react-router'

import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'

export function NotFound() {
  return (
    <>
      <PageHeader title="Page not found" />
      <section className="rounded-panel bg-panel shadow-soft">
        <EmptyState
          action={
            <Button asChild>
              <Link to="/">Go to the dashboard</Link>
            </Button>
          }
        >
          There's no page at this address.
        </EmptyState>
      </section>
    </>
  )
}
