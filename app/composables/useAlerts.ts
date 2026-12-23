import type { City, PropertyType } from '#shared/types/listing'

export interface HomeAlert {
  id: string
  city: City | null
  type: PropertyType | null
  maxRent: number | null
  createdAt: string
}

export interface AlertInput {
  city?: City | '' | null
  type?: PropertyType | '' | null
  maxRent?: number | null
}

/** Describes an alert in words, e.g. "Flat / Apartments in Mohali up to ₹20,000". */
export function alertLabel(a: AlertInput) {
  const what = a.type ? typeLabel(a.type) + 's' : 'Homes'
  const where = a.city ? ` in ${a.city}` : ' anywhere in Tricity'
  const budget = a.maxRent ? ` up to ${formatRent(a.maxRent)}` : ''
  return what + where + budget
}

/**
 * "Alert me when a home is listed": saved in the listing_alerts table. The database emails the person
 * when a matching home is posted (see send_listing_alerts in supabase/schema.sql). Needs a login.
 */
export function useAlerts() {
  const supabase = useSupabase()
  const { user } = useAuth()
  const available = Boolean(supabase)

  function friendly(e: { code?: string, message?: string }): Error {
    if (e.code === '23505') return new Error('You already have this alert.')
    if (e.code === '42501' || /row-level security/i.test(e.message || '')) return new Error('You can have up to 10 alerts. Remove one on the Alerts page first.')
    if (e.code === '42P01' || e.code === 'PGRST205' || /schema cache/i.test(e.message || '')) {
      return new Error('Alerts aren\'t switched on yet. Please try again later. (Admin: run supabase/schema.sql in Supabase → SQL Editor.)')
    }
    return new Error(e.message || 'Something went wrong.')
  }

  async function list(): Promise<HomeAlert[]> {
    if (!supabase || !user.value) return []
    const { data, error } = await supabase.from('listing_alerts').select('id,city,type,max_rent,created_at').order('created_at', { ascending: false })
    if (error) throw friendly(error)
    return (data ?? []).map(r => ({ id: r.id, city: r.city, type: r.type, maxRent: r.max_rent, createdAt: r.created_at }))
  }

  async function create(input: AlertInput) {
    if (!supabase) throw new Error('Alerts work once Supabase is connected.')
    if (!user.value) throw new Error('Please log in to set up an alert.')
    const { error } = await supabase.from('listing_alerts').insert({
      city: input.city || null,
      type: input.type || null,
      max_rent: input.maxRent || null
    })
    if (error) throw friendly(error)
  }

  async function remove(id: string) {
    if (!supabase) return
    const { error } = await supabase.from('listing_alerts').delete().eq('id', id)
    if (error) throw friendly(error)
  }

  /** The "Stop this alert" link in an email. Works without logging in. */
  async function unsubscribe(token: string): Promise<boolean> {
    if (!supabase) return false
    if (!/^[0-9a-f-]{36}$/i.test(token)) return false
    const { data, error } = await supabase.rpc('unsubscribe_alert', { alert_token: token })
    if (error) throw friendly(error)
    return data === true
  }

  return { available, list, create, remove, unsubscribe }
}
