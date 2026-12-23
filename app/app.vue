<script setup lang="ts">
const { init, user } = useAuth()
const { loadSaved } = useListings()

// ---- SEO defaults for every page (pages can override, e.g. a listing uses its own photo) ----
const route = useRoute()
const siteUrl = String(useRuntimeConfig().public.siteUrl || '').replace(/\/$/, '')
// The one official address of each page. On /rent only the city/type filters make a different page.
const canonical = computed(() => {
  if (route.path !== '/rent') return siteUrl + route.path
  const q = new URLSearchParams()
  for (const k of ['city', 'type']) if (typeof route.query[k] === 'string' && route.query[k]) q.set(k, route.query[k] as string)
  const s = q.toString()
  return siteUrl + '/rent' + (s ? `?${s}` : '')
})
useHead({ link: [{ rel: 'canonical', href: canonical }] })
useSeoMeta({
  ogSiteName: 'Kiraya',
  ogType: 'website',
  ogUrl: canonical,
  ogImage: `${siteUrl}/og-image.png`,
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageAlt: 'Kiraya – flats, PGs and rooms for rent in Chandigarh Tricity',
  twitterCard: 'summary_large_image'
})

// A failed email sign-in link comes back as #error=…&error_description=… (e.g. link expired or already used).
// Read it before any page redirects (which would drop the #…), then send the user to the login page.
const authError = useState<string>('kiraya-auth-error', () => '')
if (import.meta.client && window.location.hash.includes('error_description=')) {
  const params = new URLSearchParams(window.location.hash.slice(1))
  authError.value = params.get('error_code') === 'otp_expired'
    ? 'That login link has expired or was already used. Each link works once, and a newer email cancels older ones. Enter your email to get a fresh link.'
    : (params.get('error_description') || 'Login failed. Please try again.')
  history.replaceState(history.state, '', window.location.pathname + window.location.search)
}

onMounted(() => {
  if (authError.value) navigateTo('/login')
  init()
  loadSaved()
  // Saved homes live on the account: reload them when someone logs in or out
  watch(() => user.value?.id, () => loadSaved())
  // Register the service worker so Kiraya can be installed as an app
  if ('serviceWorker' in navigator && !import.meta.dev) {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  }
})
</script>

<template>
  <UApp>
    <NuxtLoadingIndicator color="#0f766e" />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
