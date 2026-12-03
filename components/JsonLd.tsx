/**
 * Structured data for search engines.
 * Always emits a top-level JSON-LD object with `"@context": "https://schema.org"`
 * (wrapping arrays into `"@graph"`) so browsers/extensions that read `r["@context"]`
 * (such as Safari) never crash on a top-level JSON array.
 * "<" is escaped so the JSON can never close the script tag.
 */
export default function JsonLd({ data }: { data: object | object[] }) {
  const payload = Array.isArray(data)
    ? {
        '@context': 'https://schema.org',
        '@graph': data.map(item => {
          const { '@context': _ctx, ...rest } = item as Record<string, unknown>;
          return rest;
        }),
      }
    : {
        '@context': 'https://schema.org',
        ...(data as Record<string, unknown>),
      };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(payload).replace(/</g, '\\u003c') }}
    />
  );
}
