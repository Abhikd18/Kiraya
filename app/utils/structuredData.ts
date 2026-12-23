import type { City, Listing, PropertyType } from '#shared/types/listing'
import { CITY_REGION } from './localities'

/**
 * A <script type="application/ld+json"> tag for useHead. Google reads it to understand the page
 * (breadcrumbs, the website, a home for rent). "<" is escaped so listing text can't end the script tag.
 */
export function jsonLdScript(data: object | null) {
  if (!data) return []
  return [{
    type: 'application/ld+json' as const,
    key: 'ld-json',
    innerHTML: JSON.stringify({ '@context': 'https://schema.org', ...data }).replace(/</g, '\\u003c')
  }]
}

export function breadcrumbs(siteUrl: string, items: { name: string, path: string }[]) {
  return {
    '@type': 'BreadcrumbList',
    'itemListElement': items.map((it, i) => ({ '@type': 'ListItem', 'position': i + 1, 'name': it.name, 'item': siteUrl + it.path }))
  }
}

export function cityPath(city: City) {
  return `/rent?city=${encodeURIComponent(city)}`
}

const RESIDENCE_TYPE: Record<PropertyType, string> = {
  'flat': 'Apartment',
  'independent-floor': 'Apartment',
  'house': 'SingleFamilyResidence',
  'pg': 'Accommodation',
  'room': 'Room',
  'shared-room': 'Room'
}

/** schema.org description of one listing: the home itself, and the monthly rent offer. */
export function listingStructuredData(l: Listing, siteUrl: string, description: string) {
  const url = `${siteUrl}/property/${l.id}`
  const photos = l.photos.filter(p => p.startsWith('http'))
  const home: Record<string, unknown> = {
    '@type': RESIDENCE_TYPE[l.type],
    'name': l.title,
    'address': {
      '@type': 'PostalAddress',
      'streetAddress': l.locality,
      'addressLocality': l.city,
      'addressRegion': CITY_REGION[l.city],
      'addressCountry': 'IN'
    },
    'geo': { '@type': 'GeoCoordinates', 'latitude': l.lat, 'longitude': l.lng },
    'numberOfBathroomsTotal': l.bathrooms,
    'petsAllowed': l.petsAllowed
  }
  if (!['pg', 'room', 'shared-room'].includes(l.type)) home.numberOfBedrooms = l.bhk
  if (l.areaSqft) home.floorSize = { '@type': 'QuantitativeValue', 'value': l.areaSqft, 'unitCode': 'FTK' }
  if (l.amenities.length) home.amenityFeature = l.amenities.map(a => ({ '@type': 'LocationFeatureSpecification', 'name': a, 'value': true }))

  return {
    '@graph': [
      {
        '@type': 'RealEstateListing',
        '@id': url,
        'url': url,
        'name': l.title,
        'description': description,
        'datePosted': l.createdAt,
        ...(photos.length ? { image: photos } : {}),
        'about': home,
        'offers': {
          '@type': 'Offer',
          'businessFunction': 'http://purl.org/goodrelations/v1#LeaseOut',
          'price': l.rent,
          'priceCurrency': 'INR',
          'priceSpecification': { '@type': 'UnitPriceSpecification', 'price': l.rent, 'priceCurrency': 'INR', 'unitCode': 'MON', 'unitText': 'month' },
          'availability': 'https://schema.org/InStock',
          'availabilityStarts': l.availableFrom,
          'validThrough': l.expiresAt,
          'offeredBy': { '@type': l.postedBy === 'broker' ? 'RealEstateAgent' : 'Person', 'name': l.ownerName }
        }
      },
      breadcrumbs(siteUrl, [
        { name: 'Home', path: '/' },
        { name: `Rent in ${l.city}`, path: cityPath(l.city) },
        { name: l.title, path: `/property/${l.id}` }
      ])
    ]
  }
}
