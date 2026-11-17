import express from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';

function getFirestoreRestBase(): string {
  try {
    const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      const cfg = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
      const projectId = cfg.projectId || 'dulhanbd';
      const dbId = cfg.firestoreDatabaseId || '(default)';
      return `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${dbId}/documents`;
    }
  } catch (e) {
    console.warn('Could not read firebase-applet-config.json:', e);
  }
  return 'https://firestore.googleapis.com/v1/projects/dulhanbd/databases/(default)/documents';
}

const FIRESTORE_REST_BASE = getFirestoreRestBase();

function sha256Normalize(value?: string): string | undefined {
  if (!value) return undefined;
  const cleaned = value.trim().toLowerCase();
  if (!cleaned) return undefined;
  return crypto.createHash('sha256').update(cleaned).digest('hex');
}

function normalizePhoneSha256(phone?: string): string | undefined {
  if (!phone) return undefined;
  let digits = phone.replace(/\D/g, '');
  if (!digits) return undefined;
  if (digits.startsWith('01') && digits.length === 11) {
    digits = `88${digits}`;
  }
  return crypto.createHash('sha256').update(digits).digest('hex');
}

export function formatImageUrl(url: string) {
  if (!url) return '';
  if (url.includes('drive.google.com/file/d/')) {
    const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
    if (match && match[1]) {
      return `https://lh3.googleusercontent.com/d/${match[1]}`;
    }
  } else if (url.includes('drive.google.com/open?id=')) {
     const match = url.match(/id=([a-zA-Z0-9_-]+)/);
     if (match && match[1]) {
       return `https://lh3.googleusercontent.com/d/${match[1]}`;
     }
  } else if (url.includes('drive.google.com/uc')) {
     const match = url.match(/id=([a-zA-Z0-9_-]+)/);
     if (match && match[1]) {
       return `https://lh3.googleusercontent.com/d/${match[1]}`;
     }
  }
  return url;
}

function escapeHtml(unsafe: string) {
  if (!unsafe) return '';
  return String(unsafe)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

const DUMMY_PRODUCTS = [
  {
    id: 'p1',
    name: 'প্রিমিয়াম কটন টি-শার্ট',
    description: '১০০% কটন প্রিমিয়াম টি-শার্ট। সব ঋতুর জন্য আরামদায়ক।',
    image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&q=80&w=800',
  },
  {
    id: 'p2',
    name: 'স্টাইলিশ সানগ্লাস',
    description: 'আধুনিক ডিজাইনের পোলারাইজড সানগ্লাস।',
    image: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&q=80&w=800',
  },
  {
    id: 'p3',
    name: 'লেদার ওয়ালেট',
    description: 'খাঁটি চামড়ার তৈরি টেকসই ওয়ালেট।',
    image: 'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&q=80&w=800',
  },
  {
    id: 'p4',
    name: 'স্মার্ট ওয়াচ প্রো',
    description: 'স্মার্ট ফিচার সহ প্রিমিয়াম স্মার্ট ওয়াচ।',
    image: 'https://images.unsplash.com/photo-1544117518-30dd5f2f30be?auto=format&fit=crop&q=80&w=800',
  }
];

async function getSiteSettings() {
  try {
    const res = await fetch(`${FIRESTORE_REST_BASE}/settings/site_settings`);
    if (res.ok) {
      const data: any = await res.json();
      if (data.fields) {
        return {
          siteTitle: data.fields.siteTitle?.stringValue || 'Dulhan BD - Winter Collection, Bags, Fashion Accessories & Jewelry',
          siteDescription: data.fields.siteDescription?.stringValue || 'Dulhan BD (dulhanbd.com) offers curated Kashmiri Sweaters, Hoodies, Ponchos, Bags, Fashion Accessories, Jewelry & Women\'s Fashion in Bangladesh.',
          ogImage: data.fields.ogImage?.stringValue || '',
          pixelId: data.fields.pixelId?.stringValue || null,
          capiToken: data.fields.capiToken?.stringValue || null,
          gtmId: data.fields.gtmId?.stringValue || null
        };
      }
    }
  } catch(e) {
    console.error('Error fetching site settings from firestore:', e);
  }
  return {
    siteTitle: 'Dulhan BD - Winter Collection, Bags, Fashion Accessories & Jewelry',
    siteDescription: 'Dulhan BD (dulhanbd.com) offers curated Kashmiri Sweaters, Hoodies, Ponchos, Bags, Fashion Accessories, Jewelry & Women\'s Fashion in Bangladesh.',
    ogImage: '',
    pixelId: null,
    capiToken: null,
    gtmId: null
  };
}

async function getProduct(id: string) {
  try {
    const res = await fetch(`${FIRESTORE_REST_BASE}/products/${id}`);
    if (res.ok) {
      const data: any = await res.json();
      if (data.fields) {
        return {
          id: id,
          name: data.fields.name?.stringValue || '',
          description: data.fields.description?.stringValue || '',
          image: data.fields.image?.stringValue || ''
        };
      }
    }
  } catch(e) {
    console.error('Error fetching product from firestore:', e);
  }
  return DUMMY_PRODUCTS.find(p => p.id === id) || null;
}

async function startServer() {
  const app = express();
  const PORT = process.env.PORT || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.use(express.json({ limit: '25mb' }));
  app.use(express.urlencoded({ extended: true, limit: '25mb' }));

  // Upload directory setup
  const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  app.use('/uploads', express.static(uploadsDir));

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/upload', (req, res) => {
    try {
      const { image, name } = req.body;
      if (!image) {
        return res.status(400).json({ error: 'No image data provided' });
      }

      if (typeof image === 'string' && image.startsWith('data:image/')) {
        const matches = image.match(/^data:image\/([a-zA-Z0-9]+);base64,(.+)$/);
        if (matches) {
          const ext = matches[1] === 'jpeg' ? 'jpg' : matches[1];
          const buffer = Buffer.from(matches[2], 'base64');
          const filename = `img_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${ext}`;
          const filePath = path.join(uploadsDir, filename);
          fs.writeFileSync(filePath, buffer);
          const fileUrl = `/uploads/${filename}`;
          return res.json({ url: fileUrl });
        }
      }

      return res.json({ url: image });
    } catch (err: any) {
      console.error('Upload error:', err);
      res.status(500).json({ error: 'Failed to upload image' });
    }
  });

  app.post('/api/capi', async (req, res) => {
    try {
      const { eventName, eventId, data, userData, fbp, fbc, sourceUrl } = req.body;
      const settings = await getSiteSettings();

      if (!settings.pixelId || !settings.capiToken) {
        return res.status(200).json({ skipped: true, reason: 'CAPI not configured' });
      }

      const clientIpAddress = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
      const clientUserAgent = req.headers['user-agent'];
      const currentTimestamp = Math.floor(Date.now() / 1000);

      const user_data: any = {
        client_ip_address: typeof clientIpAddress === 'string' ? clientIpAddress.split(',')[0].trim() : clientIpAddress,
        client_user_agent: clientUserAgent,
      };

      if (fbp) user_data.fbp = fbp;
      if (fbc) user_data.fbc = fbc;

      const hashedEmail = sha256Normalize(userData?.email);
      const hashedPhone = normalizePhoneSha256(userData?.phone);
      const hashedFirstName = sha256Normalize(userData?.name?.split(' ')[0]);
      const hashedCountry = sha256Normalize(userData?.country || 'bd');

      if (hashedEmail) user_data.em = [hashedEmail];
      if (hashedPhone) user_data.ph = [hashedPhone];
      if (hashedFirstName) user_data.fn = [hashedFirstName];
      if (hashedCountry) user_data.country = [hashedCountry];

      const custom_data: any = {};
      if (data?.value !== undefined) custom_data.value = data.value;
      if (data?.currency) custom_data.currency = data.currency;
      if (data?.content_name) custom_data.content_name = data.content_name;
      if (data?.content_ids) custom_data.content_ids = data.content_ids;
      if (data?.content_type) custom_data.content_type = data.content_type;
      if (data?.contents) custom_data.contents = data.contents;
      if (data?.num_items !== undefined) custom_data.num_items = data.num_items;

      const eventPayload = {
        data: [
          {
            event_name: eventName,
            event_time: currentTimestamp,
            ...(eventId ? { event_id: eventId } : {}),
            event_source_url: sourceUrl || req.headers.referer || 'https://dulhanbd.com/',
            action_source: 'website',
            user_data,
            custom_data,
          },
        ],
      };

      const capiUrl = `https://graph.facebook.com/v19.0/${settings.pixelId}/events?access_token=${settings.capiToken}`;

      const fbRes = await fetch(capiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(eventPayload),
      });

      const fbData = await fbRes.json();
      res.json({ success: true, fbData });
    } catch (e: any) {
      console.error('CAPI Server Error:', e);
      res.status(500).json({ error: e.message });
    }
  });

  app.get('/sitemap.xml', async (req, res) => {
    try {
      // Get all products. In a real app we might want to paginate or cache, but for now we fetch all we can reasonably get.
      let productLinks = '';
      try {
        const firestoreUrl = `${FIRESTORE_REST_BASE}/products`;
        const fpRes = await fetch(firestoreUrl);
        if (fpRes.ok) {
          const data: any = await fpRes.json();
          if (data.documents) {
            data.documents.forEach((doc: any) => {
              const id = doc.name.split('/').pop();
              productLinks += `
  <url>
    <loc>https://dulhanbd.com/product/${id}</loc>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`;
            });
          }
        }
      } catch (e) {
        console.error('Error fetching products for sitemap:', e);
      }

      const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://dulhanbd.com/</loc>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>https://dulhanbd.com/shop</loc>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>${productLinks}
  <url>
    <loc>https://dulhanbd.com/tracking</loc>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>
  <url>
    <loc>https://dulhanbd.com/contact</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>
  <url>
    <loc>https://dulhanbd.com/privacy</loc>
    <changefreq>monthly</changefreq>
    <priority>0.5</priority>
  </url>
  <url>
    <loc>https://dulhanbd.com/return</loc>
    <changefreq>monthly</changefreq>
    <priority>0.5</priority>
  </url>
</urlset>`;
      
      res.header('Content-Type', 'application/xml');
      res.send(sitemap);
    } catch (e) {
      res.status(500).end();
    }
  });

  app.get('/robots.txt', (req, res) => {
    const robots = `User-agent: *
Allow: /

Sitemap: https://dulhanbd.com/sitemap.xml`;
    res.header('Content-Type', 'text/plain');
    res.send(robots);
  });

  let vite: any;
  if (!isProd) {
    vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath, { index: false })); // Disable default index mapping
  }

  // Intercept all routes to serve index.html with potentially injected meta tags
  app.get('*all', async (req, res) => {
    try {
      const url = req.originalUrl;
      
      let template = '';
      if (!isProd) {
        template = fs.readFileSync(path.resolve('index.html'), 'utf-8');
        template = await vite.transformIndexHtml(url, template);
      } else {
        template = fs.readFileSync(path.join(process.cwd(), 'dist', 'index.html'), 'utf-8');
      }

      // Check if it's a product page request
      const urlWithoutQuery = url.split('?')[0];
      const segments = urlWithoutQuery.split('/').filter(Boolean);
      const fullUrl = `https://${req.get('host')}${urlWithoutQuery}`;
      
      const siteSettings = await getSiteSettings();
      let metaTitle = siteSettings.siteTitle;
      let metaDescription = siteSettings.siteDescription;
      let metaImage = siteSettings.ogImage || 'https://lh3.googleusercontent.com/d/1Y9SrxGk62MAgjl4BFrAYePj_ktLklIea';
      let isProduct = false;
      let productPrice = '0';
      
      if (segments[0] === 'product' && segments.length >= 2) {
        const productId = segments[segments.length - 1]; // last segment is the ID
        const product = await getProduct(productId);
        
        if (product) {
          isProduct = true;
          metaTitle = product.name;
          metaDescription = product.description || product.name;
          metaImage = formatImageUrl(product.image) || metaImage;
          productPrice = (product as any).price || '1000';
        }
      }

      const safeName = escapeHtml(metaTitle);
      const safeDesc = escapeHtml(metaDescription);
      const safeImage = escapeHtml(metaImage);

      // Inject meta tags for Facebook and Twitter
      let metaTags = `
        <meta property="og:site_name" content="Dulhan BD" />
        <meta property="og:title" content="${safeName}" />
        <meta property="og:description" content="${safeDesc}" />
        ${safeImage ? `
        <meta property="og:image" content="${safeImage}" />
        <meta property="og:image:secure_url" content="${safeImage}" />
        <meta property="og:image:type" content="image/jpeg" />
        ` : ''}
        <meta property="og:url" content="${fullUrl}" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="${safeName}" />
        <meta name="twitter:description" content="${safeDesc}" />
        ${safeImage ? `<meta name="twitter:image" content="${safeImage}" />` : ''}
      `;

      if (isProduct) {
         metaTags += `
            <meta property="og:type" content="product" />
            <meta property="product:price:amount" content="${productPrice}" />
            <meta property="product:price:currency" content="BDT" />
            <script type="application/ld+json">
            {
              "@context": "https://schema.org/",
              "@type": "Product",
              "name": "${safeName}",
              "image": [
                "${safeImage}"
              ],
              "description": "${safeDesc}",
              "brand": {
                "@type": "Brand",
                "name": "Dulhan BD"
              },
              "offers": {
                "@type": "Offer",
                "url": "${fullUrl}",
                "priceCurrency": "BDT",
                "price": "${productPrice}",
                "availability": "https://schema.org/InStock",
                "itemCondition": "https://schema.org/NewCondition"
              }
            }
            </script>
         `;
      } else {
         metaTags += `
            <meta property="og:type" content="website" />
         `;
      }
      
      template = template.replace('</head>', `${metaTags}\n</head>`);
      
      // Inject Google Tag Manager server-side if configured
      if (siteSettings.gtmId) {
        const gtmScript = `
        <!-- Google Tag Manager -->
        <script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
        new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
        j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
        'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
        })(window,document,'script','dataLayer','${siteSettings.gtmId}');</script>
        <!-- End Google Tag Manager -->
        `;
        template = template.replace('<head>', `<head>${gtmScript}`);

        const gtmNoscript = `
        <!-- Google Tag Manager (noscript) -->
        <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${siteSettings.gtmId}"
        height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
        <!-- End Google Tag Manager (noscript) -->
        `;
        template = template.replace('<body>', `<body>${gtmNoscript}`);
      }
      
      // Update HTML title
      template = template.replace(/<title>(.*?)<\/title>/, `<title>${safeName}</title>`);

      res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
    } catch (e: any) {
      if (!isProd && vite) {
        vite.ssrFixStacktrace(e);
      }
      console.error(e);
      res.status(500).end(e.message);
    }
  });

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
