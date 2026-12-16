import { useEffect, type ReactNode } from 'react'
import { Outlet, useLocation, useNavigationType } from 'react-router'

import { ServerBanner } from '@/components/ServerBanner'
import { TopBar, type Section } from '@/components/TopBar'

/** The frame of every page: the skip link, the top bar and the main area. */
export function Layout({ sections, action }: { sections: Section[]; action: ReactNode }) {
  const { pathname } = useLocation()
  const navigation = useNavigationType()

  // A new page starts at its top. Going back leaves the place to the browser.
  useEffect(() => {
    if (navigation !== 'POP') window.scrollTo(0, 0)
  }, [pathname, navigation])

  return (
    <>
      <a
        href="#main"
        className="fixed top-3 left-3 z-50 -translate-y-20 rounded-control bg-ink px-4 py-2.5 font-medium text-white focus:translate-y-0"
      >
        Skip to content
      </a>
      <TopBar sections={sections} action={action} />
      <ServerBanner />
      <main id="main" tabIndex={-1} className="px-8 pt-6 pb-10 outline-none">
        <Outlet />
      </main>
    </>
  )
}
