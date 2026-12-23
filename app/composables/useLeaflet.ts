// Loads Leaflet + OpenStreetMap from a CDN only in the browser.
// Free, no API key needed. Swap for Google Maps later if you want.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let loading: Promise<any> | null = null

// If one CDN is down or blocked, the next one is tried. The integrity hashes make the browser refuse a
// file that was changed on the CDN (they are Leaflet 1.9.4's official hashes; update them with the version).
const CDNS = ['https://unpkg.com/leaflet@1.9.4/dist', 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist']
const CSS_HASH = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY='
const JS_HASH = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo='

function addTag(tag: 'link' | 'script', url: string, integrity: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const el = document.createElement(tag)
    el.integrity = integrity
    el.crossOrigin = 'anonymous'
    if (el instanceof HTMLLinkElement) {
      el.rel = 'stylesheet'
      el.href = url
    } else {
      el.src = url
      el.async = true
    }
    el.onload = () => resolve()
    el.onerror = () => {
      el.remove()
      reject(new Error(`Could not load ${url}`))
    }
    document.head.appendChild(el)
  })
}

async function fromAnyCdn(file: string, integrity: string, tag: 'link' | 'script') {
  for (const [i, cdn] of CDNS.entries()) {
    try {
      return await addTag(tag, `${cdn}/${file}`, integrity)
    } catch (e) {
      if (i === CDNS.length - 1) throw e
    }
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function loadLeaflet(): Promise<any> {
  if (import.meta.server) return Promise.reject(new Error('Leaflet only runs in the browser'))
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const w = window as any
  if (w.L) return Promise.resolve(w.L)
  if (loading) return loading
  // The map styles are needed for a usable map, but a missing stylesheet shouldn't stop the map entirely
  fromAnyCdn('leaflet.css', CSS_HASH, 'link').catch(() => {})
  loading = fromAnyCdn('leaflet.js', JS_HASH, 'script')
    .then(() => w.L)
    .catch(() => {
      loading = null
      throw new Error('Could not load the map')
    })
  return loading
}

export const TRICITY_CENTER: [number, number] = [30.7046, 76.7179]
