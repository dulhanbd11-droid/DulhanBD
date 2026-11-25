/* eslint-disable @typescript-eslint/no-explicit-any */
import { Helmet } from 'react-helmet-async';

interface SEOProps {
  title?: string;
  description?: string;
  type?: string;
  image?: string;
  url?: string;
  noindex?: boolean;
  jsonLd?: Record<string, any> | Array<Record<string, any>>;
}

function toAbsoluteUrl(urlOrPath?: string): string {
  if (!urlOrPath) return 'https://dulhanbd.com/favicon.svg';
  const trimmed = urlOrPath.trim();
  if (!trimmed) return 'https://dulhanbd.com/favicon.svg';
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  return `https://dulhanbd.com${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
}

export default function SEO({
  title = 'Dulhan BD - Winter Collection, Bags, Fashion Accessories & Jewelry',
  description = 'Dulhan BD (dulhanbd.com) offers curated Kashmiri Sweaters, Hoodies, Ponchos, Bags, Fashion Accessories, Jewelry & Women\'s Fashion in Bangladesh.',
  type = 'website',
  image = 'https://dulhanbd.com/favicon.svg',
  url = 'https://dulhanbd.com',
  noindex = false,
  jsonLd,
}: SEOProps) {
  const fullTitle =
    title.includes('Dulhan BD') || title.includes('DulhanBD') ? title : `${title} | Dulhan BD`;
  const cleanDescription = description.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160);
  const absoluteImage = toAbsoluteUrl(image);
  const canonicalUrl = toAbsoluteUrl(url);

  const jsonLdList = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={cleanDescription} />
      {noindex ? (
        <meta name="robots" content="noindex, nofollow" />
      ) : (
        <link rel="canonical" href={canonicalUrl} />
      )}

      {/* Open Graph / Facebook */}
      <meta property="og:site_name" content="Dulhan BD" />
      <meta property="og:type" content={type} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={cleanDescription} />
      <meta property="og:image" content={absoluteImage} />

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={canonicalUrl} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={cleanDescription} />
      <meta name="twitter:image" content={absoluteImage} />

      {jsonLdList.map((schema, idx) => (
        <script key={idx} type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      ))}
    </Helmet>
  );
}
