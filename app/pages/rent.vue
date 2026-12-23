<script setup lang="ts">
import type { City, Furnishing, Listing, ListingFilters, PropertyType, TenantPreference } from '#shared/types/listing'

const route = useRoute()
const router = useRouter()
const { search, isDemo } = useListings()
const { user, init } = useAuth()
const alerts = useAlerts()
const toast = useToast()
const siteUrl = String(useRuntimeConfig().public.siteUrl || '').replace(/\/$/, '')

const num = (v: unknown) => (v ? Number(v) || null : null)
const str = (v: unknown) => (typeof v === 'string' ? v : '')

const filters = reactive<ListingFilters>({
  q: str(route.query.q),
  city: str(route.query.city) as City | '',
  type: str(route.query.type) as PropertyType | '',
  bhk: num(route.query.bhk),
  minRent: num(route.query.min),
  maxRent: num(route.query.max),
  furnishing: str(route.query.furnishing) as Furnishing | '',
  tenant: str(route.query.tenant) as TenantPreference | '',
  ownerOnly: route.query.owner === '1',
  verifiedOnly: route.query.verified === '1',
  sort: (str(route.query.sort) || 'newest') as ListingFilters['sort']
})

const view = ref<'list' | 'map'>('list')
const showFilters = ref(false)

const { data: results, status, refresh } = await useAsyncData<Listing[]>(
  'rent-search',
  () => search({ ...filters }),
  { default: () => [] }
)
// Demo mode: listings posted in this browser live in localStorage, which the server can't read.
// onNuxtReady runs after hydration (a refresh during hydration is ignored).
if (isDemo) onNuxtReady(() => refresh())

// Keep the URL in sync so searches can be shared and bookmarked
let timer: ReturnType<typeof setTimeout> | undefined
watch(filters, () => {
  clearTimeout(timer)
  timer = setTimeout(() => {
    const query: Record<string, string> = {}
    if (filters.q) query.q = filters.q
    if (filters.city) query.city = filters.city
    if (filters.type) query.type = filters.type
    if (filters.bhk) query.bhk = String(filters.bhk)
    if (filters.minRent) query.min = String(filters.minRent)
    if (filters.maxRent) query.max = String(filters.maxRent)
    if (filters.furnishing) query.furnishing = filters.furnishing
    if (filters.tenant) query.tenant = filters.tenant
    if (filters.ownerOnly) query.owner = '1'
    if (filters.verifiedOnly) query.verified = '1'
    if (filters.sort && filters.sort !== 'newest') query.sort = filters.sort
    router.replace({ query })
    refresh()
  }, 300)
}, { deep: true })

function reset() {
  Object.assign(filters, { q: '', city: '', type: '', bhk: null, minRent: null, maxRent: null, furnishing: '', tenant: '', ownerOnly: false, verifiedOnly: false, sort: 'newest' })
}

const heading = computed(() => {
  const what = filters.type ? typeLabel(filters.type as PropertyType) + 's' : 'Flats, PGs & rooms'
  const where = filters.city || 'Chandigarh Tricity'
  return `${what} for rent in ${where}`
})

// A short guide on each city page, so the page is useful (and Google has something to read) even with few listings
const cityInfo = computed(() => (filters.city ? CITY_INFO[filters.city as City] : null))
const seoDescription = () => cityInfo.value
  ? `${cityInfo.value.intro} Contact owners directly, with no brokerage on owner listings.`
  : `Broker-free ${heading.value.toLowerCase()}. Verified owners, fresh listings, no spam.`
useSeoMeta({
  title: () => `${heading.value} | Kiraya`,
  description: seoDescription,
  ogTitle: () => heading.value,
  ogDescription: seoDescription
})
const rentRange = computed(() => {
  if (results.value.length < 2) return null
  const rents = results.value.map(l => l.rent)
  return { min: Math.min(...rents), max: Math.max(...rents) }
})
/** Search text for an area link ("Gharuan (Chandigarh University)" → "Gharuan") */
const areaQuery = (a: string) => a.replace(/\s*\(.*\)$/, '')

// Structured data for Google: breadcrumbs, and the homes on this page
useHead({
  script: () => jsonLdScript({
    '@graph': [
      breadcrumbs(siteUrl, [
        { name: 'Home', path: '/' },
        filters.city ? { name: `Rent in ${filters.city}`, path: cityPath(filters.city as City) } : { name: 'Rent in Chandigarh Tricity', path: '/rent' }
      ]),
      ...(results.value.length
        ? [{
            '@type': 'ItemList',
            'name': heading.value,
            'itemListElement': results.value.slice(0, 30).map((l, i) => ({ '@type': 'ListItem', 'position': i + 1, 'url': `${siteUrl}/property/${l.id}`, 'name': l.title }))
          }]
        : [])
    ]
  })
})

// ---- "Alert me when a home is listed" ----
const alertInput = computed(() => ({ city: filters.city, type: filters.type, maxRent: filters.maxRent }))
const alertBusy = ref(false)
const alertDone = ref(false)
watch(alertInput, () => {
  alertDone.value = false
}, { deep: true })

async function createAlert() {
  await init()
  if (!user.value) {
    // Come back here after logging in and switch the alert on then
    const next = router.resolve({ path: '/rent', query: { ...route.query, alert: '1' } }).fullPath
    await navigateTo({ path: '/login', query: { next } })
    return
  }
  alertBusy.value = true
  try {
    await alerts.create(alertInput.value)
    alertDone.value = true
    toast.add({ title: 'Alert is on', description: `We'll email you when ${alertLabel(alertInput.value).toLowerCase()} is posted. Manage alerts on the Alerts page.`, color: 'success' })
  } catch (e) {
    const msg = (e as Error).message
    if (/already have/i.test(msg)) alertDone.value = true
    toast.add({ title: /already have/i.test(msg) ? 'Alert is already on' : 'Could not set up the alert', description: msg, color: /already have/i.test(msg) ? 'info' : 'error' })
  } finally {
    alertBusy.value = false
  }
}

onMounted(async () => {
  if (route.query.alert !== '1') return
  const { alert: _alert, ...rest } = route.query
  router.replace({ query: rest })
  await init()
  if (user.value) createAlert()
})

const sortItems = [
  { label: 'Newest first', value: 'newest' },
  { label: 'Rent: low to high', value: 'price-asc' },
  { label: 'Rent: high to low', value: 'price-desc' }
]
</script>

<template>
  <div class="mx-auto max-w-7xl px-4 py-6">
    <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold">{{ heading }}</h1>
        <p class="text-sm text-stone-500">
          {{ status === 'pending' ? 'Searching…' : `${results.length} ${results.length === 1 ? 'home' : 'homes'} found` }}
          <UButton
            v-if="alerts.available && results.length"
            size="xs"
            variant="link"
            :icon="alertDone ? 'i-lucide-bell-ring' : 'i-lucide-bell'"
            :loading="alertBusy"
            :disabled="alertDone"
            class="ml-1 align-baseline"
            @click="createAlert"
          >
            {{ alertDone ? 'Alert is on' : 'Alert me about new ones' }}
          </UButton>
        </p>
        <p v-if="cityInfo" class="mt-1 max-w-2xl text-sm text-stone-600 dark:text-stone-400">{{ cityInfo.intro }}</p>
      </div>
      <!-- On phones this row takes the full width and the sort box shrinks to fit -->
      <div class="flex w-full items-center gap-2 sm:w-auto">
        <UButton class="shrink-0 lg:hidden" color="neutral" variant="outline" icon="i-lucide-sliders-horizontal" @click="showFilters = !showFilters">
          Filters
        </UButton>
        <USelect v-model="filters.sort" :items="sortItems" class="min-w-0 flex-1 sm:w-44 sm:flex-none" />
        <div class="flex shrink-0 rounded-lg bg-stone-100 p-1 dark:bg-stone-800">
          <UButton size="sm" :variant="view === 'list' ? 'solid' : 'ghost'" :color="view === 'list' ? 'primary' : 'neutral'" icon="i-lucide-layout-grid" aria-label="List view" @click="view = 'list'" />
          <UButton size="sm" :variant="view === 'map' ? 'solid' : 'ghost'" :color="view === 'map' ? 'primary' : 'neutral'" icon="i-lucide-map" aria-label="Map view" @click="view = 'map'" />
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
      <!-- Filters -->
      <aside :class="showFilters ? 'block' : 'hidden lg:block'">
        <FilterPanel :filters="filters" @reset="reset" />
      </aside>

      <!-- Results -->
      <section>
        <div v-if="view === 'map'" class="h-[70vh] min-h-[420px]">
          <ClientOnly>
            <ListingMap :listings="results" />
          </ClientOnly>
        </div>

        <template v-else>
          <div v-if="status === 'pending' && !results.length" class="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            <div v-for="i in 6" :key="i" class="aspect-[4/5] animate-pulse rounded-2xl bg-stone-200 dark:bg-stone-800" />
          </div>
          <div v-else-if="results.length" class="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            <ListingCard v-for="l in results" :key="l.id" :listing="l" />
          </div>
          <div v-else class="rounded-2xl border border-dashed border-stone-300 p-10 text-center dark:border-stone-700">
            <UIcon name="i-lucide-search-x" class="mx-auto mb-3 size-10 text-stone-400" />
            <p class="font-semibold">No homes match these filters yet</p>
            <p class="mb-4 text-sm text-stone-500">
              <template v-if="alerts.available">Get an email as soon as a matching home is posted, or try a bigger budget or another area.</template>
              <template v-else>Try a bigger budget, another sector, or clear the filters.</template>
            </p>
            <div class="flex flex-wrap justify-center gap-2">
              <UButton
                v-if="alerts.available"
                :icon="alertDone ? 'i-lucide-bell-ring' : 'i-lucide-bell'"
                :loading="alertBusy"
                :disabled="alertDone"
                @click="createAlert"
              >
                {{ alertDone ? 'Alert is on' : 'Alert me when a home is listed' }}
              </UButton>
              <UButton color="neutral" variant="outline" @click="reset">Clear filters</UButton>
            </div>
            <p v-if="alerts.available" class="mt-3 text-xs text-stone-500">
              Alert for: {{ alertLabel(alertInput) }}<template v-if="alertDone"> · <NuxtLink to="/alerts" class="underline">Manage alerts</NuxtLink></template>
            </p>
          </div>
        </template>
      </section>
    </div>

    <!-- City guide -->
    <section v-if="cityInfo" class="mt-10 rounded-2xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
      <h2 class="text-lg font-semibold">Renting in {{ filters.city }}</h2>
      <div class="mt-2 max-w-3xl space-y-2 text-sm text-stone-600 dark:text-stone-400">
        <p v-for="p in cityInfo.about" :key="p">{{ p }}</p>
        <p v-if="rentRange">Rents for the homes listed here right now range from {{ formatRent(rentRange.min) }} to {{ formatRent(rentRange.max) }} a month.</p>
      </div>
      <h3 class="mt-4 text-sm font-semibold">Popular areas in {{ filters.city }}</h3>
      <div class="mt-2 flex flex-wrap gap-1.5">
        <UButton
          v-for="a in cityInfo.popular"
          :key="a"
          size="xs"
          color="neutral"
          variant="soft"
          :to="{ path: '/rent', query: { city: filters.city, q: areaQuery(a) } }"
        >
          {{ a }}
        </UButton>
      </div>
    </section>
    <section v-else-if="!filters.q && !filters.type" class="mt-10 rounded-2xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
      <h2 class="text-lg font-semibold">Renting in Chandigarh Tricity</h2>
      <p class="mt-2 max-w-3xl text-sm text-stone-600 dark:text-stone-400">
        Kiraya covers Chandigarh, Mohali and Panchkula, and the nearby towns of Zirakpur, Kharar and New Chandigarh.
        Owners post for free and every listing goes off search after 30 days unless renewed, so what you see is still available.
      </p>
      <div class="mt-3 flex flex-wrap gap-1.5">
        <UButton v-for="c in CITIES" :key="c" size="xs" color="neutral" variant="soft" :to="{ path: '/rent', query: { city: c } }">
          Homes in {{ c }}
        </UButton>
      </div>
    </section>
  </div>
</template>
