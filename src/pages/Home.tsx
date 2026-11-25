/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingBag,
  ShieldCheck,
  Truck,
  Headphones,
  Award,
  ArrowRight,
  Play,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import SEO from '../components/SEO';
import TopBannerSlider from '../components/TopBannerSlider';
import { ProductCard, isProductOutOfStock } from '../components/ProductCard';
import { formatImageUrl } from '../utils/formatImage';
import {
  DEFAULT_PROMO_CARDS,
  DEFAULT_SIGNATURE_BANNER,
} from '../constants/storeDefaults';

function extractYoutubeEmbedUrl(rawUrl?: string, shouldAutoplay = false): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let videoId = '';
  try {
    if (trimmed.includes('youtu.be/')) {
      videoId = trimmed.split('youtu.be/')[1].split(/[?&/]/)[0];
    } else if (trimmed.includes('youtube.com/shorts/')) {
      videoId = trimmed.split('youtube.com/shorts/')[1].split(/[?&/]/)[0];
    } else if (trimmed.includes('youtube.com/embed/')) {
      videoId = trimmed.split('youtube.com/embed/')[1].split(/[?&/]/)[0];
    } else if (trimmed.includes('youtube.com/watch')) {
      const urlObj = new URL(trimmed);
      videoId = urlObj.searchParams.get('v') || '';
    }
  } catch {
    return null;
  }

  if (!videoId) return null;
  const params = new URLSearchParams({
    autoplay: shouldAutoplay ? '1' : '0',
    mute: '1',
    playsinline: '1',
    rel: '0',
    modestbranding: '1',
  });
  if (shouldAutoplay) {
    params.set('loop', '1');
    params.set('playlist', videoId);
  }
  return `https://www.youtube.com/embed/${videoId}?${params.toString()}`;
}

export default function Home() {
  const {
    products,
    homeSettings,
    siteSettings,
    testimonials,
    loadingProducts,
  } = useData();

  const [videoInView, setVideoInView] = useState(false);
  const videoContainerRef = useRef<HTMLDivElement | null>(null);

  const signatureBanner = { ...DEFAULT_SIGNATURE_BANNER, ...(homeSettings.signatureBanner || {}) };
  const promoCards =
    Array.isArray(homeSettings.promoCards) && homeSettings.promoCards.some((c) => c?.image)
      ? homeSettings.promoCards.slice(0, 2)
      : DEFAULT_PROMO_CARDS;
  const bkashDiscount = siteSettings.bkashDiscountPercentage ?? 10;

  useEffect(() => {
    const el = videoContainerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVideoInView(true);
          }
        });
      },
      { threshold: 0.35 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Section datasets: Featured Products, New Arrivals, Special Offers
  const featuredProducts = useMemo(() => {
    const tagged = products.filter((p) => p.isFeatured);
    const base = tagged.length > 0 ? tagged : products.filter((p) => !isProductOutOfStock(p));
    return (base.length > 0 ? base : products).slice(0, 8);
  }, [products]);

  const newArrivalsProducts = useMemo(() => {
    const tagged = products.filter(
      (p) =>
        p.isNew ||
        String(p.badge || '').toLowerCase().includes('new') ||
        String(p.badge || '').includes('নতুন')
    );
    return (tagged.length > 0 ? tagged : products).slice(0, 4);
  }, [products]);

  const specialOffersProducts = useMemo(() => {
    const discounted = products.filter((p) => {
      const orig = Number(p.originalPrice || p.original_price || 0);
      const curr = Number(p.price || 0);
      return (
        (orig > curr && curr > 0) ||
        String(p.badge || '').toLowerCase().includes('offer') ||
        String(p.badge || '').toLowerCase().includes('sale') ||
        String(p.badge || '').includes('ছাড়')
      );
    });
    return discounted.slice(0, 4);
  }, [products]);

  const youtubeEmbedUrl = extractYoutubeEmbedUrl(homeSettings.videoUrl, videoInView);

  const trustBenefits = [
    {
      icon: Award,
      title: '১০০% প্রিমিয়াম কোয়ালিটি',
      desc: 'প্রতিটি কাশ্মীরি সোয়েটার, হুডি, পঞ্চো ও ফ্যাশন পণ্য কিউসি চেক করে ডেলিভারি দেওয়া হয়',
    },
    {
      icon: ShieldCheck,
      title: `COD ও বিকাশে ${bkashDiscount}% ছাড়`,
      desc: 'পণ্য হাতে পেয়ে মূল্য পরিশোধ অথবা বিকাশ পেমেন্টে ইনস্ট্যান্ট ডিসকাউন্ট',
    },
    {
      icon: Truck,
      title: '৬৪ জেলায় দ্রুত ডেলিভারি',
      desc: 'ঢাকায় ২৪-৪৮ ঘণ্টায় এবং সারা দেশে ২-৩ কার্যদিবসে নিরাপদ হোম ডেলিভারি',
    },
    {
      icon: Headphones,
      title: 'ডেডিকেটেড সাপোর্ট ডেস্ক',
      desc: 'সাইজ বা কালার পছন্দ করতে হোয়াটসঅ্যাপ ও ফোনে সরাসরি সহায়তা',
    },
  ];

  const renderSkeletonGrid = (count: number) => (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
      {Array.from({ length: count }).map((_, n) => (
        <div
          key={n}
          className="bg-surface rounded-lg border border-border-subtle p-3 flex flex-col gap-2.5"
        >
          <div className="aspect-[4/3] bg-border-soft animate-pulse rounded-md" />
          <div className="h-3 w-1/3 bg-border-soft animate-pulse rounded-sm" />
          <div className="h-4 w-4/5 bg-border-soft animate-pulse rounded-sm" />
          <div className="h-5 w-1/2 bg-border-soft animate-pulse rounded-sm mt-auto" />
          <div className="h-9 w-full bg-border-soft animate-pulse rounded-md" />
        </div>
      ))}
    </div>
  );

  return (
    <div className="overflow-x-hidden bg-canvas text-ink">
      <SEO
        title={siteSettings.siteTitle || 'DulhanBD - Winter Collection, Bags & Fashion Store'}
        description={
          siteSettings.siteDescription ||
          'DulhanBD (dulhanbd.com) offers premium Winter Collection (Kashmiri Sweater, Hoodie Collection, Poncho Collection), Bags, Fashion Accessories & Jewelry in Bangladesh.'
        }
        url="https://dulhanbd.com"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'DulhanBD',
          url: 'https://dulhanbd.com',
          description:
            'Winter Collection (Kashmiri Sweater, Hoodie, Poncho), Bags, Fashion Accessories & Jewelry Store in Bangladesh.',
          potentialAction: {
            '@type': 'SearchAction',
            target: 'https://dulhanbd.com/shop?q={search_term_string}',
            'query-input': 'required name=search_term_string',
          },
        }}
      />

      <h1 className="sr-only">
        DulhanBD - Winter Collection, Kashmiri Sweater, Bags, Fashion Accessories &amp; Jewelry
      </h1>

      {/* 1. Edge-to-Edge Full-Width Hero Image Slider */}
      <TopBannerSlider slides={homeSettings.heroSlides || []} />

      {/* 2. Featured Products Section */}
      <section className="py-8 sm:py-12 px-3 sm:px-6 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <span className="text-xs font-semibold text-brand">Featured Products</span>
            <h2 className="text-xl sm:text-2xl font-bold text-ink mt-0.5">
              আমাদের সেরা কালেকশন
            </h2>
          </div>
          <Link
            to="/shop"
            className="text-xs sm:text-sm font-semibold text-brand hover:text-brand-hover inline-flex items-center gap-1 whitespace-nowrap"
          >
            সব প্রোডাক্ট দেখুন <ArrowRight size={14} />
          </Link>
        </div>

        {loadingProducts ? (
          renderSkeletonGrid(8)
        ) : featuredProducts.length === 0 ? (
          <div className="text-center py-14 bg-surface rounded-lg border border-border-subtle max-w-md mx-auto px-6">
            <ShoppingBag className="mx-auto text-muted mb-3" size={40} />
            <p className="text-sm font-semibold text-ink mb-1">
              এখনো কোনো প্রোডাক্ট যুক্ত হয়নি
            </p>
            <p className="text-xs text-muted mb-4">
              অ্যাডমিন প্যানেল থেকে প্রোডাক্ট যোগ করলে এখানে প্রদর্শিত হবে।
            </p>
            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-brand text-white text-xs font-semibold hover:bg-brand-hover"
            >
              শপ ভিজিট করুন
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 4. New Arrivals Section */}
      <section className="py-8 sm:py-12 bg-beige/55 border-y border-border-subtle">
        <div className="max-w-7xl mx-auto px-3 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
            <div>
              <span className="text-xs font-semibold text-brand">New Arrivals</span>
              <h2 className="text-xl sm:text-2xl font-bold text-ink mt-0.5">
                নতুন আগমন · লেটেস্ট ড্রপস
              </h2>
            </div>
            <Link
              to="/shop?filter=new"
              className="text-xs sm:text-sm font-semibold text-brand hover:text-brand-hover inline-flex items-center gap-1 whitespace-nowrap"
            >
              সব নতুন প্রোডাক্ট <ArrowRight size={14} />
            </Link>
          </div>

          {loadingProducts ? (
            renderSkeletonGrid(4)
          ) : newArrivalsProducts.length === 0 ? (
            <div className="bg-surface rounded-lg border border-border-subtle p-8 text-center text-sm text-muted">
              নতুন কালেকশন শীঘ্রই আসছে।
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
              {newArrivalsProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 5. Special Offers Section */}
      <section className="py-8 sm:py-12 px-3 sm:px-6 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <span className="text-xs font-semibold text-brand">Special Offers</span>
            <h2 className="text-xl sm:text-2xl font-bold text-ink mt-0.5">
              স্পেশাল ডিসকাউন্ট ও অফার
            </h2>
          </div>
          <Link
            to="/shop?filter=offer"
            className="text-xs sm:text-sm font-semibold text-brand hover:text-brand-hover inline-flex items-center gap-1 whitespace-nowrap"
          >
            সব অফার দেখুন <ArrowRight size={14} />
          </Link>
        </div>

        {loadingProducts ? (
          renderSkeletonGrid(4)
        ) : specialOffersProducts.length === 0 ? (
          <div className="bg-surface rounded-lg border border-border-subtle p-8 text-center space-y-2">
            <p className="text-sm font-semibold text-ink">
              বিকাশ পেমেন্টে সকল প্রোডাক্টে পাচ্ছেন {bkashDiscount}% ইনস্ট্যান্ট ডিসকাউন্ট!
            </p>
            <p className="text-xs text-muted">
              অ্যাডমিন প্যানেলে কোনো প্রোডাক্টে আগের মূল্য (Original Price) সেট করলে এখানে অফার কার্ড প্রদর্শিত হবে।
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {specialOffersProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 6. Promotional Video, 2 Promo Cards & Signature Split Banner */}
      <section className="py-6 sm:py-10 px-3 sm:px-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Split Signature Banner */}
          <div className="order-3 lg:order-1 lg:col-span-12 bg-surface rounded-lg border border-border-subtle overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-6 aspect-[16/10] lg:aspect-auto lg:min-h-[320px] bg-beige overflow-hidden">
                <img
                  src={formatImageUrl(signatureBanner.image || DEFAULT_SIGNATURE_BANNER.image)}
                  alt={signatureBanner.title}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="lg:col-span-6 p-5 sm:p-8 lg:p-10 flex flex-col justify-center bg-surface">
                {signatureBanner.badge && (
                  <span className="text-xs font-semibold text-brand mb-2">
                    {signatureBanner.badge}
                  </span>
                )}
                <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-ink leading-snug mb-3">
                  {signatureBanner.title}
                </h2>
                <p className="text-xs sm:text-sm text-muted leading-relaxed mb-6">
                  {signatureBanner.description}
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link
                    to={signatureBanner.primaryCtaLink || '/shop?category=winter-collection'}
                    className="px-5 py-2.5 rounded-md bg-brand hover:bg-brand-hover text-white text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-1.5"
                  >
                    <span>{signatureBanner.primaryCtaText || 'Winter Collection দেখুন'}</span>
                    <ArrowRight size={15} />
                  </Link>
                  <Link
                    to={signatureBanner.secondaryCtaLink || '/shop?filter=offer'}
                    className="px-5 py-2.5 rounded-md bg-canvas hover:bg-accent text-ink hover:text-brand border border-border-subtle text-xs sm:text-sm font-semibold transition-colors"
                  >
                    {signatureBanner.secondaryCtaText || 'Special Offers দেখুন'}
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* 2 Square Promo Cards */}
          <div className="order-2 lg:order-2 lg:col-span-6 grid grid-cols-2 gap-3 sm:gap-5">
            {promoCards.map((card, idx) => (
              <Link
                key={idx}
                to={card.link || '/shop'}
                className="group bg-surface rounded-lg border border-border-subtle hover:border-brand/40 overflow-hidden flex flex-col transition-colors"
              >
                <div className="aspect-square w-full overflow-hidden bg-beige">
                  <img
                    src={formatImageUrl(card.image)}
                    alt={card.title || `Campaign ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
                {card.title && (
                  <div className="p-3 border-t border-border-soft flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-semibold text-ink group-hover:text-brand truncate">
                      {card.title}
                    </span>
                    <ArrowRight size={14} className="text-brand shrink-0" />
                  </div>
                )}
              </Link>
            ))}
          </div>

          {/* Promotional Video */}
          <div
            ref={videoContainerRef}
            className="order-1 lg:order-3 lg:col-span-6 bg-surface rounded-lg border border-border-subtle overflow-hidden flex flex-col"
          >
            {youtubeEmbedUrl ? (
              <div className="relative w-full aspect-video lg:h-full lg:min-h-[260px] bg-ink">
                <iframe
                  src={youtubeEmbedUrl}
                  title="DulhanBD Collection Showcase"
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <div className="relative w-full h-full min-h-[220px] bg-accent/60 flex flex-col justify-between p-5 sm:p-7">
                <div className="flex items-center justify-between gap-3">
                  <span className="px-2.5 py-1 rounded-sm bg-surface border border-border-subtle text-brand text-xs font-semibold">
                    ক্যাম্পেইন শোরুম
                  </span>
                  <span className="w-9 h-9 rounded-md bg-brand text-white flex items-center justify-center">
                    <Play size={16} className="fill-current" />
                  </span>
                </div>
                <div className="my-4">
                  <h3 className="text-lg sm:text-xl font-bold text-ink mb-1.5">
                    DulhanBD — উইন্টার ও ফ্যাশন লুকবুক
                  </h3>
                  <p className="text-xs sm:text-sm text-muted leading-relaxed">
                    অ্যাডমিন প্যানেলের Homepage Settings থেকে YouTube প্রমো ভিডিও লিংক যোগ করলে স্ক্রলের সাথে সাথে অটো-প্লে হবে।
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Link
                    to="/shop?category=winter-collection"
                    className="px-4 py-2 rounded-md bg-brand hover:bg-brand-hover text-white text-xs sm:text-sm font-semibold transition-colors"
                  >
                    কালেকশন দেখুন
                  </Link>
                  <a
                    href={siteSettings.youtubeUrl || 'https://www.youtube.com/@dulhan-bd'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs sm:text-sm font-semibold text-brand hover:underline"
                  >
                    YouTube চ্যানেল
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 7. Brand Trust Benefits Strip */}
      <section className="py-6 sm:py-10 px-3 sm:px-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {trustBenefits.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="bg-surface p-4 sm:p-5 rounded-lg border border-border-subtle flex items-start gap-3.5"
              >
                <div className="w-10 h-10 rounded-md bg-accent text-brand flex items-center justify-center shrink-0">
                  <Icon size={20} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-ink mb-1">{item.title}</h3>
                  <p className="text-xs text-muted leading-relaxed">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 8. Customer Reviews Section */}
      {testimonials.length > 0 && (
        <section className="py-8 sm:py-12 px-3 sm:px-6 max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-ink">
                ক্রেতাদের অভিজ্ঞতা ও রিভিউ
              </h2>
              <p className="text-xs sm:text-sm text-muted mt-0.5">
                সারা দেশের ভেরিফায়েড কাস্টমারদের মতামত
              </p>
            </div>
            <div className="text-xs font-semibold text-gold tabular-nums">
              ★★★★★ ৪.৯/৫ কাস্টমার সন্তুষ্টি
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {testimonials.slice(0, 6).map((t) => (
              <div
                key={t.id}
                className="bg-surface p-5 rounded-lg border border-border-subtle flex flex-col justify-between"
              >
                <div>
                  <div className="text-gold text-sm mb-3 tabular-nums">
                    {'★'.repeat(Math.max(1, Math.min(5, Math.floor(t.rating || 5))))}
                  </div>
                  <p className="text-xs sm:text-sm text-ink leading-relaxed mb-4">"{t.text}"</p>
                </div>
                <div className="flex items-center gap-3 pt-3 border-t border-border-soft">
                  <div className="w-9 h-9 rounded-md bg-accent text-brand flex items-center justify-center font-bold text-sm overflow-hidden shrink-0">
                    {t.image ? (
                      <img
                        src={formatImageUrl(t.image)}
                        alt={t.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      (t.name || 'D').charAt(0)
                    )}
                  </div>
                  <div>
                    <div className="text-xs sm:text-sm font-bold text-ink">{t.name}</div>
                    <div className="text-[11px] text-muted">{t.location}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
