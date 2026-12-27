/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useData } from '../context/DataContext';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import toast from 'react-hot-toast';
import { formatImageUrl } from '../utils/formatImage';
import { getProductPath } from '../utils/slugify';
import { isProductOutOfStock } from './ProductCard';
import { DEFAULT_CATEGORIES, MAIN_NAV_MENU } from '../constants/storeDefaults';
import {
  Menu,
  X,
  ShoppingCart,
  User as UserIcon,
  LogOut,
  Home,
  Store,
  MapPin,
  Facebook,
  Youtube,
  BookOpen,
  Heart,
  Phone,
  Truck,
  ShieldCheck,
  Mail,
  Trash2,
  ShoppingBag,
  ChevronRight,
  ChevronDown,
} from 'lucide-react';

export const MainLayout = () => {
  const { user, userData, isAdmin, logout } = useAuth();
  const { cartCount, addToCart } = useCart();
  const { wishlist, wishlistCount, isDrawerOpen, openDrawer, closeDrawer, removeFromWishlist } =
    useWishlist();
  const { siteSettings, categories, getProductById } = useData();
  const location = useLocation();
  const navigate = useNavigate();

  const [showAnnouncement, setShowAnnouncement] = useState(true);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  const displayCategories = categories.length > 0 ? categories : DEFAULT_CATEGORIES;
  const helplinePhone =
    siteSettings.helplinePhone || siteSettings.whatsappNumber || '+880 1837-639776';
  const whatsappNumber = siteSettings.whatsappNumber || '01837639776';
  const supportEmail = siteSettings.supportEmail || 'dulhanbd11@gmail.com';
  const youtubeUrl = siteSettings.youtubeUrl || 'https://www.youtube.com/@dulhan-bd';
  const facebookUrl = siteSettings.facebookUrl || 'https://www.facebook.com/dulhanbd1';
  const headerLogo = siteSettings.headerLogo || '';
  const footerLogo = siteSettings.footerLogo || '';
  const bkashDiscount = siteSettings.bkashDiscountPercentage ?? 10;

  const getFormattedWhatsappLink = () => {
    const cleanNum = whatsappNumber.replace(/\D/g, '');
    const num = cleanNum.startsWith('88')
      ? cleanNum
      : cleanNum.startsWith('0')
      ? `88${cleanNum}`
      : `880${cleanNum}`;
    return `https://wa.me/${num}?text=${encodeURIComponent(
      'আসসালামু আলাইকুম! Dulhan BD-তে অর্ডার বা পণ্যের ব্যাপারে জানতে চাচ্ছি।'
    )}`;
  };

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newsletterEmail.trim();
    if (!trimmed || !trimmed.includes('@')) {
      toast.error('সঠিক ইমেইল ঠিকানা লিখুন');
      return;
    }
    setSubscribing(true);
    try {
      await addDoc(collection(db, 'newsletter_subscribers'), {
        email: trimmed,
        createdAt: serverTimestamp(),
      });
      toast.success('নিউজলেটারে সাবস্ক্রাইব সম্পন্ন হয়েছে!');
      setNewsletterEmail('');
    } catch (err) {
      console.error('Newsletter error:', err);
      toast.success('ধন্যবাদ! আপনার ইমেইল যুক্ত করা হয়েছে।');
      setNewsletterEmail('');
    } finally {
      setSubscribing(false);
    }
  };

  const isNavItemActive = (item: (typeof MAIN_NAV_MENU)[number]) => {
    const params = new URLSearchParams(location.search);
    const activeCat = params.get('category') || params.get('cat') || '';
    const activeFilter = params.get('filter') || '';

    if (item.to === '/') return location.pathname === '/';
    if (item.to === '/shop') {
      return location.pathname === '/shop' && !activeCat && !activeFilter;
    }
    if (item.filterKey) {
      return location.pathname === '/shop' && activeFilter === item.filterKey;
    }
    if (item.categorySlug) {
      const subSlugs = item.subItems?.map((s) => s.slug) || [];
      return (
        location.pathname === '/shop' &&
        (activeCat === item.categorySlug || subSlugs.includes(activeCat))
      );
    }
    return false;
  };

  const mobileBottomNav = [
    { label: 'হোম', path: '/', icon: Home },
    { label: 'শপ', path: '/shop', icon: Store },
    { label: 'ট্র্যাকিং', path: '/tracking', icon: MapPin },
    { label: 'ব্লগ', path: '/blog', icon: BookOpen },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      {/* 1. Top Announcement Bar (Dismissible) */}
      {showAnnouncement && (
        <div className="bg-ink text-white text-xs border-b border-black/10">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 h-9 flex items-center justify-between gap-3">
            <div className="hidden md:flex items-center gap-1.5 text-white/85 whitespace-nowrap shrink-0 tabular-nums">
              <Phone size={12} className="text-accent-strong" />
              <span>হেল্পলাইন: {helplinePhone}</span>
            </div>

            <div className="flex-1 text-center truncate font-medium text-white/95 tabular-nums">
              সারা দেশে দ্রুত ডেলিভারি · বিকাশ পেমেন্টে {bkashDiscount}% ছাড় · ক্যাশ অন ডেলিভারি
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <Link
                to="/tracking"
                className="hidden sm:inline-flex items-center gap-1 text-accent-strong hover:text-white underline underline-offset-2 whitespace-nowrap transition-colors"
              >
                অর্ডার ট্র্যাকিং
              </Link>
              <button
                type="button"
                onClick={() => setShowAnnouncement(false)}
                aria-label="নোটিশ বন্ধ করুন"
                className="p-1 text-white/70 hover:text-white transition-colors"
              >
                <X size={14} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Sticky Top Header & Light Pink Navigation Bar */}
      <header className="sticky top-0 z-40 bg-[#FCEBF1] border-b border-[#F3CEDB]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Left: Hamburger + Brand Logo + Brand Name */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileDrawerOpen(true)}
              aria-label="মেনু খুলুন"
              className="lg:hidden p-2 -ml-1 rounded-md text-ink hover:bg-white/70 hover:text-brand transition-colors shrink-0"
            >
              <Menu size={22} />
            </button>

            <Link to="/" className="flex items-center shrink-0">
              <img
                src={headerLogo ? formatImageUrl(headerLogo) : '/logo-landscape.svg'}
                onError={(e) => {
                  const target = e.currentTarget;
                  target.onerror = null;
                  target.src = '/logo-landscape.svg';
                }}
                referrerPolicy="no-referrer"
                alt="DulhanBD"
                className="h-10 sm:h-12 w-auto max-w-[180px] sm:max-w-[220px] object-contain"
              />
            </Link>
          </div>

          {/* Right: Tracking Link (Desktop), Wishlist, Cart, Account */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              to="/tracking"
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-ink/80 hover:text-brand transition-colors whitespace-nowrap"
            >
              <MapPin size={14} />
              <span>অর্ডার ট্র্যাকিং</span>
            </Link>

            <button
              type="button"
              onClick={openDrawer}
              aria-label="উইশলিস্ট"
              className="relative p-2 rounded-md text-ink hover:bg-white/75 hover:text-brand transition-colors"
            >
              <Heart size={20} />
              {wishlistCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-brand text-white text-[10px] font-bold min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-sm tabular-nums">
                  {wishlistCount}
                </span>
              )}
            </button>

            <Link
              to="/cart"
              aria-label="শপিং কার্ট"
              className="relative p-2 rounded-md text-ink hover:bg-white/75 hover:text-brand transition-colors"
            >
              <ShoppingCart size={20} />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-brand text-white text-[10px] font-bold min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-sm tabular-nums">
                  {cartCount}
                </span>
              )}
            </Link>

            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  to={isAdmin ? '/admin' : '/dashboard'}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#EBC0D0] bg-white/90 hover:border-brand/50 text-xs sm:text-sm font-semibold text-ink transition-colors whitespace-nowrap"
                >
                  <UserIcon size={16} className="text-brand" />
                  <span className="hidden sm:inline max-w-[110px] truncate">
                    {isAdmin ? 'অ্যাডমিন' : userData?.name || user.displayName || 'অ্যাকাউন্ট'}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  aria-label="লগআউট"
                  className="hidden sm:inline-flex p-2 rounded-md text-ink/70 hover:text-terracotta hover:bg-white/75 transition-colors"
                >
                  <LogOut size={18} />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand hover:bg-brand-hover text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <UserIcon size={15} />
                <span>লগইন</span>
              </Link>
            )}
          </div>
        </div>

        {/* 3. Desktop Main Navigation Menu (Light Pink Bar + Sub-Category Dropdowns) */}
        <nav className="hidden lg:block bg-[#F9DCE7] border-t border-[#F2C7D7]">
          <div className="max-w-7xl mx-auto px-6 h-11 flex items-center justify-between gap-4">
            <div className="flex items-center gap-5 xl:gap-6 text-[13px] font-medium">
              {MAIN_NAV_MENU.map((item) => {
                const active = isNavItemActive(item);
                const hasDropdown = Array.isArray(item.subItems) && item.subItems.length > 0;

                return (
                  <div key={item.label} className="relative group flex items-center">
                    <Link
                      to={item.to}
                      className={`whitespace-nowrap shrink-0 py-2.5 border-b-2 inline-flex items-center gap-1 transition-colors ${
                        active
                          ? 'border-brand text-brand font-semibold'
                          : 'border-transparent text-ink hover:text-brand'
                      }`}
                    >
                      <span>{item.label}</span>
                      {hasDropdown && (
                        <ChevronDown
                          size={13}
                          className="text-muted group-hover:text-brand transition-colors"
                        />
                      )}
                    </Link>

                    {hasDropdown && (
                      <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100 focus-within:visible focus-within:opacity-100 transition-all duration-150 absolute left-0 top-full pt-0.5 z-50 min-w-[210px]">
                        <div className="bg-surface border border-border-subtle rounded-lg shadow-sm py-2">
                          <Link
                            to={item.to}
                            className="block px-4 py-2 text-xs font-semibold text-brand hover:bg-accent transition-colors border-b border-border-soft"
                          >
                            All {item.label}
                          </Link>
                          {item.subItems?.map((sub) => (
                            <Link
                              key={sub.slug}
                              to={`/shop?category=${sub.slug}`}
                              className="block px-4 py-2 text-xs font-medium text-ink hover:bg-accent hover:text-brand transition-colors"
                            >
                              {sub.name}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-4 text-[12px] font-medium shrink-0">
              <Link
                to="/blog"
                className={`whitespace-nowrap transition-colors ${
                  location.pathname.startsWith('/blog')
                    ? 'text-brand font-semibold'
                    : 'text-muted hover:text-brand'
                }`}
              >
                ব্লগ
              </Link>
              <Link
                to="/contact"
                className={`whitespace-nowrap transition-colors ${
                  location.pathname === '/contact'
                    ? 'text-brand font-semibold'
                    : 'text-muted hover:text-brand'
                }`}
              >
                সাহায্য
              </Link>
            </div>
          </div>
        </nav>
      </header>

      {/* 4. Mobile Slide-Over Menu Drawer */}
      {isMobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-ink/50"
            onClick={() => setIsMobileDrawerOpen(false)}
          />
          <aside className="relative w-80 max-w-[85vw] bg-surface h-full flex flex-col border-r border-border-subtle z-10 overflow-y-auto">
            <div className="p-4 border-b border-[#F3CEDB] flex items-center justify-between bg-[#FCEBF1]">
              <img
                src={headerLogo ? formatImageUrl(headerLogo) : '/logo-landscape.svg'}
                onError={(e) => {
                  const target = e.currentTarget;
                  target.onerror = null;
                  target.src = '/logo-landscape.svg';
                }}
                referrerPolicy="no-referrer"
                alt="DulhanBD"
                className="h-9 w-auto max-w-[160px] object-contain"
              />
              <button
                type="button"
                onClick={() => setIsMobileDrawerOpen(false)}
                aria-label="মেনু বন্ধ করুন"
                className="p-1.5 rounded-md text-muted hover:text-ink hover:bg-canvas"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-4 space-y-6 flex-1">
              <div>
                <div className="text-xs font-semibold text-muted mb-2.5">প্রধান মেনু</div>
                <div className="space-y-1">
                  {MAIN_NAV_MENU.map((item) => (
                    <Link
                      key={item.label}
                      to={item.to}
                      onClick={() => setIsMobileDrawerOpen(false)}
                      className={`flex items-center justify-between px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                        isNavItemActive(item)
                          ? 'bg-accent text-brand font-semibold'
                          : 'text-ink hover:bg-accent hover:text-brand'
                      }`}
                    >
                      <span>{item.label}</span>
                      <ChevronRight size={15} className="text-muted" />
                    </Link>
                  ))}
                </div>
              </div>

              <div className="border-t border-border-soft pt-4">
                <div className="text-xs font-semibold text-muted mb-3">
                  Product Categories & Sub-Categories
                </div>
                <div className="space-y-4">
                  {displayCategories.map((cat) => (
                    <div key={cat.id || cat.slug} className="space-y-1.5">
                      <Link
                        to={`/shop?category=${cat.slug}`}
                        onClick={() => setIsMobileDrawerOpen(false)}
                        className="flex items-center gap-3 px-2 py-1.5 rounded-md text-sm font-semibold text-ink hover:bg-accent hover:text-brand"
                      >
                        {cat.image && (
                          <img
                            src={formatImageUrl(cat.image)}
                            alt={cat.name}
                            referrerPolicy="no-referrer"
                            className="w-8 h-8 rounded-md object-cover border border-border-subtle shrink-0"
                          />
                        )}
                        <span className="truncate">{cat.name}</span>
                      </Link>
                      {Array.isArray(cat.subCategories) && cat.subCategories.length > 0 && (
                        <div className="pl-11 space-y-1">
                          {cat.subCategories.map((sub) => (
                            <Link
                              key={sub.slug}
                              to={`/shop?category=${sub.slug}`}
                              onClick={() => setIsMobileDrawerOpen(false)}
                              className="block py-1 text-xs text-muted hover:text-brand"
                            >
                              · {sub.name}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-border-soft pt-4 space-y-1">
                <Link
                  to="/tracking"
                  onClick={() => setIsMobileDrawerOpen(false)}
                  className="flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium text-ink hover:bg-accent hover:text-brand"
                >
                  <span>অর্ডার ট্র্যাকিং</span>
                  <ChevronRight size={15} className="text-muted" />
                </Link>
                <Link
                  to="/blog"
                  onClick={() => setIsMobileDrawerOpen(false)}
                  className="flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium text-ink hover:bg-accent hover:text-brand"
                >
                  <span>ব্লগ</span>
                  <ChevronRight size={15} className="text-muted" />
                </Link>
                <Link
                  to="/contact"
                  onClick={() => setIsMobileDrawerOpen(false)}
                  className="flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium text-ink hover:bg-accent hover:text-brand"
                >
                  <span>সাহায্য ও যোগাযোগ</span>
                  <ChevronRight size={15} className="text-muted" />
                </Link>
              </div>
            </div>

            <div className="p-4 border-t border-border-subtle bg-beige/60 text-xs text-muted space-y-1.5">
              <div className="font-semibold text-ink">হেল্পলাইন: {helplinePhone}</div>
              <div>ইমেইল: {supportEmail}</div>
            </div>
          </aside>
        </div>
      )}

      {/* 5. Slide-Over Wishlist Drawer */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="fixed inset-0 bg-ink/50" onClick={closeDrawer} />
          <aside className="relative w-96 max-w-[92vw] bg-surface h-full flex flex-col border-l border-border-subtle z-10">
            <div className="p-4 border-b border-border-subtle flex items-center justify-between bg-beige/40">
              <div className="flex items-center gap-2 font-bold text-base text-ink">
                <Heart size={18} className="text-brand fill-current" />
                <span>পছন্দের তালিকা ({wishlistCount})</span>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="উইশলিস্ট বন্ধ করুন"
                className="p-1.5 rounded-md text-muted hover:text-ink hover:bg-canvas"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {wishlist.length === 0 ? (
                <div className="text-center py-16 px-4">
                  <Heart size={36} className="mx-auto text-border-subtle mb-3" />
                  <p className="text-sm font-semibold text-ink mb-1">আপনার উইশলিস্ট খালি</p>
                  <p className="text-xs text-muted mb-5">
                    পছন্দের প্রোডাক্টের হার্ট আইকনে ক্লিক করে এখানে সেভ করে রাখুন।
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      closeDrawer();
                      navigate('/shop');
                    }}
                    className="px-4 py-2 bg-brand text-white text-xs font-semibold rounded-md hover:bg-brand-hover transition-colors"
                  >
                    কালেকশন দেখুন
                  </button>
                </div>
              ) : (
                wishlist.map((item) => {
                  const outOfStock = isProductOutOfStock(item);
                  const hasVars = Array.isArray(item.variations) && item.variations.length > 0;
                  const liveProd = getProductById(item.id);
                  const itemUrl = getProductPath(liveProd || item);
                  return (
                    <div
                      key={item.id}
                      className="flex gap-3 p-3 rounded-lg border border-border-subtle bg-surface"
                    >
                      <Link
                        to={itemUrl}
                        onClick={closeDrawer}
                        className="w-20 h-20 rounded-md overflow-hidden bg-canvas border border-border-soft shrink-0"
                      >
                        <img
                          src={formatImageUrl(item.image)}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </Link>
                      <div className="flex-1 min-w-0 flex flex-col">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to={itemUrl}
                            onClick={closeDrawer}
                            className="text-sm font-semibold text-ink hover:text-brand line-clamp-2 leading-snug"
                          >
                            {item.name}
                          </Link>
                          <button
                            type="button"
                            onClick={() => removeFromWishlist(item.id)}
                            aria-label="সরান"
                            className="text-muted hover:text-terracotta p-1 shrink-0"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>

                        <div className="text-sm font-bold text-brand mt-1 tabular-nums">
                          ৳{Number(item.price || 0).toLocaleString('en-US')}
                        </div>

                        <div className="mt-2">
                          {outOfStock ? (
                            <span className="text-xs font-medium text-terracotta">স্টক আউট</span>
                          ) : hasVars ? (
                            <button
                              type="button"
                              onClick={() => {
                                closeDrawer();
                                navigate(itemUrl);
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-accent text-brand text-xs font-semibold hover:bg-accent-hover transition-colors"
                            >
                              অপশন নির্বাচন করুন
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                addToCart(
                                  {
                                    id: item.id,
                                    name: item.name,
                                    price: item.price,
                                    image: item.image,
                                    freeDelivery: item.freeDelivery || false,
                                    customBkashDiscount: item.customBkashDiscount || 0,
                                  },
                                  1,
                                  true
                                );
                                closeDrawer();
                                navigate('/checkout');
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-brand text-white text-xs font-semibold hover:bg-brand-hover transition-colors"
                            >
                              অর্ডার করুন
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Main Page Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-surface border-t border-border-subtle z-40 flex items-center justify-around">
        {mobileBottomNav.map((link) => {
          const Icon = link.icon;
          const isActive =
            link.path === '/' ? location.pathname === '/' : location.pathname.startsWith(link.path);
          return (
            <Link
              key={link.path}
              to={link.path}
              className={`flex flex-col items-center justify-center flex-1 py-2.5 relative ${
                isActive ? 'text-brand' : 'text-muted'
              }`}
            >
              {isActive && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-brand" />
              )}
              <Icon size={19} className="mb-0.5" />
              <span className="text-[10px] font-semibold whitespace-nowrap">{link.label}</span>
            </Link>
          );
        })}

        <Link
          to="/cart"
          className={`flex flex-col items-center justify-center flex-1 py-2.5 relative ${
            location.pathname === '/cart' ? 'text-brand' : 'text-muted'
          }`}
        >
          {location.pathname === '/cart' && (
            <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-brand" />
          )}
          <div className="relative">
            <ShoppingCart size={19} className="mb-0.5" />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-2 bg-brand text-white text-[9px] font-bold min-w-[15px] h-[15px] px-1 flex items-center justify-center rounded-sm tabular-nums">
                {cartCount}
              </span>
            )}
          </div>
          <span className="text-[10px] font-semibold whitespace-nowrap">কার্ট</span>
        </Link>

        <Link
          to={user ? (isAdmin ? '/admin' : '/dashboard') : '/login'}
          className={`flex flex-col items-center justify-center flex-1 py-2.5 relative ${
            ['/dashboard', '/admin', '/login', '/signup'].includes(location.pathname)
              ? 'text-brand'
              : 'text-muted'
          }`}
        >
          {['/dashboard', '/admin', '/login', '/signup'].includes(location.pathname) && (
            <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-brand" />
          )}
          <UserIcon size={19} className="mb-0.5" />
          <span className="text-[10px] font-semibold whitespace-nowrap">
            {user ? 'অ্যাকাউন্ট' : 'লগইন'}
          </span>
        </Link>
      </nav>

      {/* Floating WhatsApp Support Button */}
      <a
        href={getFormattedWhatsappLink()}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="WhatsApp Support"
        className="fixed bottom-[72px] md:bottom-6 right-4 md:right-6 bg-[#25D366] hover:bg-[#1EB958] text-white p-3.5 rounded-full border border-white/20 shadow-md transition-transform hover:scale-105 z-40"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 16 16">
          <path d="M13.601 2.326A7.854 7.854 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.933 7.933 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.898 7.898 0 0 0 13.6 2.326zM7.994 14.521a6.573 6.573 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.557 6.557 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592zm3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.729.729 0 0 0-.529.247c-.182.198-.691.677-.691 1.654 0 .977.71 1.916.81 2.049.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232z" />
        </svg>
      </a>

      {/* Newsletter Club & 4-Column Footer */}
      <footer className="bg-surface border-t border-border-subtle mt-auto pb-20 md:pb-0">
        {/* Newsletter Bar (Soft Pink + Light Beige) */}
        <div className="bg-accent border-b border-border-subtle">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="text-center md:text-left">
              <h3 className="text-base sm:text-lg font-bold text-ink">
                নতুন উইন্টার কালেকশন ও স্পেশাল অফার আপডেট পান
              </h3>
              <p className="text-xs sm:text-sm text-muted">
                কাশ্মীরি সোয়েটার, হুডি, পঞ্চো এবং নতুন ফ্যাশন ড্রপের খবর সবার আগে পেতে ইমেইল দিন।
              </p>
            </div>
            <form onSubmit={handleNewsletterSubmit} className="flex w-full md:w-auto max-w-md gap-2">
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="আপনার ইমেইল লিখুন..."
                className="flex-1 bg-surface border border-border-subtle rounded-md px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:border-brand"
              />
              <button
                type="submit"
                disabled={subscribing}
                className="px-5 py-2.5 bg-brand hover:bg-brand-hover text-white text-sm font-semibold rounded-md transition-colors whitespace-nowrap disabled:opacity-60"
              >
                {subscribing ? 'অপেক্ষা...' : 'সাবস্ক্রাইব'}
              </button>
            </form>
          </div>
        </div>

        {/* 4-Column Footer */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Column 1: Brand & Contact */}
          <div className="space-y-3">
            <Link to="/" className="flex justify-center w-full pb-1">
              <img
                src={footerLogo ? formatImageUrl(footerLogo) : '/logo-landscape.svg'}
                onError={(e) => {
                  const target = e.currentTarget;
                  target.onerror = null;
                  target.src = '/logo-landscape.svg';
                }}
                referrerPolicy="no-referrer"
                alt="DulhanBD"
                className="h-24 sm:h-28 w-auto max-w-[240px] object-contain mx-auto"
              />
            </Link>
            <p className="text-xs sm:text-sm text-muted leading-relaxed">
              প্রিমিয়াম উইন্টার ওয়্যার (Kashmiri Sweater, Hoodie ও Poncho), ব্যাগ, ফ্যাশন অ্যাক্সেসরিজ, জুয়েলারি ও উইমেনস ফ্যাশনের বিশ্বস্ত ব্র্যান্ড।
            </p>
            <div className="space-y-1.5 text-xs sm:text-sm text-ink pt-1 tabular-nums">
              <div className="flex items-center gap-2">
                <Phone size={14} className="text-brand shrink-0" />
                <span>{helplinePhone}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail size={14} className="text-brand shrink-0" />
                <span>{supportEmail}</span>
              </div>
            </div>
          </div>

          {/* Column 2: Categories */}
          <div>
            <h4 className="text-sm font-bold text-ink mb-3.5 pb-2 border-b border-border-soft">
              Categories
            </h4>
            <ul className="space-y-2 text-xs sm:text-sm">
              {displayCategories.map((cat) => (
                <li key={cat.id || cat.slug}>
                  <Link
                    to={`/shop?category=${cat.slug}`}
                    className="text-muted hover:text-brand transition-colors"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
              <li className="pt-1 border-t border-border-soft">
                <Link to="/shop?filter=new" className="text-muted hover:text-brand transition-colors">
                  New Arrivals
                </Link>
              </li>
              <li>
                <Link to="/shop?filter=offer" className="text-muted hover:text-brand transition-colors">
                  Special Offers
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Customer Service */}
          <div>
            <h4 className="text-sm font-bold text-ink mb-3.5 pb-2 border-b border-border-soft">
              কাস্টমার সার্ভিস
            </h4>
            <ul className="space-y-2 text-xs sm:text-sm">
              <li>
                <Link to="/tracking" className="text-muted hover:text-brand transition-colors">
                  অর্ডার ট্র্যাকিং
                </Link>
              </li>
              <li>
                <Link to="/shop" className="text-muted hover:text-brand transition-colors">
                  All Products
                </Link>
              </li>
              <li>
                <Link to="/blog" className="text-muted hover:text-brand transition-colors">
                  ফ্যাশন ও স্টাইল ব্লগ
                </Link>
              </li>
              <li>
                <Link to="/return" className="text-muted hover:text-brand transition-colors">
                  রিটার্ন ও এক্সচেঞ্জ পলিসি
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="text-muted hover:text-brand transition-colors">
                  প্রাইভেসি পলিসি
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-muted hover:text-brand transition-colors">
                  যোগাযোগ ও হেল্প ডেস্ক
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Payment, Trust & Socials */}
          <div className="space-y-3.5">
            <h4 className="text-sm font-bold text-ink pb-2 border-b border-border-soft">
              পেমেন্ট ও ডেলিভারি সুবিধা
            </h4>
            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2 p-2.5 rounded-md bg-beige/60 border border-border-subtle text-ink">
                <Truck size={16} className="text-brand shrink-0" />
                <span>সারা দেশে ক্যাশ অন ডেলিভারি (COD)</span>
              </div>
              <div className="flex items-center gap-2 p-2.5 rounded-md bg-beige/60 border border-border-subtle text-ink tabular-nums">
                <ShieldCheck size={16} className="text-brand shrink-0" />
                <span>বিকাশ পেমেন্টে {bkashDiscount}% ইনস্ট্যান্ট ছাড়</span>
              </div>
            </div>

            <div className="pt-2">
              <div className="text-xs font-semibold text-muted mb-2">আমাদের অনুসরণ করুন</div>
              <div className="flex items-center gap-2.5">
                <a
                  href={facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="p-2 rounded-md border border-border-subtle bg-beige/60 text-ink hover:bg-brand hover:text-white hover:border-brand transition-colors"
                >
                  <Facebook size={18} />
                </a>
                <a
                  href={youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="p-2 rounded-md border border-border-subtle bg-beige/60 text-ink hover:bg-brand hover:text-white hover:border-brand transition-colors"
                >
                  <Youtube size={18} />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="border-t border-border-soft bg-beige/50 py-4 px-4 sm:px-6">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted">
            <span>© {new Date().getFullYear()} DulhanBD (dulhanbd.com). সর্বস্বত্ব সংরক্ষিত।</span>
            <span>হেল্পলাইন: {helplinePhone} · ইমেইল: {supportEmail}</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
