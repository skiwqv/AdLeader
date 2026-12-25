import {
  ArrowLeftRight,
  Building2,
  LayoutDashboard,
  Megaphone,
  SlidersHorizontal,
} from '@lucide/vue'

export const NAVIGATION = [
  { route: 'dashboard', path: '/dashboard', name: 'Dashboard', icon: LayoutDashboard },
  { route: 'transactions', path: '/transactions', name: 'Transactions', icon: ArrowLeftRight },
  { route: 'campaigns', path: '/campaigns', name: 'Campaigns', icon: Megaphone },
  { route: 'clients', path: '/clients', name: 'Clients', icon: Building2 },
  { route: 'settings', path: '/settings', name: 'Settings', icon: SlidersHorizontal },
] as const
