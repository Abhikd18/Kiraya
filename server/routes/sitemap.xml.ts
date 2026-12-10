// /sitemap.xml for Google: main pages, a search page per city, and every live listing.
// Cached for an hour (see routeRules in nuxt.config.ts). Uses the public key, so it only ever sees live listings.
const CITIES = ['Chandigarh', 'Mohali', 'Panchkula', 'Zirakpur', 'Kharar', 'New Chandigarh']

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const base = String(config.public.siteUrl || '').replace(/\/$/, '')
  const today = new Date().toISOString().slice(0, 10)

  const urls: { loc: string, lastmod?: string, priority: string }[] = [
    { loc: `${base}/`, lastmod: today, priority: '1.0' },
    { loc: `${base}/rent`, lastmod: today, priority: '0.9' },
    ...CITIES.map(c => ({ loc: `${base}/rent?city=${encodeURIComponent(c)}`, lastmod: today, priority: '0.8' })),
    { loc: `${base}/terms`, priority: '0.2' },
    { loc: `${base}/privacy`, priority: '0.2' }
  ]

  const url = config.public.supabaseUrl as string
  const key = config.public.supabaseAnonKey as string
  if (url && key) {
    try {
      const rows = await $fetch<{ id: string, created_at: string }[]>(`${url}/rest/v1/listings`, {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        query: { select: 'id,created_at', status: 'eq.live', expires_at: `gt.${new Date().toISOString()}`, order: 'created_at.desc', limit: 5000 }
      })
      for (const r of rows) urls.push({ loc: `${base}/property/${r.id}`, lastmod: r.created_at.slice(0, 10), priority: '0.7' })
    } catch {
      // Database unreachable: still serve the main pages
    }
  }

  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  setHeader(event, 'content-type', 'application/xml; charset=utf-8')
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${esc(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}<priority>${u.priority}</priority></url>`).join('\n')}
</urlset>
`
})
