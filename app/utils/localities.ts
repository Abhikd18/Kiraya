import type { City } from '#shared/types/listing'

const range = (from: number, to: number, skip: number[] = []) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i).filter(n => !skip.includes(n)).map(n => `Sector ${n}`)

/**
 * Areas offered in the "Sector / area" dropdown when posting. Owners can still type an area that isn't listed.
 * Chandigarh has no Sector 13. Add areas here as Kiraya grows.
 */
export const LOCALITIES: Record<City, string[]> = {
  'Chandigarh': [
    ...range(1, 63, [13]),
    'Manimajra', 'Modern Housing Complex (MHC)', 'IT Park', 'Kishangarh', 'Mauli Jagran', 'Daria', 'Industrial Area Phase 1',
    'Industrial Area Phase 2', 'Ram Darbar', 'Burail', 'Attawa', 'Badheri', 'Buterla', 'Kajheri', 'Palsora', 'Dhanas', 'Maloya',
    'Khuda Lahora', 'Khuda Ali Sher', 'Sarangpur', 'Behlana', 'Raipur Khurd', 'Hallomajra', 'Makhan Majra', 'Dadumajra'
  ],
  'Mohali': [
    'Phase 1', 'Phase 2', 'Phase 3A', 'Phase 3B1', 'Phase 3B2', 'Phase 4', 'Phase 5', 'Phase 6', 'Phase 7', 'Phase 8',
    'Phase 9', 'Phase 10', 'Phase 11', ...range(48, 127),
    'Aerocity', 'IT City', 'Airport Road', 'Industrial Area', 'Sohana', 'Balongi', 'Kumbra', 'Mataur', 'Landran', 'TDI City', 'JLPL'
  ],
  'Panchkula': [
    ...range(1, 28), 'Sector 31', 'Mansa Devi Complex (MDC)', 'Industrial Area Phase 1', 'Industrial Area Phase 2',
    'Amravati Enclave', 'Chandimandir', 'Pinjore', 'Kalka', 'Barwala', 'Ramgarh', 'Peer Muchalla'
  ],
  'Zirakpur': [
    'VIP Road', 'Dhakoli', 'Baltana', 'Lohgarh', 'Gazipur', 'Peer Muchalla', 'Bhabat', 'Singhpura', 'Nagla', 'Kishanpura',
    'Dyalpura', 'Bishanpura', 'Patiala Road', 'Airport Road (PR-7)', 'Ambala Highway', 'Old Kalka Road'
  ],
  'Kharar': [
    'Kharar town', 'Sunny Enclave', 'Landran Road', 'Chandigarh Road', 'Ropar Road', 'Gharuan (Chandigarh University)',
    'Desu Majra', 'Chajju Majra', 'Santemajra', 'Shivalik City', 'Gillco Valley', 'Mundi Kharar', 'Kurali Road', 'Badala Road'
  ],
  'New Chandigarh': [
    'Mullanpur', 'Eco City 1', 'Eco City 2', 'Omaxe New Chandigarh', 'DLF Hyde Park', 'Medicity', 'Siswan Road', 'Kurali Road'
  ]
}

const SECTOR_CITIES: City[] = ['Chandigarh', 'Mohali', 'Panchkula']

/**
 * Tidies what an owner typed: "22" / "sec 22" / "sector-22b" → "Sector 22B", "ph 7" → "Phase 7",
 * and matches a listed area regardless of capitals ("vip road" → "VIP Road").
 */
export function normalizeLocality(city: City, input: string): string {
  const s = input.trim().replace(/\s+/g, ' ')
  if (!s) return ''
  const sector = s.match(/^(?:sec(?:tor)?\.?[\s-]*)?(\d{1,3})\s*([a-d])?$/i)
  if (sector && (SECTOR_CITIES.includes(city) || /^sec/i.test(s))) return `Sector ${sector[1]}${(sector[2] || '').toUpperCase()}`
  const phase = s.match(/^ph(?:ase)?\.?[\s-]*(\d{1,2}[a-z]?\d?)$/i)
  if (phase) return `Phase ${phase[1]!.toUpperCase()}`
  return LOCALITIES[city].find(a => a.toLowerCase() === s.toLowerCase()) ?? s
}

/** The state each city is in (for Google's structured data). */
export const CITY_REGION: Record<City, string> = {
  'Chandigarh': 'Chandigarh',
  'Mohali': 'Punjab',
  'Panchkula': 'Haryana',
  'Zirakpur': 'Punjab',
  'Kharar': 'Punjab',
  'New Chandigarh': 'Punjab'
}

/** Short guides shown on the city search pages (/rent?city=…). Keep them factual; no prices here (those come from live listings). */
export const CITY_INFO: Record<City, { intro: string, about: string[], popular: string[] }> = {
  'Chandigarh': {
    intro: 'Flats, independent floors, PGs and rooms across Chandigarh\'s sectors, posted directly by owners.',
    about: [
      'Chandigarh is a planned city laid out in numbered sectors, each with its own market and green belt, so most daily needs are a short walk away.',
      'Students often look near Panjab University (Sector 14) and in Sectors 15, 11, 24 and 25. Hospital staff look near PGI (Sector 12). Working professionals look around Sectors 17, 22, 34 and 35, or near the IT Park in Kishangarh and Manimajra.'
    ],
    popular: ['Sector 15', 'Sector 22', 'Sector 35', 'Sector 11', 'Sector 24', 'Sector 43', 'Manimajra', 'Sector 38']
  },
  'Mohali': {
    intro: 'Flats, floors, PGs and rooms in Mohali\'s phases and sectors, from Phase 1 to Aerocity.',
    about: [
      'Mohali (SAS Nagar) lies on Chandigarh\'s south-west side and is organised into Phases 1 to 11 and numbered sectors.',
      'The older phases have independent floors and kothis close to markets. Newer sectors along Airport Road, Aerocity and IT City have gated societies and apartments, which suit people working in IT City or near the airport.'
    ],
    popular: ['Phase 7', 'Phase 3B2', 'Phase 5', 'Sector 70', 'Sector 66', 'Aerocity', 'IT City', 'Sector 82']
  },
  'Panchkula': {
    intro: 'Houses, independent floors, flats and PGs in Panchkula\'s sectors, posted directly by owners.',
    about: [
      'Panchkula is a planned city in Haryana on Chandigarh\'s eastern side, laid out in numbered sectors like Chandigarh.',
      'It is quieter and greener, with many independent houses and floors, which makes it popular with families. Mansa Devi Complex, Pinjore and Kalka lie further north towards the hills.'
    ],
    popular: ['Sector 20', 'Sector 9', 'Sector 15', 'Sector 21', 'Sector 4', 'Sector 12', 'Mansa Devi Complex (MDC)', 'Sector 26']
  },
  'Zirakpur': {
    intro: 'Flats and rooms in Zirakpur\'s societies on VIP Road, Patiala Road and Airport Road.',
    about: [
      'Zirakpur is a fast-growing town just south of Chandigarh, on the Chandigarh–Ambala and Chandigarh–Patiala highways and close to Chandigarh International Airport.',
      'Most homes are flats in high-rise societies, and rents are usually lower than in Chandigarh for a similar size of home.'
    ],
    popular: ['VIP Road', 'Dhakoli', 'Baltana', 'Patiala Road', 'Airport Road (PR-7)', 'Lohgarh', 'Gazipur', 'Peer Muchalla']
  },
  'Kharar': {
    intro: 'PGs, rooms and budget flats in Kharar, near Chandigarh University and Landran Road.',
    about: [
      'Kharar is a town west of Mohali on the Chandigarh–Ropar highway.',
      'It is popular with students because Chandigarh University (Gharuan) and the colleges on Landran Road are close by, so PGs, single rooms and compact flats are common and rents are budget-friendly.'
    ],
    popular: ['Gharuan (Chandigarh University)', 'Sunny Enclave', 'Landran Road', 'Kharar town', 'Shivalik City', 'Desu Majra', 'Chajju Majra', 'Gillco Valley']
  },
  'New Chandigarh': {
    intro: 'Flats and floors in New Chandigarh\'s townships around Mullanpur.',
    about: [
      'New Chandigarh, around Mullanpur, is a newer planned township north-west of Chandigarh, a short drive from PGI and Panjab University.',
      'It has gated townships such as Eco City, Omaxe and DLF Hyde Park, and Medicity with the Homi Bhabha Cancer Hospital. Homes are mostly newer flats and floors in a quieter setting.'
    ],
    popular: ['Mullanpur', 'Eco City 1', 'Eco City 2', 'Omaxe New Chandigarh', 'DLF Hyde Park', 'Medicity']
  }
}
