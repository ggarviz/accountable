import { useEffect } from 'react'

/** Names the browser's tab after the page: "Pipeline – Accountable". */
export function usePageTitle(title: string): void {
  useEffect(() => {
    document.title = `${title} – Accountable`
  }, [title])
}
