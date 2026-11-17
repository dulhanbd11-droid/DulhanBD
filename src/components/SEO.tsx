import { Helmet } from 'react-helmet-async';

interface SEOProps {
  title?: string;
  description?: string;
  type?: string;
  image?: string;
  url?: string;
  jsonLd?: Record<string, any>;
}

export default function SEO({
  title = 'Dulhan BD - Winter Collection, Bags, Fashion Accessories & Jewelry',
  description = 'Dulhan BD (dulhanbd.com) offers curated Kashmiri Sweaters, Hoodies, Ponchos, Bags, Fashion Accessories, Jewelry & Women\'s Fashion in Bangladesh.',
  type = 'website',
  image = '/logo-landscape.svg',
  url = 'https://dulhanbd.com',
  jsonLd,
}: SEOProps) {
  const fullTitle =
    title.includes('Dulhan BD') || title.includes('DulhanBD') ? title : `${title} | Dulhan BD`;

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />

      {/* Open Graph / Facebook */}
      <meta property="og:type" content={type} />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={image} />

      {/* Twitter */}
      <meta property="twitter:card" content="summary_large_image" />
      <meta property="twitter:url" content={url} />
      <meta property="twitter:title" content={fullTitle} />
      <meta property="twitter:description" content={description} />
      <meta property="twitter:image" content={image} />

      {jsonLd && <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>}
    </Helmet>
  );
}
