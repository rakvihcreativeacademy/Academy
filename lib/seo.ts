// Search-engine helpers: page metadata and schema.org data. Only real values from lib/site.ts are used.
import type { Metadata } from 'next';
import { site, siteUrl } from '@/lib/site';

const OG_IMAGE = { url: '/opengraph-image', width: 1200, height: 630, alt: 'RAKVIH Digital, creative academy and podcast studio in Bengaluru' };

export const abs = (path = '/') => `${siteUrl}${path === '/' ? '' : path}`;

/** Unique title, description, canonical and share-preview tags for one public page. */
export function pageMeta({ title, description, path, absoluteTitle = false, noindex = false }: { title: string; description: string; path: string; absoluteTitle?: boolean; noindex?: boolean }): Metadata {
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: { title: absoluteTitle ? title : `${title} | ${site.name}`, description, url: path, siteName: site.name, locale: 'en_IN', type: 'website', images: [OG_IMAGE] },
    twitter: { card: 'summary_large_image', title: absoluteTitle ? title : `${title} | ${site.name}`, description, images: [OG_IMAGE.url] },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}

const parentSameAs = () => site.social.filter(s => s.schema && s.href).map(s => s.href);
const address = () => ({ '@type': 'PostalAddress', streetAddress: site.postal.street, addressLocality: site.postal.city, addressRegion: site.postal.region, postalCode: site.postal.code, addressCountry: site.postal.country });

export function organizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'EducationalOrganization',
    '@id': `${siteUrl}/#organization`,
    name: site.name,
    url: siteUrl,
    logo: abs('/favicon-192x192.png'),
    email: site.email,
    telephone: site.whatsappDisplay,
    address: address(),
    parentOrganization: { '@type': 'Organization', name: site.legalName, url: site.legalWebsite, ...(parentSameAs().length ? { sameAs: parentSameAs() } : {}) },
    contactPoint: [{ '@type': 'ContactPoint', telephone: site.whatsappDisplay, contactType: 'admissions', areaServed: 'IN', availableLanguage: ['en'] }],
  };
}

export function websiteSchema() {
  return { '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${siteUrl}/#website`, name: site.name, alternateName: ['RAKVIH', 'Rakvih Digital'], url: siteUrl, inLanguage: 'en-IN', publisher: { '@id': `${siteUrl}/#organization` } };
}

export function breadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: 'Home', path: '/' }, ...items].map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: abs(it.path) })),
  };
}

export function faqSchema(faqs: { q: string; a: string }[]) {
  return { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) };
}

export function studioSchema(packages: { name: string; priceInr: number; summary?: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': `${siteUrl}/podcast-studio#studio`,
    name: `${site.name} Podcast Studio`,
    url: abs('/podcast-studio'),
    image: abs('/opengraph-image'),
    telephone: site.bookingPhone,
    email: site.email,
    address: address(),
    parentOrganization: { '@id': `${siteUrl}/#organization` },
    makesOffer: packages.map(p => ({ '@type': 'Offer', priceCurrency: 'INR', price: String(p.priceInr), itemOffered: { '@type': 'Service', name: p.name, ...(p.summary ? { description: p.summary } : {}) } })),
  };
}
