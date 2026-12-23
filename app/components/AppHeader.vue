<script setup lang="ts">
const { user, isAdmin } = useAuth()
const hasBackend = useHasBackend()
const route = useRoute()

const links = computed(() => [
  { label: 'Find a home', to: '/rent' },
  { label: 'Saved', to: '/saved' },
  { label: 'My listings', to: '/dashboard' },
  ...(isAdmin.value ? [{ label: 'Admin', to: '/admin' }] : [])
])
</script>

<template>
  <header class="sticky top-0 z-30 border-b border-stone-200/80 bg-white/90 backdrop-blur dark:border-stone-800 dark:bg-stone-950/90">
    <div class="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4">
      <KirayaLogo />

      <nav class="hidden items-center gap-1 md:flex">
        <NuxtLink
          v-for="l in links"
          :key="l.to"
          :to="l.to"
          class="whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium transition hover:bg-stone-100 lg:px-3 dark:hover:bg-stone-800"
          :class="route.path.startsWith(l.to) ? 'text-primary' : 'text-stone-600 dark:text-stone-300'"
        >
          {{ l.label }}
        </NuxtLink>
      </nav>

      <!-- Full "Post property free" only on wide screens; a short "Post" below that so nothing wraps on tablets -->
      <div class="flex shrink-0 items-center gap-2">
        <UButton to="/post" color="neutral" icon="i-lucide-plus" class="hidden whitespace-nowrap lg:inline-flex">
          Post property free
        </UButton>
        <UButton to="/post" color="neutral" icon="i-lucide-plus" class="whitespace-nowrap lg:hidden" size="sm">
          Post
        </UButton>
        <template v-if="user">
          <UButton to="/profile" color="neutral" variant="ghost" icon="i-lucide-circle-user-round" class="hidden max-w-36 md:inline-flex" aria-label="My profile">
            <span class="truncate">{{ user.name.split(' ')[0] }}</span>
          </UButton>
        </template>
        <template v-else>
          <UButton to="/login" color="neutral" variant="ghost" class="hidden whitespace-nowrap md:inline-flex">
            Log in
          </UButton>
          <UButton v-if="hasBackend" to="/signup" color="neutral" variant="outline" class="hidden whitespace-nowrap md:inline-flex">
            Sign up
          </UButton>
        </template>
      </div>
    </div>
  </header>
</template>
