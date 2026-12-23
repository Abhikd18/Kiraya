<script setup lang="ts">
import type { HomeAlert } from '~/composables/useAlerts'

// /alerts = manage your alerts; /alerts?unsubscribe=<token> = the "Stop this alert" link in an email (no login needed)
useSeoMeta({ title: 'Home alerts | Kiraya', robots: 'noindex' })

const route = useRoute()
const router = useRouter()
const { user, ready, init } = useAuth()
const alerts = useAlerts()
const toast = useToast()

const items = ref<HomeAlert[]>([])
const loading = ref(true)
const stopped = ref<'yes' | 'gone' | null>(null)

async function load() {
  loading.value = true
  try {
    items.value = await alerts.list()
  } catch (e) {
    toast.add({ title: 'Could not load your alerts', description: (e as Error).message, color: 'error' })
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  const token = typeof route.query.unsubscribe === 'string' ? route.query.unsubscribe : ''
  if (token) {
    try {
      stopped.value = (await alerts.unsubscribe(token)) ? 'yes' : 'gone'
    } catch (e) {
      toast.add({ title: 'Could not stop the alert', description: (e as Error).message, color: 'error' })
    }
    router.replace({ query: {} })
  }
  await init()
  await load()
})
watch(() => user.value?.id, (now, before) => {
  if (ready.value && now !== before) load()
})

async function removeAlert(a: HomeAlert) {
  try {
    await alerts.remove(a.id)
    items.value = items.value.filter(x => x.id !== a.id)
    toast.add({ title: 'Alert removed', color: 'success' })
  } catch (e) {
    toast.add({ title: 'Could not remove the alert', description: (e as Error).message, color: 'error' })
  }
}

const searchLink = (a: HomeAlert) => ({
  path: '/rent',
  query: { ...(a.city ? { city: a.city } : {}), ...(a.type ? { type: a.type } : {}), ...(a.maxRent ? { max: String(a.maxRent) } : {}) }
})
</script>

<template>
  <div class="mx-auto max-w-3xl px-4 py-8">
    <h1 class="mb-1 text-2xl font-bold">Home alerts</h1>
    <p class="mb-6 text-stone-500">We email you when a home matching your alert is posted. You can have up to 10 alerts.</p>

    <div v-if="stopped" class="mb-6 flex gap-2 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
      <UIcon name="i-lucide-bell-off" class="mt-0.5 size-4 shrink-0" />
      <span>{{ stopped === 'yes' ? 'Done, that alert is stopped. You won\'t get emails for it any more.' : 'That alert was already stopped.' }}</span>
    </div>

    <div v-if="!alerts.available" class="rounded-2xl border border-dashed border-stone-300 p-10 text-center text-stone-500 dark:border-stone-700">
      Alerts work once Supabase is connected (demo mode has no email).
    </div>

    <div v-else-if="!ready || loading" class="space-y-3">
      <div v-for="i in 2" :key="i" class="h-20 animate-pulse rounded-2xl bg-stone-200 dark:bg-stone-800" />
    </div>

    <div v-else-if="!user" class="rounded-2xl border border-dashed border-stone-300 p-10 text-center dark:border-stone-700">
      <UIcon name="i-lucide-bell" class="mx-auto mb-3 size-10 text-stone-400" />
      <p class="mb-4 text-stone-600 dark:text-stone-300">Log in to see and manage your alerts.</p>
      <UButton :to="{ path: '/login', query: { next: '/alerts' } }">Log in</UButton>
    </div>

    <ul v-else-if="items.length" class="space-y-3">
      <li
        v-for="a in items"
        :key="a.id"
        class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900"
      >
        <div class="min-w-0">
          <p class="font-semibold">{{ alertLabel(a) }}</p>
          <p class="text-xs text-stone-500">Since {{ new Date(a.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) }}</p>
        </div>
        <div class="flex gap-2">
          <UButton size="sm" color="neutral" variant="outline" icon="i-lucide-search" :to="searchLink(a)">See homes</UButton>
          <UButton size="sm" color="error" variant="ghost" icon="i-lucide-trash-2" @click="removeAlert(a)">Remove</UButton>
        </div>
      </li>
    </ul>

    <div v-else class="rounded-2xl border border-dashed border-stone-300 p-10 text-center dark:border-stone-700">
      <UIcon name="i-lucide-bell" class="mx-auto mb-3 size-10 text-stone-400" />
      <p class="font-semibold">No alerts yet</p>
      <p class="mb-4 text-sm text-stone-500">Search for a city or type of home, then tap "Alert me" to get an email when a new one is posted.</p>
      <UButton to="/rent">Start searching</UButton>
    </div>
  </div>
</template>
