import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BriefcaseIcon, Building2Icon, KanbanIcon, LayoutDashboardIcon, UsersIcon } from 'lucide-react'
import { BrowserRouter, Route, Routes } from 'react-router'
import { Toaster } from 'sonner'

import { Layout } from '@/components/Layout'
import { NotFound } from '@/components/NotFound'
import type { Section } from '@/components/TopBar'
import { TooltipProvider } from '@/components/ui/tooltip'
import { ContactsPage } from '@/features/contacts/ContactsPage'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { DealsPage } from '@/features/deals/DealsPage'
import { NewDealButton } from '@/features/deals/NewDealButton'
import { OrganizationsPage } from '@/features/organizations/OrganizationsPage'
import { PipelinePage } from '@/features/pipeline/PipelinePage'

const queryClient = new QueryClient({
  defaultOptions: {
    // The server is on this computer, so calls go ahead with no internet connection (RUN-5), and a
    // call that fails shows at once. ServerBanner loads the data again when the server is back.
    queries: { networkMode: 'always', retry: false },
    mutations: { networkMode: 'always' },
  },
})

const SECTIONS: Section[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboardIcon },
  { to: '/organizations', label: 'Organizations', icon: Building2Icon },
  { to: '/contacts', label: 'Contacts', icon: UsersIcon },
  { to: '/deals', label: 'Deals', icon: BriefcaseIcon },
  { to: '/pipeline', label: 'Pipeline', icon: KanbanIcon },
]

/** The pages of spec 4.4, each from its own area. This is the only file that lists the areas. */
export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={400}>
        {/* Transitions off: the tables' search boxes show the address, and must keep up with typing. */}
        <BrowserRouter useTransitions={false}>
          <Routes>
            <Route element={<Layout sections={SECTIONS} action={<NewDealButton />} />}>
              <Route index element={<DashboardPage />} />
              <Route path="organizations" element={<OrganizationsPage />} />
              <Route path="contacts" element={<ContactsPage />} />
              <Route path="deals" element={<DealsPage />} />
              <Route path="pipeline" element={<PipelinePage />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </BrowserRouter>
        <Toaster
          position="bottom-right"
          toastOptions={{
            unstyled: true,
            classNames: {
              toast:
                'flex w-(--width) items-center gap-2.5 rounded-card bg-ink px-4 py-3 text-sm font-medium text-white shadow-float',
              icon: 'text-sea',
            },
          }}
        />
      </TooltipProvider>
    </QueryClientProvider>
  )
}
