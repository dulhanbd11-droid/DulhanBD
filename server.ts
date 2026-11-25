import express from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import firebaseConfig from './firebase-applet-config.json';
import {
  normalizePhoneInput,
  normalizeDigitsOnly,
  validateBangladeshPhone,
  validateCustomerName,
  validateCustomerAddress,
  validateBkashTrxId,
} from './src/utils/orderValidation';

const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
const FIRESTORE_DB_ID = firebaseConfig.firestoreDatabaseId || '(default)';
const FIRESTORE_BASE_URL = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/${FIRESTORE_DB_ID}/documents`;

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

async function getSiteSettings() {
  try {
    const res = await fetch(`${FIRESTORE_BASE_URL}/settings/site_settings`);
    if (res.ok) {
      const data: any = await res.json();
      if (data.fields) {
        const readNum = (field: any, fallback: number) => {
          if (!field) return fallback;
          if (field.integerValue !== undefined) return Number(field.integerValue);
          if (field.doubleValue !== undefined) return Number(field.doubleValue);
          return fallback;
        };
        const readBool = (field: any, fallback: boolean) => {
          if (!field || field.booleanValue === undefined) return fallback;
          return Boolean(field.booleanValue);
        };
        return {
          siteTitle: data.fields.siteTitle?.stringValue || 'Dulhan BD - Winter Collection, Bags, Fashion Accessories & Jewelry',
          siteDescription: data.fields.siteDescription?.stringValue || 'Dulhan BD (dulhanbd.com) - Premium Winter Collection (Kashmiri Sweater, Hoodie, Poncho), Bags, Fashion Accessories & Jewelry in Bangladesh.',
          ogImage: data.fields.ogImage?.stringValue || '',
          pixelId: data.fields.pixelId?.stringValue || null,
          capiToken: data.fields.capiToken?.stringValue || null,
          gtmId: data.fields.gtmId?.stringValue || null,
          antiFakeEnabled: readBool(data.fields.antiFakeEnabled, true),
          requireCaptcha: readBool(data.fields.requireCaptcha, false),
          orderCooldownMinutes: readNum(data.fields.orderCooldownMinutes, 10),
          maxPendingOrdersPerPhone: readNum(data.fields.maxPendingOrdersPerPhone, 2),
          maxOrdersPerIpPerHour: readNum(data.fields.maxOrdersPerIpPerHour, 3),
        };
      }
    }
  } catch(e) {
    console.error('Error fetching site settings from firestore:', e);
  }
  return {
    siteTitle: 'Dulhan BD - Winter Collection, Bags, Fashion Accessories & Jewelry',
    siteDescription: 'Dulhan BD (dulhanbd.com) - Premium Winter Collection (Kashmiri Sweater, Hoodie, Poncho), Bags, Fashion Accessories & Jewelry in Bangladesh.',
    ogImage: '',
    pixelId: null,
    capiToken: null,
    gtmId: null,
    antiFakeEnabled: true,
    requireCaptcha: false,
    orderCooldownMinutes: 10,
    maxPendingOrdersPerPhone: 2,
    maxOrdersPerIpPerHour: 3,
  };
}

async function isPhoneBlockedInFirestore(phone: string): Promise<boolean> {
  try {
    const res = await fetch(`${FIRESTORE_BASE_URL}/settings/blocked_phones`);
    if (res.ok) {
      const data: any = await res.json();
      const blockedMap = data?.fields?.phones?.mapValue?.fields;
      if (blockedMap && blockedMap[phone]) {
        return true;
      }
    }
    return false;
  } catch (e) {
    console.error('Error checking blocked phone:', e);
    return false;
  }
}

const ENGLISH_TO_BENGALI_DIGITS: Record<string, string> = {
  '0': '০',
  '1': '১',
  '2': '২',
  '3': '৩',
  '4': '৪',
  '5': '৫',
  '6': '৬',
  '7': '৭',
  '8': '৮',
  '9': '৯',
};

function toBengaliNumber(num: number): string {
  return String(num).replace(/\d/g, (d) => ENGLISH_TO_BENGALI_DIGITS[d] ?? d);
}

function getClientIp(req: express.Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded.length > 0) {
    return forwarded[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

const challengeStore = new Map<string, { answer: number; createdAt: number; ip: string }>();
const orderTokenStore = new Map<string, { phone: string; ip: string; expiresAt: number }>();
const ipOrderHistory = new Map<string, number[]>();
const phoneOrderHistory = new Map<string, number[]>();
const verifyAttemptHistory = new Map<string, number[]>();

function pruneAntiFakeStores() {
  const now = Date.now();
  for (const [id, item] of challengeStore.entries()) {
    if (now - item.createdAt > 15 * 60 * 1000) challengeStore.delete(id);
  }
  for (const [token, item] of orderTokenStore.entries()) {
    if (now > item.expiresAt) orderTokenStore.delete(token);
  }
  for (const [ip, times] of ipOrderHistory.entries()) {
    const recent = times.filter((t) => now - t < 2 * 60 * 60 * 1000);
    if (recent.length === 0) ipOrderHistory.delete(ip);
    else ipOrderHistory.set(ip, recent);
  }
  for (const [phone, times] of phoneOrderHistory.entries()) {
    const recent = times.filter((t) => now - t < 2 * 60 * 60 * 1000);
    if (recent.length === 0) phoneOrderHistory.delete(phone);
    else phoneOrderHistory.set(phone, recent);
  }
  for (const [ip, times] of verifyAttemptHistory.entries()) {
    const recent = times.filter((t) => now - t < 5 * 60 * 1000);
    if (recent.length === 0) verifyAttemptHistory.delete(ip);
    else verifyAttemptHistory.set(ip, recent);
  }
}

async function getProduct(id: string) {
  try {
    const res = await fetch(`${FIRESTORE_BASE_URL}/products/${encodeURIComponent(id)}`);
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
  return null;
}

async function startServer() {
  const app = express();
  const PORT = process.env.PORT || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.use(express.json());

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/anti-fake/challenge', (req, res) => {
    pruneAntiFakeStores();
    const ip = getClientIp(req);
    const a = Math.floor(Math.random() * 9) + 1;
    const b = Math.floor(Math.random() * 9) + 1;
    const challengeId = crypto.randomBytes(16).toString('hex');
    challengeStore.set(challengeId, {
      answer: a + b,
      createdAt: Date.now(),
      ip,
    });
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      challengeId,
      question: `${toBengaliNumber(a)} + ${toBengaliNumber(b)} = ?`,
    });
  });

  app.post('/api/anti-fake/verify-order', async (req, res) => {
    try {
      pruneAntiFakeStores();
      const ip = getClientIp(req);
      const now = Date.now();

      // Prevent brute-forcing the verification endpoint
      const attempts = (verifyAttemptHistory.get(ip) || []).filter((t) => now - t < 5 * 60 * 1000);
      if (attempts.length >= 20) {
        return res.status(429).json({
          allowed: false,
          error: 'অতিরিক্ত চেষ্টা করা হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।',
        });
      }
      attempts.push(now);
      verifyAttemptHistory.set(ip, attempts);

      const {
        customerName = '',
        customerPhone = '',
        customerAddress = '',
        paymentMethod = '',
        trxId = '',
        honeypot = '',
        challengeId = '',
        captchaAnswer = '',
      } = req.body || {};

      // 1. Honeypot guard
      if (typeof honeypot === 'string' && honeypot.trim().length > 0) {
        return res.status(400).json({
          allowed: false,
          error: 'অবৈধ অনুরোধ শনাক্ত করা হয়েছে।',
        });
      }

      // 2. Strict 11-digit BD phone & customer input validation
      const cleanPhone = normalizePhoneInput(String(customerPhone));
      const phoneCheck = validateBangladeshPhone(cleanPhone);
      if (!phoneCheck.valid) {
        return res.status(400).json({
          allowed: false,
          error: phoneCheck.error || 'সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন।',
        });
      }

      const nameCheck = validateCustomerName(String(customerName));
      if (!nameCheck.valid) {
        return res.status(400).json({
          allowed: false,
          error: nameCheck.error || 'সঠিক নাম লিখুন।',
        });
      }

      const addressCheck = validateCustomerAddress(String(customerAddress));
      if (!addressCheck.valid) {
        return res.status(400).json({
          allowed: false,
          error: addressCheck.error || 'সঠিক ঠিকানা লিখুন।',
        });
      }

      if (paymentMethod === 'bkash') {
        const trxCheck = validateBkashTrxId(String(trxId));
        if (!trxCheck.valid) {
          return res.status(400).json({
            allowed: false,
            error: trxCheck.error || 'সঠিক বিকাশ TrxID দিন।',
          });
        }
      }

      // 3. Blocked phone database check
      const isBlocked = await isPhoneBlockedInFirestore(cleanPhone);
      if (isBlocked) {
        return res.status(403).json({
          allowed: false,
          error: 'দুঃখিত, এই মোবাইল নম্বরটি থেকে অর্ডার করা সাময়িকভাবে বন্ধ রয়েছে।',
        });
      }

      // 4. Settings-driven anti-fake protections
      const settings = await getSiteSettings();
      if (settings.antiFakeEnabled) {
        const cooldownMs = Math.max(1, settings.orderCooldownMinutes) * 60 * 1000;

        // Check same phone cooldown
        const phoneTimes = (phoneOrderHistory.get(cleanPhone) || []).filter((t) => now - t < cooldownMs);
        if (phoneTimes.length > 0) {
          const waitMins = Math.ceil((cooldownMs - (now - phoneTimes[phoneTimes.length - 1])) / 60000);
          return res.status(429).json({
            allowed: false,
            error: `একই নম্বর থেকে কিছুক্ষণ পর পর অর্ডার করা যাবে না। অনুগ্রহ করে ${waitMins} মিনিট পর চেষ্টা করুন।`,
          });
        }

        // Check IP cooldown & hourly IP cap
        const ipTimesAll = (ipOrderHistory.get(ip) || []).filter((t) => now - t < 60 * 60 * 1000);
        const recentIp = ipTimesAll.filter((t) => now - t < Math.min(cooldownMs, 3 * 60 * 1000));
        if (recentIp.length > 0) {
          return res.status(429).json({
            allowed: false,
            error: 'খুব দ্রুত একাধিক অর্ডার করা যাবে না। অনুগ্রহ করে কয়েক মিনিট অপেক্ষা করুন।',
          });
        }
        if (ipTimesAll.length >= Math.max(1, settings.maxOrdersPerIpPerHour)) {
          return res.status(429).json({
            allowed: false,
            error: 'এই ডিভাইস/নেটওয়ার্ক থেকে ঘণ্টায় সর্বোচ্চ অর্ডার সীমা পূর্ণ হয়েছে। কিছুক্ষণ পর চেষ্টা করুন।',
          });
        }

        // Validate math captcha when challengeId is provided (e.g. landing page) or explicitly required
        if (challengeId || settings.requireCaptcha) {
          const challenge = challengeStore.get(String(challengeId));
          if (!challenge) {
            return res.status(400).json({
              allowed: false,
              refreshChallenge: true,
              error: 'নিরাপত্তা যাচাইয়ের মেয়াদ শেষ হয়েছে। নতুন প্রশ্ন সমাধান করে আবার চেষ্টা করুন।',
            });
          }
          if (now - challenge.createdAt < 2000) {
            return res.status(400).json({
              allowed: false,
              error: 'অনুগ্রহ করে ফর্মের তথ্য সঠিকভাবে দেখে তারপর অর্ডার কনফার্ম করুন।',
            });
          }
          const cleanAnswer = normalizeDigitsOnly(String(captchaAnswer));
          if (!cleanAnswer || Number(cleanAnswer) !== challenge.answer) {
            return res.status(400).json({
              allowed: false,
              error: 'নিরাপত্তা যাচাইয়ের উত্তর সঠিক নয়। সঠিক যোগফল লিখুন।',
            });
          }
          challengeStore.delete(String(challengeId));
        }
      }

      const orderToken = crypto.randomBytes(16).toString('hex');
      orderTokenStore.set(orderToken, {
        phone: cleanPhone,
        ip,
        expiresAt: now + 2 * 60 * 1000,
      });

      res.json({
        allowed: true,
        orderToken,
        normalizedPhone: cleanPhone,
      });
    } catch (e: any) {
      console.error('Anti-fake verify error:', e);
      res.status(500).json({
        allowed: false,
        error: 'সার্ভার যাচাইয়ে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
      });
    }
  });

  app.post('/api/anti-fake/record-order', (req, res) => {
    try {
      const { orderToken, customerPhone } = req.body || {};
      const tokenData = orderToken ? orderTokenStore.get(String(orderToken)) : null;
      if (!tokenData) {
        return res.status(400).json({ recorded: false });
      }
      orderTokenStore.delete(String(orderToken));

      const now = Date.now();
      const phone = normalizePhoneInput(String(customerPhone || tokenData.phone));
      const ip = tokenData.ip || getClientIp(req);

      const ipTimes = ipOrderHistory.get(ip) || [];
      ipTimes.push(now);
      ipOrderHistory.set(ip, ipTimes);

      if (phone) {
        const phoneTimes = phoneOrderHistory.get(phone) || [];
        phoneTimes.push(now);
        phoneOrderHistory.set(phone, phoneTimes);
      }

      res.json({ recorded: true });
    } catch (e) {
      console.error('Anti-fake record error:', e);
      res.status(500).json({ recorded: false });
    }
  });

  app.post('/api/capi', async (req, res) => {
    try {
      const { eventName, data, sourceUrl } = req.body;
      const settings = await getSiteSettings();

      if (!settings.pixelId || !settings.capiToken) {
        return res.status(400).json({ error: 'CAPI not configured' });
      }

      const clientIpAddress = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
      const clientUserAgent = req.headers['user-agent'];
      
      const currentTimestamp = Math.floor(Date.now() / 1000);
      
      // Compute standard hashed data points if possible
      let user_data: any = {
        client_ip_address: typeof clientIpAddress === 'string' ? clientIpAddress.split(',')[0] : clientIpAddress,
        client_user_agent: clientUserAgent,
      };

      // Facebook requires fbp / fbc cookies. For a basic implementation, we just send what we have.
      // If we had fbp from cookie:
      // const cookies = req.headers.cookie; ... parse ...
      
      const custom_data: any = {};
      if (data?.value) custom_data.value = data.value;
      if (data?.currency) custom_data.currency = data.currency;
      if (data?.content_name) custom_data.content_name = data.content_name;
      if (data?.content_ids) custom_data.content_ids = data.content_ids;
      if (data?.content_type) custom_data.content_type = data.content_type;
      if (data?.contents) custom_data.contents = data.contents;
      if (data?.num_items) custom_data.num_items = data.num_items;

      const eventPayload = {
        data: [
          {
            event_name: eventName,
            event_time: currentTimestamp,
            event_source_url: sourceUrl || req.headers.referer || '',
            action_source: 'website',
            user_data,
            custom_data
          }
        ]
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
      let productLinks = '';
      try {
        const firestoreUrl = `${FIRESTORE_BASE_URL}/products`;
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
      let metaImage = siteSettings.ogImage || 'https://dulhanbd.com/favicon.svg';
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
