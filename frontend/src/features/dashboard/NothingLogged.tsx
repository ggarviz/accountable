import { Link } from 'react-router'

import { EmptyState } from '@/components/EmptyState'
import { Button } from '@/components/ui/button'

/** An empty panel of activities or follow-ups, with the way to where they're logged (5.5). */
export function NothingLogged({ children }: { children: string }) {
  return (
    <EmptyState
      action={
        <Button variant="secondary" className="bg-page hover:bg-lane" asChild>
          <Link to="/contacts">Go to contacts</Link>
        </Button>
      }
    >
      {children}
    </EmptyState>
  )
}
