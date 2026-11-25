/* eslint-disable @typescript-eslint/no-explicit-any */

const BENGALI_WORD_MAP: Record<string, string> = {
  // Categories & garment types
  'কাশ্মীরি': 'kashmiri',
  'সোয়েটার': 'sweater',
  'সুয়েটার': 'sweater',
  'হুডি': 'hoodie',
  'পনচো': 'poncho',
  'পঞ্চো': 'poncho',
  'ব্যাগ': 'bag',
  'হ্যান্ডব্যাগ': 'handbag',
  'শোল্ডার': 'shoulder',
  'ক্রসবডি': 'crossbody',
  'ব্যাকপ্যাক': 'backpack',
  'টোট': 'tote',
  'শার্ট': 'shirt',
  'টি-শার্ট': 't-shirt',
  'প্যান্ট': 'pants',
  'ট্রাউজার': 'trouser',
  'জ্যাকেট': 'jacket',
  'কার্ডিগান': 'cardigan',
  'কোট': 'coat',
  'কুর্তি': 'kurti',
  'টপস': 'tops',
  'টিউনিক': 'tunic',
  'শাড়ি': 'saree',
  'ওড়না': 'orna',
  'শাল': 'shawl',
  'স্কার্ফ': 'scarf',
  'ঘড়ি': 'watch',
  'ওয়াচ': 'watch',
  'ওয়ালেট': 'wallet',
  'সানগ্লাস': 'sunglass',
  'জুয়েলারি': 'jewelry',
  'নেকলেস': 'necklace',
  'ব্রেসলেট': 'bracelet',
  'ইয়াররিং': 'earrings',
  'কানের': 'ear',
  'দুল': 'earrings',
  'হার': 'necklace',
  'চুড়ি': 'bracelet',
  'আংটি': 'ring',
  'রিং': 'ring',
  // Colors & patterns
  'সাদা': 'white',
  'হোয়াইট': 'white',
  'কালো': 'black',
  'ব্ল্যাক': 'black',
  'লাল': 'red',
  'রেড': 'red',
  'নীল': 'blue',
  'ব্লু': 'blue',
  'নেভি': 'navy',
  'সবুজ': 'green',
  'গ্রিন': 'green',
  'অলিভ': 'olive',
  'হলুদ': 'yellow',
  'ইয়েলো': 'yellow',
  'গোলাপি': 'pink',
  'পিংক': 'pink',
  'পিঙ্ক': 'pink',
  'ব্লাশ': 'blush',
  'বেইজ': 'beige',
  'ক্রিম': 'cream',
  'অফ-হোয়াইট': 'off-white',
  'গ্রে': 'grey',
  'সোনালি': 'gold',
  'গোল্ড': 'gold',
  'গোল্ডেন': 'golden',
  'সিলভার': 'silver',
  'মেরুন': 'maroon',
  'ব্রাউন': 'brown',
  'বাদামি': 'brown',
  'পার্পল': 'purple',
  'ল্যাভেন্ডার': 'lavender',
  'অরেঞ্জ': 'orange',
  'কমলা': 'orange',
  'স্ট্রাইপ': 'stripe',
  'স্ট্রাইপড': 'striped',
  'জিওমেট্রিক': 'geometric',
  'ফ্লোরাল': 'floral',
  'প্রিন্ট': 'print',
  'প্রিন্টেড': 'printed',
  'চেক': 'check',
  'সলিড': 'solid',
  // Common modifiers & adjectives
  'অ্যান্ড': 'and',
  'এন্ড': 'and',
  'এবং': 'and',
  'ও': 'and',
  'উইথ': 'with',
  'সহ': 'with',
  'লাইট': 'light',
  'ডার্ক': 'dark',
  'সফট': 'soft',
  'প্রিমিয়াম': 'premium',
  'লাক্সারি': 'luxury',
  'স্টাইলিশ': 'stylish',
  'এলিগ্যান্ট': 'elegant',
  'ক্লাসিক': 'classic',
  'সিম্পল': 'simple',
  'কম্ফোর্টেবল': 'comfortable',
  'নতুন': 'new',
  'নিউ': 'new',
  'অফার': 'offer',
  'কালেকশন': 'collection',
  'উইন্টার': 'winter',
  'শীতের': 'winter',
  'মেয়েদের': 'womens',
  'মহিলাদের': 'womens',
  'উইমেনস': 'womens',
  'ছেলেদের': 'mens',
  'ফ্যাশন': 'fashion',
  'ডিজাইন': 'design',
  'ডিজাইনার': 'designer',
  'কালার': 'color',
  'কটন': 'cotton',
  'উল': 'wool',
  'উলের': 'wool',
  'ভেলভেট': 'velvet',
  'সিল্ক': 'silk',
  'লেদার': 'leather',
  'নিট': 'knit',
  'ওভারসাইজ': 'oversized',
  'ওভারসাইজড': 'oversized',
  'লং': 'long',
  'শর্ট': 'short',
  'হাই': 'high',
  'নেক': 'neck',
  'ফুল': 'full',
  'স্লিভ': 'sleeve',
};

const BENGALI_CHAR_MAP: Record<string, string> = {
  'অ': 'o', 'আ': 'a', 'ই': 'i', 'ঈ': 'ee', 'উ': 'u', 'ঊ': 'u', 'ঋ': 'ri',
  'এ': 'e', 'ঐ': 'oi', 'ও': 'o', 'ঔ': 'ou',
  'া': 'a', 'ি': 'i', 'ী': 'ee', 'ু': 'u', 'ূ': 'u', 'ৃ': 'ri',
  'ে': 'e', 'ৈ': 'oi', 'ো': 'o', 'ৌ': 'ou',
  'ক': 'k', 'খ': 'kh', 'গ': 'g', 'ঘ': 'gh', 'ঙ': 'ng',
  'চ': 'ch', 'ছ': 'chh', 'জ': 'j', 'ঝ': 'jh', 'ঞ': 'n',
  'ট': 't', 'ঠ': 'th', 'ড': 'd', 'ঢ': 'dh', 'ণ': 'n',
  'ত': 't', 'থ': 'th', 'দ': 'd', 'ধ': 'dh', 'ন': 'n',
  'প': 'p', 'ফ': 'f', 'ব': 'b', 'ভ': 'bh', 'ম': 'm',
  'য': 'j', 'র': 'r', 'ল': 'l', 'শ': 'sh', 'ষ': 'sh', 'স': 's', 'হ': 'h',
  'ড়': 'r', 'ঢ়': 'rh', 'য়': 'y', 'ৎ': 't', 'ং': 'ng', 'ঃ': 'h', 'ঁ': '',
  '্': '', '়': '', '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
  '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
};

function normalizeBengaliNfc(input: string): string {
  return input
    .normalize('NFC')
    .replace(/\u09AF\u09BC/g, 'য়')
    .replace(/\u09A1\u09BC/g, 'ড়')
    .replace(/\u09A2\u09BC/g, 'ঢ়');
}

function transliterateToEnglish(input: string): string {
  if (!input) return '';
  let result = normalizeBengaliNfc(input);

  // Replace longest known Bengali fashion/color words first for clean English slugs
  const sortedWords = Object.keys(BENGALI_WORD_MAP).sort((a, b) => b.length - a.length);
  for (const bn of sortedWords) {
    if (result.includes(bn)) {
      result = result.split(bn).join(` ${BENGALI_WORD_MAP[bn]} `);
    }
  }

  // Handle common conjuncts (য-ফলা, ব-ফলা, র-ফলা) cleanly before char-by-char fallback
  result = result
    .replace(/্য/g, 'y')
    .replace(/্র/g, 'r')
    .replace(/্ব/g, 'w');

  let out = '';
  for (const ch of result) {
    if (ch in BENGALI_CHAR_MAP) {
      out += BENGALI_CHAR_MAP[ch];
    } else {
      out += ch;
    }
  }
  return out;
}

/**
 * Generates a strict English lowercase, hyphenated SEO-friendly slug ([a-z0-9-]).
 */
export function generateEnglishSlug(text: string, fallback = 'item'): string {
  if (!text) return fallback;
  const transliterated = transliterateToEnglish(String(text));
  const slug = transliterated
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’"`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');

  return slug || fallback;
}

/**
 * Backward-compatible alias that now enforces clean English lowercase SEO slugs.
 */
export function generateSlug(text: string): string {
  return generateEnglishSlug(text, 'item');
}

/**
 * Ensures a product slug does not collide with any existing product's `slug` or `legacySlugs`.
 */
export function ensureUniqueProductSlug(
  desiredSlug: string,
  allProducts: Array<{ id?: string; slug?: string; legacySlugs?: string[] }>,
  currentProductId?: string
): string {
  const base = generateEnglishSlug(desiredSlug, 'product');
  const usedSlugs = new Set<string>();

  for (const p of allProducts) {
    if (currentProductId && p.id === currentProductId) continue;
    if (typeof p.slug === 'string' && p.slug.trim()) {
      usedSlugs.add(p.slug.trim().toLowerCase());
    }
    if (Array.isArray(p.legacySlugs)) {
      for (const ls of p.legacySlugs) {
        if (typeof ls === 'string' && ls.trim()) {
          usedSlugs.add(ls.trim().toLowerCase());
        }
      }
    }
  }

  if (!usedSlugs.has(base)) {
    return base;
  }

  let counter = 2;
  while (usedSlugs.has(`${base}-${counter}`)) {
    counter += 1;
  }
  return `${base}-${counter}`;
}

/**
 * Builds the canonical clean product path.
 * Uses `/product/<slug>` when `product.slug` is saved; falls back to `/product/<slug>/<id>`
 * only for unmigrated legacy records that don't have `slug` in Firestore yet.
 */
export function getProductPath(product: { id?: string; name?: string; slug?: string } | null | undefined): string {
  if (!product) return '/shop';
  const savedSlug = typeof product.slug === 'string' ? product.slug.trim().toLowerCase() : '';
  if (savedSlug) {
    return `/product/${savedSlug}`;
  }
  const derived = generateEnglishSlug(product.name || '', 'product');
  if (product.id) {
    return `/product/${derived}/${product.id}`;
  }
  return `/product/${derived}`;
}
