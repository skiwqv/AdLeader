<script setup lang="ts">
import { LogOut, Moon, Search, Sun } from '@lucide/vue'
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useSignOut } from '@/features/auth/useSignOut'
import { ROLE_LABELS } from '@/shared/lib/labels'
import AppAvatar from '@/shared/ui/AppAvatar.vue'
import AppLogo from '@/shared/ui/AppLogo.vue'
import { vTip } from '@/shared/ui/tooltip'
import { useAuthStore } from '@/stores/auth'
import { useSettingsStore } from '@/stores/settings'
import { NAVIGATION } from './navigation'

const emit = defineEmits<{ search: [] }>()

const route = useRoute()
const auth = useAuthStore()
const settings = useSettingsStore()
const signOut = useSignOut()

const isRail = computed(() => settings.isSidebarCollapsed)
const current = computed(() => NAVIGATION.findIndex(({ path }) => route.path.startsWith(path)))
const role = computed(() => ROLE_LABELS[auth.user?.role ?? 'viewer'])
const themeAction = computed(() => (settings.isDark ? 'Light theme' : 'Dark theme'))

/** Labels move to tooltips when only icons are left. */
const railTip = (text: string) => isRail.value && text
</script>

<template>
  <aside class="sidebar navy bg-panel" :class="{ 'is-rail': isRail }">
    <RouterLink
      :to="{ name: 'dashboard' }"
      aria-label="AdLedger, go to dashboard"
      class="flex items-center gap-[11px] px-1.5 pt-0.5 pb-1.5 font-display text-[19px] leading-none font-semibold max-md:hidden"
    >
      <AppLogo /><span class="label">AdLedger</span>
    </RouterLink>

    <button
      v-tip="railTip('Search, Ctrl K')"
      type="button"
      aria-label="Search"
      class="item bg-hover shadow-ring"
      @click="emit('search')"
    >
      <Search /><span class="label">Search</span>
      <kbd class="label font-sans text-xs font-medium">Ctrl K</kbd>
    </button>

    <nav aria-label="Sections" class="relative grid gap-0.5">
      <i
        v-if="current >= 0"
        class="absolute inset-x-0 top-0 h-10 rounded-control bg-brand transition-transform duration-300 ease-out-soft max-md:hidden"
        :style="{ transform: `translateY(${current * 42}px)` }"
      />
      <RouterLink
        v-for="(item, i) in NAVIGATION"
        :key="item.route"
        v-tip="railTip(item.name)"
        :to="{ name: item.route }"
        :aria-label="item.name"
        :aria-current="i === current ? 'page' : undefined"
        class="item relative"
      >
        <component :is="item.icon" /><span class="label">{{ item.name }}</span>
      </RouterLink>
    </nav>

    <div class="mt-auto grid gap-0.5 max-md:hidden">
      <button
        v-tip="railTip(themeAction)"
        type="button"
        class="item"
        :aria-label="themeAction"
        @click="settings.toggleTheme"
      >
        <component :is="settings.isDark ? Sun : Moon" /><span class="label">{{ themeAction }}</span>
      </button>
      <button
        v-tip="railTip('Sign out')"
        type="button"
        class="item h-[50px] px-2 leading-tight text-ink"
        aria-label="Sign out"
        @click="signOut"
      >
        <AppAvatar :name="role.name" class="size-7" />
        <span class="label">
          {{ role.name }}
          <small class="block text-[13px] font-normal text-ink-2">{{ role.hint }}</small>
        </span>
        <LogOut class="label" />
      </button>
    </div>
  </aside>
</template>

<style scoped>
@reference '../styles/main.css';

.sidebar {
  @apply flex flex-col gap-3.5 overflow-hidden px-3 pt-[18px] pb-3.5;
}
.item {
  @apply flex h-10 w-full items-center gap-3 rounded-control px-[13px] text-left font-medium whitespace-nowrap text-ink-2 transition-colors hover:bg-track hover:text-ink;
}
.item > :deep(svg) {
  @apply size-[18px] shrink-0;
}
.item > span {
  flex: 1;
}
.item.text-ink {
  color: var(--ink);
}
nav .item:hover {
  background: none;
}
nav .item[aria-current] {
  color: var(--brand-ink);
  font-weight: 600;
}
.label {
  transition: opacity 0.18s;
}
.is-rail .label {
  opacity: 0;
  pointer-events: none;
}

/* on phones the sections become a bottom bar; theme and sign-out stay in Settings */
@media (width < 47.5rem) {
  .sidebar {
    order: 1;
    padding: 6px 10px;
  }
  .sidebar > .item {
    display: none;
  }
  nav {
    display: flex;
    justify-content: space-around;
  }
  nav .item {
    width: 48px;
    justify-content: center;
    padding: 0;
  }
  nav .item .label {
    display: none;
  }
  nav .item[aria-current] {
    background: var(--brand);
  }
}
</style>
