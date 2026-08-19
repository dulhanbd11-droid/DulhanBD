import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Send, PlayCircle, Star, Heart, Search } from 'lucide-react';
import { motion } from 'motion/react';
import { useCart } from '../context/CartContext';
import { db } from '../firebase';
import { collection, query, limit, getDocs, doc, getDoc } from 'firebase/firestore';
import SEO from '../components/SEO';
import TopBannerSlider from '../components/TopBannerSlider';
import { formatImageUrl } from '../utils/formatImage';
import { generateSlug } from '../utils/slugify';

// Categories & Subcategories from specification document
export const CATEGORIES_STRUCTURE = [
  {
    id: 'bags',
    name: 'ফ্যাশন এক্সেসরিজ (Bags & Clutches)',
    shortName: 'ফ্যাশন এক্সেসরিজ',
    subcategories: [
      'হ্যান্ডব্যাগ (Handbags)',
      'সাইড / স্লিং ব্যাগ (Side/Sling Bags)',
      'পার্টি ক্লাচ ও ওয়ালেট (Party Clutches)'
    ]
  },
  {
    id: 'jewelry',
    name: 'জুয়েলারি ও অলংকার (Jewelry Collection)',
    shortName: 'জুয়েলারি কালেকশন',
    subcategories: [
      'চুড়ি ও ব্রেসলেট (Bangles & Bracelets)',
      'কানের দুল, আংটি, চেইন ও নেকলেস',
      'নূপুর (Anklets) ও টিকলি (Maang Tikka)'
    ]
  },
  {
    id: 'skincare',
    name: 'স্কিনকেয়ার ও প্রসাধনী (Skincare & Cosmetics)',
    shortName: 'স্কিনকেয়ার ও প্রসাধনী',
    subcategories: [
      'ব্র্যান্ডের ক্রিম (নাইট/ডে), ফেসওয়াশ',
      'সিরাম, শিট মাস্ক, লিপস্টিক ও লিপবাম',
      'পারফিউম ও বডি মিস্ট'
    ]
  },
  {
    id: 'combos',
    name: 'অর্গানাইজার, ওয়াচ ও কম্বো (Extra Care & Combos)',
    shortName: 'অর্গানাইজার ও কম্বো',
    subcategories: [
      'জুয়েলারি ও মেকআপ বক্স (Organizer)',
      'খোঁপার কাঁটা, হেয়ার ক্লিপ ও লেডিস ওয়াচ',
      'রেডি পার্টি কম্বো ও স্কিনকেয়ার গিফট বক্স'
    ]
  }
];

export default function Home() {
  const navigate = useNavigate();
  const { addToCart, cart } = useCart();
  const [products, setProducts] = useState<any[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [settings, setSettings] = useState<any>({
    topBanners: [],
    categoryBanners: [],
    promoBanners: [],
    heroTitle: '',
    heroSubtitle: '',
    videoUrl: '',
    stats: { customers: '10000+', districts: '64', rating: '4.9★' },
    promoCards: []
  });
  const [testimonials, setTestimonials] = useState<any[]>([]);

  useEffect(() => {
    // Fetch Settings
    getDoc(doc(db, 'settings', 'home'))
      .then((docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data && data.data) {
            setSettings((prev: any) => ({
              ...prev,
              ...data.data,
              stats: { ...prev.stats, ...(data.data.stats || {}) }
            }));
          }
        }
      })
      .catch((err) => {
        console.error('Error fetching settings:', err);
      })
      .finally(() => {
        setLoadingSettings(false);
      });

    // Fetch Products
    const fetchProducts = async () => {
      try {
        const q = query(collection(db, 'products'), limit(8));
        const querySnapshot = await getDocs(q);
        const data = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setProducts(data);
      } catch (err) {
        console.error('Error fetching products:', err);
      } finally {
        setLoadingProducts(false);
      }
    };

    fetchProducts();

    // Fetch Testimonials
    const fetchTestimonials = async () => {
      try {
        const q = query(collection(db, 'testimonials'), limit(6));
        const querySnapshot = await getDocs(q);
        const data = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setTestimonials(data);
      } catch (err) {
        console.error('Error fetching testimonials:', err);
      }
    };
    fetchTestimonials();
  }, []);

  return (
    <div className="overflow-x-hidden bg-transparent text-gray-800 font-[sans-serif]">
      <SEO 
        url="https://dulhanbd.com"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          "name": "DulhanBD",
          "url": "https://dulhanbd.com",
          "description": "DulhanBD offers premium bags, clutches, jewelry collections, skincare & cosmetics, watches and gift combos in Bangladesh.",
          "potentialAction": {
            "@type": "SearchAction",
            "target": "https://dulhanbd.com/shop?q={search_term_string}",
            "query-input": "required name=search_term_string"
          }
        }}
      />
      {/* Main Top Banner Slider or Skeleton Loader */}
      {loadingSettings ? (
        <div className="w-full aspect-[16/7] sm:aspect-[21/8] md:aspect-[2.8/1] lg:aspect-[3.2/1] bg-gray-200 animate-pulse relative overflow-hidden flex items-center justify-center">
          <div className="text-gray-300 font-bold text-sm tracking-wider">L O A D I N G . . .</div>
        </div>
      ) : settings.topBanners && settings.topBanners.length > 0 ? (
        <TopBannerSlider banners={settings.topBanners} />
      ) : null}

      {/* Category Banners Grid */}
      {loadingSettings ? (
        <section className="py-3 sm:py-6 px-2 sm:px-4 max-w-7xl mx-auto">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="aspect-[16/10] sm:aspect-[16/9] bg-gray-200 animate-pulse rounded-xl sm:rounded-2xl" />
            ))}
          </div>
        </section>
      ) : settings.categoryBanners && settings.categoryBanners.length > 0 ? (
        <section className="py-3 sm:py-6 px-2 sm:px-4 max-w-7xl mx-auto">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
            {settings.categoryBanners.map((banner: any, idx: number) => {
              if (!banner.image) return null;
              return (
                <Link
                  key={idx}
                  to={banner.link || '/shop'}
                  className="group relative overflow-hidden rounded-xl sm:rounded-2xl shadow-sm border border-gray-100 hover:shadow-xl transition-all block bg-gray-100"
                >
                  <div className="aspect-[16/10] sm:aspect-[16/9] w-full overflow-hidden relative">
                    <img
                      src={formatImageUrl(banner.image)}
                      alt={banner.title || `Category ${idx + 1}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    {banner.title && (
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end p-2.5 sm:p-4">
                        <span className="text-white font-extrabold text-xs sm:text-sm md:text-base tracking-wide drop-shadow-md group-hover:text-accent transition-colors">
                          {banner.title}
                        </span>
                      </div>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Offer & Promo Banner Below Categories (Wide Banners like Gift Voucher) */}
      {!loadingSettings && settings.promoBanners && settings.promoBanners.length > 0 && (
        <section className="pb-4 sm:pb-6 px-2 sm:px-4 max-w-7xl mx-auto space-y-3 sm:space-y-4">
          {settings.promoBanners.map((promo: any, idx: number) => {
            if (!promo.image) return null;
            return (
              <Link
                key={idx}
                to={promo.link || '/shop'}
                className="group relative overflow-hidden rounded-xl sm:rounded-2xl shadow-md border border-gray-100 hover:shadow-xl transition-all block bg-gray-900"
              >
                <div className="aspect-[21/7] sm:aspect-[3.2/1] w-full overflow-hidden relative">
                  <img
                    src={formatImageUrl(promo.image)}
                    alt={promo.title || `Promo ${idx + 1}`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  {promo.title && (
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end p-3 sm:p-6">
                      <span className="text-white font-extrabold text-sm sm:text-xl md:text-2xl drop-shadow-md">
                        {promo.title}
                      </span>
                    </div>
                  )}
                </div>
              </Link>
            );
          })}
        </section>
      )}

      {/* Featured Products */}
      <section className="py-12 md:py-16 px-4 bg-transparent relative">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 bg-accent/10 px-3 py-1 rounded-full text-brand text-[10px] md:text-xs font-bold uppercase tracking-wider mb-2">
              আমাদের প্রোডাক্ট
            </div>
            <h2 className="text-2xl md:text-5xl font-black">আমাদের <span className="text-brand">সেরা কালেকশন</span></h2>
          </div>

          {loadingProducts ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-6">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <div key={n} className="bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-sm p-3 md:p-4 flex flex-col gap-3">
                  <div className="aspect-square bg-gray-200 animate-pulse rounded-xl" />
                  <div className="h-3 w-1/3 bg-gray-200 animate-pulse rounded" />
                  <div className="h-4 w-3/4 bg-gray-200 animate-pulse rounded" />
                  <div className="h-5 w-1/2 bg-gray-200 animate-pulse rounded mt-auto" />
                  <div className="h-9 w-full bg-gray-200 animate-pulse rounded-xl" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-3xl border border-dashed border-gray-200 max-w-md mx-auto p-6">
              <ShoppingBag className="mx-auto text-gray-300 mb-3" size={48} />
              <p className="text-gray-600 font-bold">শীঘ্রই নতুন প্রোডাক্ট যুক্ত হবে</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-6">
              {products.map((product, index) => {
                const inCart = cart.some(item => item.id === product.id);
                return (
                  <motion.div 
                    key={product.id} 
                    initial={{ opacity: 0, y: 20, scale: 0.95 }}
                    whileInView={{ opacity: 1, y: 0, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                    whileTap={{ scale: 0.98 }}
                    className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all group flex flex-col h-full border border-gray-100"
                  >
                    <Link to={`/product/${generateSlug(product.name)}/${product.id}`} className="relative aspect-square md:aspect-[4/3] overflow-hidden bg-gray-100 block">
                      <img src={formatImageUrl(product.image)} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      {product.badge && (
                        <span className="absolute top-2 left-2 md:top-4 md:left-4 bg-white/90 backdrop-blur text-brand px-2 py-0.5 md:px-3 md:py-1 rounded-full text-[10px] md:text-xs font-bold z-10 shadow-sm">{product.badge}</span>
                      )}
                    </Link>
                    <div className="p-3 md:p-5 flex flex-col flex-grow">
                      <div className="product-category text-[10px] md:text-xs text-brand font-bold uppercase tracking-wider mb-1 md:mb-2 line-clamp-1">{product.category}</div>
                      <Link to={`/product/${generateSlug(product.name)}/${product.id}`} className="product-name text-sm md:text-lg font-bold mb-2 text-gray-900 hover:text-brand transition-colors block line-clamp-2">{product.name}</Link>
                      
                      <div className="flex items-center gap-1 md:gap-2 mb-3 md:mb-4">
                        <div className="text-yellow-500 text-xs md:text-sm">{'★'.repeat(Math.max(1, Math.floor(product.rating || 5)))}</div>
                      </div>
                      
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mb-4 mt-auto">
                        <span className="text-base md:text-xl font-extrabold text-gray-900">৳ {Number(product.price || 0).toLocaleString('bn-BD')}</span>
                        {product.original_price && (
                           <span className="text-gray-400 line-through text-[10px] md:text-sm">৳ {Number(product.original_price).toLocaleString('bn-BD')}</span>
                        )}
                      </div>
                      
                      <div className="flex flex-col gap-2 mt-auto">
                        <Link 
                          to={`/product/${generateSlug(product.name)}/${product.id}`}
                          className="w-full py-2 md:py-3 bg-accent/5 text-brand hover:bg-accent/10 rounded-xl text-xs md:text-sm font-bold transition-all flex items-center justify-center gap-1.5"
                        >
                          বিস্তারিত
                        </Link>

                        {inCart ? (
                          <Link 
                            to="/checkout"
                            className="w-full py-2 md:py-3.5 bg-brand hover:bg-brand-hover text-white rounded-xl text-xs md:text-sm font-semibold transition-all flex items-center justify-center gap-1.5 md:gap-2"
                          >
                            অর্ডার করুন
                          </Link>
                        ) : (product.variation_type && product.variation_type !== 'none') ? (
                          <Link 
                            to={`/product/${generateSlug(product.name)}/${product.id}`}
                            className="w-full py-2 md:py-3.5 bg-gray-50 hover:bg-accent hover:text-gray-900 text-gray-800 rounded-xl text-xs md:text-sm font-semibold transition-all flex items-center justify-center gap-1.5 md:gap-2"
                          >
                            অপশন দেখুন
                          </Link>
                        ) : (
                          <button 
                            onClick={(e) => {
                              e.preventDefault();
                              addToCart({ id: product.id, name: product.name, price: product.price, image: product.image, freeDelivery: product.freeDelivery || false, customBkashDiscount: product.customBkashDiscount || 0 });
                              navigate('/checkout');
                            }}
                            className="w-full py-2 md:py-3.5 bg-brand hover:bg-brand-hover text-white rounded-xl text-xs md:text-sm font-semibold transition-all flex items-center justify-center gap-1.5 md:gap-2"
                          >
                            অর্ডার করুন
                          </button>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
          
          <div className="mt-12 md:mt-16 text-center">
            <Link to="/shop" className="inline-flex items-center gap-2 text-brand font-bold font-anek border-b-2 border-brand/30 hover:border-brand pb-1 transition-colors">
              সব প্রোডাক্ট দেখুন <ShoppingBag size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      {testimonials.length > 0 && (
        <section className="py-12 md:py-16 px-4 bg-transparent">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-8">
              <div className="inline-flex items-center gap-2 bg-brand/5 px-3 py-1 rounded-full text-brand text-[10px] md:text-xs font-bold uppercase tracking-wider mb-2">
                কাস্টমার রিভিউ
              </div>
              <h2 className="text-2xl md:text-5xl font-black">আমাদের <span className="text-brand">গ্রাহকগণ</span></h2>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {testimonials.map((t, index) => (
                <motion.div 
                  key={t.id} 
                  initial={{ opacity: 0, scale: 0.9 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.3, delay: index * 0.1 }}
                  whileTap={{ scale: 0.98 }}
                  className="bg-white p-6 rounded-2xl border shadow-sm hover:border-brand/30 transition-colors"
                >
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 rounded-full bg-brand/5 flex items-center justify-center font-bold text-xl overflow-hidden shrink-0 text-brand">
                      {t.image ? <img src={t.image} className="w-full h-full object-cover" /> : t.name.charAt(0)}
                    </div>
                    <div>
                      <div className="font-bold">{t.name}</div>
                      <div className="text-sm text-gray-500">{t.location}</div>
                    </div>
                  </div>
                  <p className="text-gray-600 italic mb-4 text-sm md:text-base leading-relaxed">"{t.text}"</p>
                  <div className="text-yellow-500 text-sm">{'★'.repeat(Math.max(1, Math.floor(t.rating || 5)))}</div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
