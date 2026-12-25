import { createRouter, createWebHistory, type RouteRecordRaw, type Router } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

declare module 'vue-router' {
  interface RouteMeta {
    isPublic?: boolean
    /** only for people who can change data */
    isAdminOnly?: boolean
  }
}

const adminOnly = { isAdminOnly: true }

export const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/features/auth/LoginPage.vue'),
    meta: { isPublic: true },
  },
  {
    path: '/',
    component: () => import('./layout/AppShell.vue'),
    redirect: { name: 'dashboard' },
    children: [
      {
        path: 'dashboard',
        name: 'dashboard',
        component: () => import('@/features/dashboard/DashboardPage.vue'),
      },
      {
        path: 'transactions',
        name: 'transactions',
        component: () => import('@/features/transactions/TransactionsPage.vue'),
      },
      {
        path: 'campaigns',
        name: 'campaigns',
        component: () => import('@/features/campaigns/CampaignsPage.vue'),
        // forms open over their page and have an address, so the guard covers them too
        children: [
          {
            path: 'new',
            name: 'campaign-new',
            component: () => import('@/features/campaigns/CampaignCreate.vue'),
            meta: adminOnly,
          },
        ],
      },
      {
        path: 'campaigns/:id',
        name: 'campaign',
        component: () => import('@/features/campaigns/CampaignPage.vue'),
        props: true,
        children: [
          {
            path: 'edit',
            name: 'campaign-edit',
            component: () => import('@/features/campaigns/CampaignEdit.vue'),
            props: true,
            meta: adminOnly,
          },
        ],
      },
      {
        path: 'clients',
        name: 'clients',
        component: () => import('@/features/clients/ClientsPage.vue'),
        children: [
          {
            path: 'new',
            name: 'client-new',
            component: () => import('@/features/clients/ClientCreate.vue'),
            meta: adminOnly,
          },
        ],
      },
      {
        path: 'clients/:id',
        name: 'client',
        component: () => import('@/features/clients/ClientPage.vue'),
        props: true,
        children: [
          {
            path: 'edit',
            name: 'client-edit',
            component: () => import('@/features/clients/ClientEdit.vue'),
            props: true,
            meta: adminOnly,
          },
          {
            path: 'new-campaign',
            name: 'client-campaign-new',
            component: () => import('@/features/campaigns/CampaignCreate.vue'),
            props: (route) => ({ clientId: String(route.params.id) }),
            meta: adminOnly,
          },
        ],
      },
      {
        path: 'settings',
        name: 'settings',
        component: () => import('@/features/settings/SettingsPage.vue'),
      },
    ],
  },
  { path: '/:path(.*)*', redirect: { name: 'dashboard' } },
]

export function installGuards(router: Router) {
  router.beforeEach(async (to) => {
    const auth = useAuthStore()
    await auth.restore()
    if (!auth.user && !to.meta.isPublic) {
      const redirect = to.fullPath === '/dashboard' ? undefined : to.fullPath
      return { name: 'login', query: { redirect } }
    }
    if (auth.user && to.name === 'login') return { name: 'dashboard' }
    // the parent record is the page under the form
    if (to.meta.isAdminOnly && !auth.canEdit) {
      return { name: to.matched.at(-2)?.name, params: to.params }
    }
    return true
  })
  return router
}

export const router = installGuards(createRouter({ history: createWebHistory(), routes }))
