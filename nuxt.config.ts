// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['@nuxt/ui'],

  devtools: { enabled: true },

  css: ['~/assets/css/main.css'],

  // Fonts are downloaded from Google Fonts at build time and served from kiraya.live itself
  // (no requests to Google from visitors' browsers). Latin-ext covers the ₹ sign.
  fonts: {
    defaults: { subsets: ['latin', 'latin-ext'], styles: ['normal'] },
    families: [
      { name: 'Figtree', provider: 'google', weights: [400, 500, 600, 700, 800] },
      { name: 'Bricolage Grotesque', provider: 'google', weights: [600, 700, 800] }
    ]
  },

  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'Kiraya – Verified rentals in Chandigarh, Mohali & Panchkula',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'description', content: 'Find broker-free flats, PGs and rooms for rent in Chandigarh Tricity. Owners list for free.' },
        { name: 'theme-color', content: '#0f766e' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-status-bar-style', content: 'default' },
        { name: 'apple-mobile-web-app-title', content: 'Kiraya' },
        { property: 'og:title', content: 'Kiraya – Verified rentals in Tricity' },
        { property: 'og:description', content: 'Broker-free flats, PGs and rooms in Chandigarh, Mohali and Panchkula.' }
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/icons/icon.svg' },
        { rel: 'manifest', href: '/manifest.webmanifest' },
        { rel: 'apple-touch-icon', href: '/icons/icon-192.png' }
      ]
    }
  },

  runtimeConfig: {
    public: {
      supabaseUrl: '',
      supabaseAnonKey: '',
      siteUrl: 'http://localhost:3000'
    }
  },

  routeRules: {
    // Standard protective headers on every page and file
    '/**': {
      headers: {
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'SAMEORIGIN',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        // Location only for Kiraya itself ("I'm at the property" when posting); no camera/mic/payment access
        'Permissions-Policy': 'camera=(), microphone=(), geolocation=(self), payment=()'
      }
    },
    '/': { isr: 300 },
    // Rebuilt at most once an hour
    '/sitemap.xml': { isr: 3600 },
    // Cached until the next deploy. (Prerendering these left out their _payload.json on Vercel → 404s in the console.)
    '/terms': { isr: true },
    '/privacy': { isr: true },
    // Pages that depend on the logged-in user or browser storage render in the browser only
    '/post': { ssr: false },
    '/dashboard': { ssr: false },
    '/login': { ssr: false },
    '/saved': { ssr: false },
    '/admin': { ssr: false },
    '/profile': { ssr: false },
    '/signup': { ssr: false },
    '/alerts': { ssr: false }
  },

  vite: {
    optimizeDeps: {
      include: ['@supabase/supabase-js']
    }
  },

  compatibilityDate: '2026-06-30'
})
