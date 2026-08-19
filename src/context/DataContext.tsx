/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { collection, doc, onSnapshot, getDocs } from 'firebase/firestore';
import { db } from '../firebase';

interface HomeSettings {
  topBanners?: any[];
  categoryBanners?: any[];
  promoBanners?: any[];
  heroTitle?: string;
  heroSubtitle?: string;
  videoUrl?: string;
  stats?: { customers?: string; districts?: string; rating?: string };
  promoCards?: any[];
  [key: string]: any;
}

interface SiteSettings {
  whatsappNumber?: string;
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
  [key: string]: any;
}

interface DataContextType {
  products: any[];
  homeSettings: HomeSettings;
  siteSettings: SiteSettings;
  testimonials: any[];
  loadingProducts: boolean;
  loadingSettings: boolean;
  getProductById: (id: string) => any;
  refreshProducts: () => Promise<void>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

// Initial default settings
const defaultHomeSettings: HomeSettings = {
  topBanners: [],
  categoryBanners: [],
  promoBanners: [],
  heroTitle: '',
  heroSubtitle: '',
  videoUrl: '',
  stats: { customers: '10000+', districts: '64', rating: '4.9★' },
  promoCards: []
};

const defaultSiteSettings: SiteSettings = {
  whatsappNumber: '01837639776',
  facebookUrl: 'https://www.facebook.com/dulhanbd1',
  youtubeUrl: 'https://www.youtube.com/@dulhan-bd',
  headerLogo: '',
  footerLogo: '',
  pixelId: '',
  gtmId: '',
  capiToken: '',
  siteTitle: 'DulhanBD - Women\'s Fashion Accessories, Jewelry & Cosmetics',
  siteDescription: 'DulhanBD - Premium women\'s bags, clutches, jewelry collections, skincare & cosmetics, watches, and gift combos in Bangladesh.',
  ogImage: '',
  deliveryChargeInside: 70,
  deliveryChargeOutside: 120,
  bkashDiscountPercentage: 10
};

// Memory & Session Cache helpers for instant 0ms transitions
const getCachedJson = (key: string, fallback: any) => {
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
    // ignore
  }
};

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<any[]>(() => getCachedJson('dulhan_cached_products', []));
  const [homeSettings, setHomeSettings] = useState<HomeSettings>(() => getCachedJson('dulhan_cached_home_settings', defaultHomeSettings));
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(() => getCachedJson('dulhan_cached_site_settings', defaultSiteSettings));
  const [testimonials, setTestimonials] = useState<any[]>(() => getCachedJson('dulhan_cached_testimonials', []));

  const [loadingProducts, setLoadingProducts] = useState<boolean>(() => products.length === 0);
  const [loadingSettings, setLoadingSettings] = useState<boolean>(false);

  // 1. Realtime / Cached listener for Products
  useEffect(() => {
    const unsubProducts = onSnapshot(collection(db, 'products'), (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setProducts(data);
      setCachedJson('dulhan_cached_products', data);
      setLoadingProducts(false);
    }, (err) => {
      console.warn('Realtime products listener error, fallback to getDocs:', err);
      getDocs(collection(db, 'products')).then((snapshot) => {
        const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setProducts(data);
        setCachedJson('dulhan_cached_products', data);
        setLoadingProducts(false);
      }).catch(console.error);
    });

    return () => unsubProducts();
  }, []);

  // 2. Realtime listener for Home Settings
  useEffect(() => {
    const unsubHome = onSnapshot(doc(db, 'settings', 'home'), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data && data.data) {
          const merged = {
            ...defaultHomeSettings,
            ...data.data,
            stats: { ...defaultHomeSettings.stats, ...(data.data.stats || {}) }
          };
          setHomeSettings(merged);
          setCachedJson('dulhan_cached_home_settings', merged);
        }
      }
    }, console.error);

    return () => unsubHome();
  }, []);

  // 3. Realtime listener for Site Settings
  useEffect(() => {
    const unsubSite = onSnapshot(doc(db, 'settings', 'site_settings'), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        const merged = { ...defaultSiteSettings, ...data };
        setSiteSettings(merged);
        setCachedJson('dulhan_cached_site_settings', merged);
      }
    }, console.error);

    return () => unsubSite();
  }, []);

  // 4. Testimonials
  useEffect(() => {
    const unsubTestimonials = onSnapshot(collection(db, 'testimonials'), (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setTestimonials(data);
      setCachedJson('dulhan_cached_testimonials', data);
    }, console.error);

    return () => unsubTestimonials();
  }, []);

  const getProductById = useCallback((id: string) => {
    return products.find(p => p.id === id);
  }, [products]);

  const refreshProducts = useCallback(async () => {
    const snapshot = await getDocs(collection(db, 'products'));
    const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    setProducts(data);
    setCachedJson('dulhan_cached_products', data);
  }, []);

  return (
    <DataContext.Provider
      value={{
        products,
        homeSettings,
        siteSettings,
        testimonials,
        loadingProducts,
        loadingSettings,
        getProductById,
        refreshProducts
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
