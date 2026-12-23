import type { ComponentType } from 'react'
import { createBrowserRouter } from 'react-router'
import { RequireAuth, RequirePermission } from './auth/guards'
import { CrudFormPage, CrudPage, type CrudConfig } from './components/CrudPage'
import { AppShell } from './layout/AppShell'
import { modules } from './modules'
import { AuditLogPage } from './pages/AuditLog'
import { Callback, SignedOut } from './pages/auth'
import { Home } from './pages/Home'
import { NotFound } from './pages/errors'
import { ProfilePage } from './pages/Profile'
import { SettingsPage } from './pages/Settings'
import { settings } from './settingsConfig'
import { Showcase } from './showcase'

/** Modules that need more than the plain page; everything else renders CrudPage directly. */
const pages: Record<string, ComponentType<{ config: CrudConfig }>> = {}

export const router = createBrowserRouter([
  // Public: the OAuth redirect target, the post-logout page and the theme showcase.
  { path: '/auth/callback', element: <Callback /> },
  { path: '/signed-out', element: <SignedOut /> },
  { path: '/showcase', element: <Showcase /> },

  // Everything else needs a session; each page also needs its permission (403 otherwise).
  {
    element: (
      <RequireAuth>
        <AppShell />
      </RequireAuth>
    ),
    children: [
      {
        index: true,
        element: <Home />,
      },
      ...modules.flatMap((config) => {
        const Page = pages[config.key] ?? CrudPage
        const path = config.path.slice(1)
        const list = {
          path,
          element: (
            <RequirePermission permission={`${config.key}.view`}>
              <Page config={config} />
            </RequirePermission>
          ),
        }
        // Lists without a form need no generated form pages.
        if (config.fields.length === 0) return [list]

        const form = (suffix: string, permission: string) => ({
          path: `${path}/${suffix}`,
          element: (
            <RequirePermission permission={permission}>
              <CrudFormPage key={`${config.path}/${suffix}`} config={config} />
            </RequirePermission>
          ),
        })

        return [list, ...(config.canCreate === false ? [] : [form('new', `${config.key}.create`)]), form(':id/edit', `${config.key}.update`)]
      }),
      {
        path: settings.path.slice(1),
        element: (
          <RequirePermission permission={`${settings.key}.view`}>
            <SettingsPage config={settings} />
          </RequirePermission>
        ),
      },
      {
        path: 'audit-log',
        element: (
          <RequirePermission permission="audit.view">
            <AuditLogPage />
          </RequirePermission>
        ),
      },
      // Own profile: any signed-in user, no permission.
      { path: 'profile', element: <ProfilePage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
])
