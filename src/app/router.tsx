import { lazy, Suspense, type ComponentType, type ReactNode } from 'react'
import { createBrowserRouter, type RouteObject } from 'react-router'
import { SiteShell } from '@/components/layout/SiteShell'
import { LandingPage } from '@/features/landing/LandingPage'
import { NotFoundPage } from './NotFoundPage'
import { RouteFallback } from './RouteFallback'

function lazyPage(loader: () => Promise<{ default: ComponentType }>): ReactNode {
  const Page = lazy(loader)

  return (
    <Suspense fallback={<RouteFallback />}>
      <Page />
    </Suspense>
  )
}

export const routes: RouteObject[] = [
  {
    element: <SiteShell />,
    children: [
      { index: true, element: <LandingPage /> },
      {
        path: 'create',
        element: lazyPage(() =>
          import('@/features/invoices/CreateInvoicePage').then((module) => ({
            default: module.CreateInvoicePage,
          })),
        ),
      },
      {
        path: 'dashboard',
        element: lazyPage(() =>
          import('@/features/dashboard/DashboardPage').then((module) => ({
            default: module.DashboardPage,
          })),
        ),
      },
      {
        path: 'invoices/:invoiceId',
        element: lazyPage(() =>
          import('@/features/invoices/InvoiceDetailPage').then((module) => ({
            default: module.InvoiceDetailPage,
          })),
        ),
      },
      {
        path: 'invoices/:invoiceId/edit',
        element: lazyPage(() =>
          import('@/features/invoices/EditInvoicePage').then((module) => ({
            default: module.EditInvoicePage,
          })),
        ),
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

export const router = createBrowserRouter(routes)
