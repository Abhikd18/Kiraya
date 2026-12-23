<script setup lang="ts">
import type { Listing } from '#shared/types/listing'

useSeoMeta({
  title: 'Kiraya – Broker-free flats, PGs & rooms in Chandigarh, Mohali, Panchkula',
  description: 'Search verified flats, PGs and rooms for rent across Chandigarh Tricity. Owners post properties for free.'
})

const { search, isDemo } = useListings()
const siteUrl = String(useRuntimeConfig().public.siteUrl || '').replace(/\/$/, '')

// Structured data for Google: who runs the site, and the site itself
useHead({
  script: jsonLdScript({
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${siteUrl}/#organization`,
        'name': 'Kiraya',
        'url': `${siteUrl}/`,
        'logo': `${siteUrl}/icons/icon-512.png`,
        'email': 'abhi.kd18@gmail.com',
        'areaServed': CITIES.map(c => ({ '@type': 'City', 'name': c }))
      },
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        'name': 'Kiraya',
        'alternateName': 'Kiraya – Rentals in Chandigarh Tricity',
        'url': `${siteUrl}/`,
        'inLanguage': 'en-IN',
        'description': 'Broker-free flats, PGs and rooms for rent in Chandigarh, Mohali, Panchkula, Zirakpur, Kharar and New Chandigarh.',
        'publisher': { '@id': `${siteUrl}/#organization` }
      }
    ]
  })
})
const { data: latest, status, refresh } = await useAsyncData<Listing[]>('home-latest', () => search({ sort: 'newest' }).then(l => l.slice(0, 8)), {
  default: () => []
})
// Demo mode: also show listings posted in this browser (localStorage isn't available on the server)
if (isDemo) onNuxtReady(() => refresh())

// What renters get on Kiraya (all of these are enforced by the app or the database)
const promises = [
  { icon: 'i-lucide-badge-check', title: 'Owner or broker, labelled', text: 'Every listing says who posted it, so you know before you call.' },
  { icon: 'i-lucide-receipt-indian-rupee', title: 'Broker fee shown upfront', text: 'Brokers have to state their fee on the listing. No surprises at the visit.' },
  { icon: 'i-lucide-calendar-clock', title: 'No stale ads', text: 'Listings leave search after 30 days unless the owner confirms they are still free.' },
  { icon: 'i-lucide-bell-ring', title: 'Alerts for new homes', text: 'Pick a city, type and budget, and get an email when a matching home is posted.' }
]

const cityCards = [
  { name: 'Chandigarh', note: 'Sectors 1–63, near PU & PGI' },
  { name: 'Mohali', note: 'Phases, IT City, Aerocity' },
  { name: 'Panchkula', note: 'Quiet sectors for families' },
  { name: 'Zirakpur', note: 'Budget flats on VIP Road' },
  { name: 'Kharar', note: 'PGs near Chandigarh University' },
  { name: 'New Chandigarh', note: 'New townships, Mullanpur' }
]
</script>

<template>
  <div>
    <!-- Hero: Chandigarh's sector grid behind a centred search -->
    <section class="relative isolate overflow-hidden border-b border-primary-100 bg-primary-50 dark:border-stone-800 dark:bg-stone-950">
      <SectorGrid class="hero-grid absolute inset-0 -z-10 size-full text-primary-700/[0.17] dark:text-primary-300/[0.13]" />
      <div class="mx-auto max-w-4xl px-4 pb-12 pt-12 text-center sm:pb-16 sm:pt-20">
        <h1 class="text-balance text-[2.4rem] font-extrabold leading-[1.04] text-stone-900 sm:text-6xl dark:text-white">
          Find your next home in Tricity.
          <span class="block text-primary">Fresh listings, no stale ads.</span>
        </h1>
        <p class="mx-auto mt-5 max-w-2xl text-base text-stone-600 sm:text-lg dark:text-stone-300">
          Flats, PGs and rooms in Chandigarh, Mohali, Panchkula, Zirakpur, Kharar and New Chandigarh, posted by owners and clearly labelled brokers.
        </p>

        <div class="mt-8 rounded-3xl bg-white p-2.5 text-left shadow-[0_28px_60px_-28px_rgb(15_118_110/0.45)] ring-1 ring-stone-200/80 sm:p-3 dark:bg-stone-900 dark:ring-stone-800">
          <SearchBar />
          <div class="no-scrollbar mt-2.5 flex items-center gap-2 overflow-x-auto px-1 pb-0.5 sm:flex-wrap sm:overflow-visible">
            <span class="shrink-0 text-sm text-stone-500">Popular</span>
            <NuxtLink
              v-for="p in POPULAR_SEARCHES"
              :key="p.label"
              :to="{ path: '/rent', query: p.query }"
              class="shrink-0 rounded-full bg-stone-100 px-3 py-1.5 text-sm font-medium text-stone-700 transition hover:bg-primary-100 hover:text-primary-800 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-primary-950 dark:hover:text-primary-200"
            >
              {{ p.label }}
            </NuxtLink>
          </div>
        </div>

        <ul class="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm font-medium text-stone-700 dark:text-stone-300">
          <li class="flex items-center gap-1.5"><UIcon name="i-lucide-badge-check" class="size-4 text-primary" /> Owner or broker label on every home</li>
          <li class="flex items-center gap-1.5"><UIcon name="i-lucide-receipt-indian-rupee" class="size-4 text-primary" /> Broker fees shown upfront</li>
          <li class="flex items-center gap-1.5"><UIcon name="i-lucide-house-plus" class="size-4 text-primary" /> Owners post free</li>
        </ul>
      </div>
    </section>

    <!-- Latest listings -->
    <section class="mx-auto max-w-7xl px-4 py-14">
      <div class="mb-7 flex items-end justify-between gap-4">
        <div>
          <h2 class="text-3xl font-bold">Fresh listings</h2>
          <p class="mt-1 text-stone-500">The newest homes posted in Tricity</p>
        </div>
        <UButton to="/rent" color="neutral" variant="outline" trailing-icon="i-lucide-arrow-right">
          See all
        </UButton>
      </div>
      <div v-if="latest.length" class="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <ListingCard v-for="l in latest" :key="l.id" :listing="l" />
      </div>
      <div v-else-if="status === 'pending'" class="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div v-for="i in 4" :key="i" class="aspect-[4/5] animate-pulse rounded-2xl bg-stone-200 dark:bg-stone-800" />
      </div>
      <div v-else class="rounded-2xl border border-dashed border-stone-300 p-10 text-center dark:border-stone-700">
        <UIcon name="i-lucide-house-plus" class="mx-auto mb-3 size-10 text-primary" />
        <p class="font-semibold">No listings yet</p>
        <p class="mb-4 text-sm text-stone-500">Be the first to post a flat, PG or room in Tricity. It's free.</p>
        <UButton to="/post" icon="i-lucide-plus">Post property free</UButton>
      </div>
    </section>

    <!-- What renters get -->
    <section class="border-y border-stone-200 bg-white py-14 dark:border-stone-800 dark:bg-stone-900">
      <div class="mx-auto max-w-7xl px-4">
        <h2 class="max-w-xl text-3xl font-bold">Renting in Tricity, without the guesswork</h2>
        <div class="mt-9 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          <div v-for="p in promises" :key="p.title">
            <UIcon :name="p.icon" class="size-7 text-primary" />
            <h3 class="mt-3 font-semibold">{{ p.title }}</h3>
            <p class="mt-1 text-sm leading-relaxed text-stone-500 dark:text-stone-400">{{ p.text }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Cities -->
    <section class="mx-auto max-w-7xl px-4 py-14">
      <h2 class="text-3xl font-bold">Browse by city</h2>
      <p class="mt-1 text-stone-500">Each city page has a short guide to its areas and usual rents.</p>
      <div class="mt-7 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <NuxtLink
          v-for="c in cityCards"
          :key="c.name"
          :to="{ path: '/rent', query: { city: c.name } }"
          class="group rounded-2xl border border-stone-200 bg-white p-4 transition hover:border-stone-900 dark:border-stone-800 dark:bg-stone-900 dark:hover:border-stone-300"
        >
          <p class="font-display text-lg font-bold tracking-tight">{{ c.name }}</p>
          <p class="mt-0.5 text-xs leading-snug text-stone-500">{{ c.note }}</p>
          <p class="mt-3 flex items-center gap-1 text-sm font-semibold text-primary">
            See homes <UIcon name="i-lucide-arrow-right" class="size-4 transition group-hover:translate-x-0.5" />
          </p>
        </NuxtLink>
      </div>
    </section>

    <!-- Owner banner -->
    <section class="mx-auto max-w-7xl px-4 pb-14">
      <div class="relative isolate overflow-hidden rounded-3xl bg-stone-900 px-6 py-10 text-white sm:px-12 sm:py-14">
        <SectorGrid class="absolute inset-0 -z-10 size-full text-white/[0.07]" />
        <div class="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div>
            <h2 class="text-3xl font-bold sm:text-4xl">Have a flat, floor or PG to rent?</h2>
            <p class="mt-3 max-w-xl text-stone-300">
              Post it free in about 5 minutes. Only logged-in users can see your phone number, and your house number stays private.
            </p>
          </div>
          <UButton to="/post" size="xl" icon="i-lucide-plus" class="shrink-0 font-semibold">
            Post property free
          </UButton>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* The grid fades out behind the headline and search so they stay easy to read */
.hero-grid {
  mask-image: radial-gradient(ellipse 60% 70% at 50% 45%, transparent 35%, #000 85%);
}
</style>
