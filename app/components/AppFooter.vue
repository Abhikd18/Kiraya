<script setup lang="ts">
const year = new Date().getFullYear()
const cities = CITIES
</script>

<template>
  <footer class="mb-16 bg-stone-900 text-stone-400 md:mb-0 dark:border-t dark:border-stone-800 dark:bg-stone-950">
    <div class="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
      <div class="space-y-3">
        <KirayaLogo light />
        <p class="max-w-xs text-sm leading-relaxed">
          Flats, PGs and rooms for rent in Chandigarh Tricity. Owners list for free, and brokers show their fee upfront.
        </p>
      </div>
      <div>
        <h3 class="mb-3 text-sm font-semibold text-white">Rent in</h3>
        <ul class="space-y-2 text-sm">
          <li v-for="c in cities" :key="c">
            <NuxtLink :to="{ path: '/rent', query: { city: c } }" class="transition hover:text-white">Flats & PGs in {{ c }}</NuxtLink>
          </li>
        </ul>
      </div>
      <div>
        <h3 class="mb-3 text-sm font-semibold text-white">For owners</h3>
        <ul class="space-y-2 text-sm">
          <li><NuxtLink to="/post" class="transition hover:text-white">Post your property free</NuxtLink></li>
          <li><NuxtLink to="/dashboard" class="transition hover:text-white">Manage listings</NuxtLink></li>
        </ul>
      </div>
      <div>
        <h3 class="mb-3 text-sm font-semibold text-white">Kiraya</h3>
        <ul class="space-y-2 text-sm">
          <li><NuxtLink to="/alerts" class="transition hover:text-white">Home alerts</NuxtLink></li>
          <li><NuxtLink to="/terms" class="transition hover:text-white">Terms of use</NuxtLink></li>
          <li><NuxtLink to="/privacy" class="transition hover:text-white">Privacy policy</NuxtLink></li>
        </ul>
      </div>
    </div>
    <div class="border-t border-white/10">
      <p class="mx-auto max-w-7xl px-4 py-5 text-xs text-stone-400">
        © {{ year }} Kiraya. Never pay token money before seeing the property.
      </p>
    </div>
  </footer>
</template>
