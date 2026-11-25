/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { collection, doc, onSnapshot, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_HERO_SLIDES,
  DEFAULT_PROMO_CARDS,
  DEFAULT_SIGNATURE_BANNER,
  DEFAULT_TESTIMONIALS,
  StoreCategory,
} from '../constants/storeDefaults';

export interface HomeSettings {
  heroSlides?: Array<{ image: string; link?: string }>;
  topBanners?: Array<{ image: string; link?: string; title?: string }>;
  categoryBanners?: any[];
  promoBanners?: any[];
  signatureBanner?: {
    image?: string;
    badge?: string;
    title?: string;
    description?: string;
    primaryCtaText?: string;
    primaryCtaLink?: string;
    secondaryCtaText?: string;
    secondaryCtaLink?: string;
  };
  videoUrl?: string;
  stats?: { customers?: string; districts?: string; rating?: string };
  promoCards?: Array<{ image: string; link?: string; title?: string }>;
  [key: string]: any;
}

export interface SiteSettings {
  helplinePhone?: string;
  whatsappNumber?: string;
  supportEmail?: string;
  facebookUrl?: string;
  youtubeUrl?: string;
  headerLogo?: string;
  footerLogo?: string;
  pixelId?: string;
  gtmId?: string;
  capiToken?: string;
  siteTitle?: string;
  siteDescription?: string;
  ogImage?: string;
  deliveryChargeInside?: number;
  deliveryChargeOutside?: number;
  bkashDiscountPercentage?: number;
  bkashNumber?: string;
  [key: string]: any;
}

export interface LandingPageData {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  bannerImage?: string;
  mode: 'single' | 'multi';
  productIds: string[];
  hideDistractions?: boolean;
  isActive?: boolean;
  ctaText?: string;
  highlights?: string[];
}

interface DataContextType {
  products: any[];
  categories: StoreCategory[];
  landingPages: LandingPageData[];
  homeSettings: HomeSettings;
  siteSettings: SiteSettings;
  testimonials: any[];
  loadingProducts: boolean;
  loadingSettings: boolean;
  getProductById: (id: string) => any;
  getProductBySlugOrId: (slugOrId: string) => any;
  getLandingPageBySlug: (slug: string) => LandingPageData | undefined;
  refreshProducts: () => Promise<void>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

const defaultHomeSettings: HomeSettings = {
  heroSlides: DEFAULT_HERO_SLIDES,
  topBanners: [],
  categoryBanners: [],
  promoBanners: [],
  signatureBanner: DEFAULT_SIGNATURE_BANNER,
  videoUrl: '',
  stats: { customers: '12,000+', districts: '64', rating: '4.9' },
  promoCards: DEFAULT_PROMO_CARDS,
};

const defaultSiteSettings: SiteSettings = {
  helplinePhone: '+880 1837-639776',
  whatsappNumber: '01837639776',
  supportEmail: 'dulhanbd11@gmail.com',
  facebookUrl: 'https://www.facebook.com/dulhanbd1',
  youtubeUrl: 'https://www.youtube.com/@dulhan-bd',
  headerLogo: '',
  footerLogo: '',
  pixelId: '',
  gtmId: '',
  capiToken: '',
  siteTitle: 'Dulhan BD - Fashion, Winter Wear & Bags Store in Bangladesh',
  siteDescription:
    'Dulhan BD (dulhanbd.com) offers premium multi-style hoodies, knit sweaters, backpacks, travel duffel bags, shoulder & office bags in Bangladesh.',
  ogImage: '',
  deliveryChargeInside: 70,
  deliveryChargeOutside: 120,
  bkashDiscountPercentage: 10,
  bkashNumber: '01580739209',
};

const getCachedJson = <T,>(key: string, fallback: T): T => {
  try {
    const item = sessionStorage.getItem(key);
    return item ? JSON.parse(item) : fallback;
  } catch {
    return fallback;
  }
};

const setCachedJson = (key: string, val: any) => {
  try {
    sessionStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore storage quota errors
  }
};

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<any[]>(() => getCachedJson('dulhan_cached_products_v2', []));
  const [categories, setCategories] = useState<StoreCategory[]>(() =>
    getCachedJson('dulhan_cached_categories_v2', DEFAULT_CATEGORIES)
  );
  const [landingPages, setLandingPages] = useState<LandingPageData[]>(() =>
    getCachedJson('dulhan_cached_landing_pages_v2', [])
  );
  const [homeSettings, setHomeSettings] = useState<HomeSettings>(() =>
    getCachedJson('dulhan_cached_home_settings_v2', defaultHomeSettings)
  );
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(() =>
    getCachedJson('dulhan_cached_site_settings_v2', defaultSiteSettings)
  );
  const [testimonials, setTestimonials] = useState<any[]>(() =>
    getCachedJson('dulhan_cached_testimonials_v2', DEFAULT_TESTIMONIALS)
  );

  const [loadingProducts, setLoadingProducts] = useState<boolean>(() => products.length === 0);
  const [loadingSettings] = useState<boolean>(false);

  // 1. Products listener
  useEffect(() => {
    const unsubProducts = onSnapshot(
      collection(db, 'products'),
      (snapshot) => {
        const data = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        setProducts(data);
        setCachedJson('dulhan_cached_products_v2', data);
        setLoadingProducts(false);
      },
      (err) => {
        console.warn('Products listener fallback:', err);
        getDocs(collection(db, 'products'))
          .then((snapshot) => {
            const data = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
            setProducts(data);
            setCachedJson('dulhan_cached_products_v2', data);
            setLoadingProducts(false);
          })
          .catch(console.error);
      }
    );
    return () => unsubProducts();
  }, []);

  // 2. Categories listener (dynamic categories from Firestore, enriched with subCategories & banner defaults)
  useEffect(() => {
    const unsubCategories = onSnapshot(
      collection(db, 'categories'),
      (snapshot) => {
        if (!snapshot.empty) {
          const data = snapshot.docs
            .map((d) => {
              const raw = d.data() as Partial<StoreCategory>;
              const fallbackMatch = DEFAULT_CATEGORIES.find(
                (def) =>
                  def.slug === raw.slug ||
                  def.id === d.id ||
                  def.name.toLowerCase() === String(raw.name || '').toLowerCase()
              );
              return {
                ...(fallbackMatch || {}),
                ...raw,
                id: d.id,
                bannerImage: raw.bannerImage || fallbackMatch?.bannerImage || raw.image || '',
                subCategories:
                  Array.isArray(raw.subCategories) && raw.subCategories.length > 0
                    ? raw.subCategories
                    : fallbackMatch?.subCategories || [],
              } as StoreCategory;
            })
            .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
          setCategories(data);
          setCachedJson('dulhan_cached_categories_v2', data);
        } else {
          setCategories(DEFAULT_CATEGORIES);
          setCachedJson('dulhan_cached_categories_v2', DEFAULT_CATEGORIES);
        }
      },
      (err) => {
        console.warn('Categories listener fallback:', err);
      }
    );
    return () => unsubCategories();
  }, []);

  // 3. Landing Pages listener
  useEffect(() => {
    const unsubLP = onSnapshot(
      collection(db, 'landing_pages'),
      (snapshot) => {
        const data = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as LandingPageData));
        setLandingPages(data);
        setCachedJson('dulhan_cached_landing_pages_v2', data);
      },
      (err) => {
        console.warn('Landing pages listener fallback:', err);
      }
    );
    return () => unsubLP();
  }, []);

  // 4. Home Settings listener
  useEffect(() => {
    const unsubHome = onSnapshot(
      doc(db, 'settings', 'home'),
      (docSnap) => {
        if (docSnap.exists()) {
          const raw = docSnap.data();
          if (raw && raw.data) {
            const d = raw.data;
            const slides =
              Array.isArray(d.heroSlides) && d.heroSlides.length > 0
                ? d.heroSlides
                : Array.isArray(d.topBanners) && d.topBanners.length > 0
                ? d.topBanners.map((b: any) => ({ image: b.image, link: b.link }))
                : DEFAULT_HERO_SLIDES;

            const merged: HomeSettings = {
              ...defaultHomeSettings,
              ...d,
              heroSlides: slides,
              signatureBanner: {
                ...DEFAULT_SIGNATURE_BANNER,
                ...(d.signatureBanner || {}),
              },
              promoCards:
                Array.isArray(d.promoCards) && d.promoCards.some((c: any) => c?.image)
                  ? d.promoCards
                  : DEFAULT_PROMO_CARDS,
              stats: { ...defaultHomeSettings.stats, ...(d.stats || {}) },
            };
            setHomeSettings(merged);
            setCachedJson('dulhan_cached_home_settings_v2', merged);
          }
        }
      },
      console.error
    );
    return () => unsubHome();
  }, []);

  // 5. Site Settings listener
  useEffect(() => {
    const unsubSite = onSnapshot(
      doc(db, 'settings', 'site_settings'),
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          const merged = { ...defaultSiteSettings, ...data };
          setSiteSettings(merged);
          setCachedJson('dulhan_cached_site_settings_v2', merged);
        }
      },
      console.error
    );
    return () => unsubSite();
  }, []);

  // 6. Testimonials listener
  useEffect(() => {
    const unsubTestimonials = onSnapshot(
      collection(db, 'testimonials'),
      (snapshot) => {
        if (!snapshot.empty) {
          const data = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
          setTestimonials(data);
          setCachedJson('dulhan_cached_testimonials_v2', data);
        } else {
          setTestimonials(DEFAULT_TESTIMONIALS);
        }
      },
      console.error
    );
    return () => unsubTestimonials();
  }, []);

  const getProductById = useCallback(
    (id: string) => {
      return products.find((p) => p.id === id);
    },
    [products]
  );

  const getProductBySlugOrId = useCallback(
    (slugOrId: string) => {
      if (!slugOrId) return undefined;
      const trimmed = slugOrId.trim();
      const lower = trimmed.toLowerCase();
      return (
        products.find((p) => typeof p.slug === 'string' && p.slug.toLowerCase() === lower) ||
        products.find(
          (p) =>
            Array.isArray(p.legacySlugs) &&
            p.legacySlugs.some((ls: any) => typeof ls === 'string' && ls.toLowerCase() === lower)
        ) ||
        products.find((p) => p.id === trimmed)
      );
    },
    [products]
  );

  const getLandingPageBySlug = useCallback(
    (slug: string) => {
      return landingPages.find((lp) => lp.slug.toLowerCase() === slug.toLowerCase());
    },
    [landingPages]
  );

  const refreshProducts = useCallback(async () => {
    const snapshot = await getDocs(collection(db, 'products'));
    const data = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    setProducts(data);
    setCachedJson('dulhan_cached_products_v2', data);
  }, []);

  return (
    <DataContext.Provider
      value={{
        products,
        categories,
        landingPages,
        homeSettings,
        siteSettings,
        testimonials,
        loadingProducts,
        loadingSettings,
        getProductById,
        getProductBySlugOrId,
        getLandingPageBySlug,
        refreshProducts,
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};
