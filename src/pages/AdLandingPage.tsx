/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { db } from '../firebase';
import { addDoc, collection, doc, getDoc, getDocs, query, serverTimestamp, where } from 'firebase/firestore';
import toast from 'react-hot-toast';
import {
  CheckCircle2,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Truck,
  ArrowRight,
  Minus,
  Plus,
  Store,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import SEO from '../components/SEO';
import { isProductOutOfStock } from '../components/ProductCard';
import { formatImageUrl } from '../utils/formatImage';
import {
  parseVariationOption,
  calculateAdjustedPrice,
  getOptionImage,
  resolveVariationImage,
  findVariationsMatchingImage,
  collectProductImages,
  ProductVariation,
} from '../utils/variationUtils';
import { trackPixelEvent } from '../utils/tracking';
import {
  normalizePhoneInput,
  normalizeDigitsOnly,
  validateBangladeshPhone,
  validateCustomerName,
  validateCustomerAddress,
  validateBkashTrxId,
} from '../utils/orderValidation';
import { parseJsonResponse, isBackendApiMarkedStatic } from '../utils/apiResponse';

const LAST_ORDER_STORAGE_KEY = 'dulhanbd_last_order_guard';

export default function AdLandingPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { getLandingPageBySlug, products, siteSettings, loadingProducts } = useData();
  const { addToCart } = useCart();
  const { user, ensureUserRecord } = useAuth();

  const landingPage = slug ? getLandingPageBySlug(slug) : undefined;

  const [activeImage, setActiveImage] = useState<string>('');
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [selectedVariations, setSelectedVariations] = useState<Record<string, string>>({});
  const [qty, setQty] = useState<number>(1);

  // Express Inline Checkout State
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [deliveryArea, setDeliveryArea] = useState<'inside' | 'outside'>('inside');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'bkash'>('cod');
  const [trxId, setTrxId] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [completedOrderId, setCompletedOrderId] = useState<string | null>(null);
  const [formError, setFormError] = useState('');

  // Anti-Fake Protection State
  const [honeypot, setHoneypot] = useState('');
  const [challengeId, setChallengeId] = useState('');
  const [challengeQuestion, setChallengeQuestion] = useState('');
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [loadingChallenge, setLoadingChallenge] = useState(false);
  const [localChallengeAnswer, setLocalChallengeAnswer] = useState<number | null>(null);

  const checkoutSectionRef = useRef<HTMLDivElement | null>(null);
  const trackedViewRef = useRef<string | null>(null);
  const trackedInitiateRef = useRef<boolean>(false);

  const generateLocalChallenge = () => {
    const a = Math.floor(Math.random() * 9) + 1;
    const b = Math.floor(Math.random() * 9) + 1;
    const toBn = (n: number) =>
      String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)] ?? d);
    setChallengeId('');
    setLocalChallengeAnswer(a + b);
    setChallengeQuestion(`${toBn(a)} + ${toBn(b)} = ?`);
    setCaptchaAnswer('');
  };

  const fetchChallenge = async () => {
    if (isBackendApiMarkedStatic()) {
      generateLocalChallenge();
      return;
    }
    setLoadingChallenge(true);
    try {
      const res = await fetch('/api/anti-fake/challenge', {
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
      const parsed = await parseJsonResponse<{
        challengeId?: string;
        question?: string;
      }>(res, 'GET /api/anti-fake/challenge');
      if (parsed.isStaticSpaFallback) {
        generateLocalChallenge();
      } else if (parsed.ok && parsed.data) {
        setLocalChallengeAnswer(null);
        setChallengeId(parsed.data.challengeId || '');
        setChallengeQuestion(parsed.data.question || '');
        setCaptchaAnswer('');
      }
    } catch (e) {
      console.error('Failed to fetch security challenge:', e);
    } finally {
      setLoadingChallenge(false);
    }
  };

  useEffect(() => {
    fetchChallenge();
  }, []);

  const helplinePhone = siteSettings.helplinePhone || siteSettings.whatsappNumber || '+880 1837-639776';
  const whatsappNumber = siteSettings.whatsappNumber || '01837639776';
  const bkashNumber = siteSettings.bkashNumber || '01580739209';
  const supportEmail = siteSettings.supportEmail || 'dulhanbd11@gmail.com';
  const bkashDiscountPct = siteSettings.bkashDiscountPercentage ?? 10;

  // Strictly filter out-of-stock products for paid Meta Ad landing pages
  const availableProducts = useMemo(() => {
    if (!landingPage || !Array.isArray(landingPage.productIds)) return [];
    const matched = landingPage.productIds
      .map((pid) => products.find((p) => p.id === pid))
      .filter((p) => p && !isProductOutOfStock(p));
    return landingPage.mode === 'single' ? matched.slice(0, 1) : matched.slice(0, 4);
  }, [landingPage, products]);

  const activeProduct = useMemo(() => {
    if (availableProducts.length === 0) return null;
    if (selectedProductId) {
      const found = availableProducts.find((p) => p.id === selectedProductId);
      if (found) return found;
    }
    return availableProducts[0];
  }, [availableProducts, selectedProductId]);

  useEffect(() => {
    if (activeProduct) {
      setActiveImage(activeProduct.image || '');
      setSelectedVariations({});
      setQty(1);
    }
  }, [activeProduct?.id]);

  // Track ViewContent once when landing page product(s) load
  useEffect(() => {
    if (!landingPage || availableProducts.length === 0) return;
    if (trackedViewRef.current === landingPage.slug) return;
    trackedViewRef.current = landingPage.slug;

    const first = availableProducts[0];
    trackPixelEvent('ViewContent', {
      content_name: landingPage.title || first.name,
      content_ids: availableProducts.map((p) => p.id),
      content_type: 'product',
      value: Number(first.price || 0),
      currency: 'BDT',
    });
  }, [landingPage?.slug, availableProducts.length]);

  const productVariations: ProductVariation[] = useMemo(() => {
    if (!activeProduct) return [];
    if (Array.isArray(activeProduct.variations) && activeProduct.variations.length > 0) {
      return activeProduct.variations;
    }
    return [];
  }, [activeProduct]);

  const defaultVars = useMemo(() => {
    const map: Record<string, string> = {};
    productVariations.forEach((v) => {
      if (Array.isArray(v.options) && v.options.length > 0) {
        map[v.name] = v.options[0];
      }
    });
    return map;
  }, [productVariations]);

  const currentVariations = useMemo(
    () => ({ ...defaultVars, ...selectedVariations }),
    [defaultVars, selectedVariations]
  );

  const galleryImages = useMemo(
    () => collectProductImages(activeProduct?.image, activeProduct?.gallery, productVariations),
    [activeProduct?.image, activeProduct?.gallery, productVariations]
  );

  const resolvedVariationImage = useMemo(
    () => resolveVariationImage(productVariations, currentVariations, activeProduct?.image || ''),
    [productVariations, currentVariations, activeProduct?.image]
  );

  useEffect(() => {
    if (!activeProduct) return;
    if (Object.keys(selectedVariations).length === 0 && resolvedVariationImage) {
      setActiveImage(resolvedVariationImage);
    }
  }, [activeProduct?.id, resolvedVariationImage]);

  const handleSelectVariation = (variationName: string, option: string) => {
    const nextVariations = { ...currentVariations, [variationName]: option };
    setSelectedVariations((prev) => ({ ...prev, [variationName]: option }));

    const group = productVariations.find((v) => v.name === variationName);
    const directImg = getOptionImage(group, option);
    if (directImg) {
      setActiveImage(directImg);
    } else {
      const nextResolved = resolveVariationImage(
        productVariations,
        nextVariations,
        activeProduct?.image || ''
      );
      if (nextResolved) setActiveImage(nextResolved);
    }
  };

  const handleSelectGalleryImage = (imgUrl: string) => {
    const formatted = formatImageUrl(imgUrl);
    setActiveImage(formatted);
    const matched = findVariationsMatchingImage(productVariations, formatted);
    if (Object.keys(matched).length > 0) {
      setSelectedVariations((prev) => ({ ...prev, ...matched }));
    }
  };
  const selectedOptionsList = Object.values(currentVariations) as string[];
  const basePrice = Number(activeProduct?.price || 0);
  const originalPrice = Number(activeProduct?.originalPrice || basePrice);
  const finalUnitPrice = activeProduct
    ? calculateAdjustedPrice(basePrice, selectedOptionsList, productVariations) || basePrice
    : 0;
  const finalOriginalPrice =
    activeProduct && originalPrice > basePrice
      ? calculateAdjustedPrice(originalPrice, selectedOptionsList, productVariations)
      : originalPrice;

  const variationsString =
    Object.keys(currentVariations).length > 0
      ? Object.entries(currentVariations)
          .map(([k, v]) => `${k}: ${parseVariationOption(v).label}`)
          .join(', ')
      : undefined;

  const subtotal = finalUnitPrice * qty;
  const deliveryCharge = activeProduct?.freeDelivery
    ? 0
    : deliveryArea === 'inside'
    ? Number(siteSettings.deliveryChargeInside ?? 70)
    : Number(siteSettings.deliveryChargeOutside ?? 120);

  const effectiveBkashPct =
    activeProduct?.customBkashDiscount && activeProduct.customBkashDiscount > 0
      ? activeProduct.customBkashDiscount
      : bkashDiscountPct;
  const bkashDiscountAmount =
    paymentMethod === 'bkash' ? Math.round(subtotal * (Number(effectiveBkashPct) / 100)) : 0;
  const grandTotal = Math.max(0, subtotal - bkashDiscountAmount + deliveryCharge);

  const scrollToOrderForm = (productToSelect?: any) => {
    if (productToSelect) {
      setSelectedProductId(productToSelect.id);
    }
    if (!trackedInitiateRef.current && activeProduct) {
      trackedInitiateRef.current = true;
      trackPixelEvent('InitiateCheckout', {
        value: subtotal,
        currency: 'BDT',
        num_items: qty,
        content_ids: [productToSelect?.id || activeProduct.id],
      });
    }
    checkoutSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const phoneValidation = phone.length === 11 ? validateBangladeshPhone(phone) : null;

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const normalized = normalizePhoneInput(e.target.value);
    setPhone(normalized);
    if (formError) setFormError('');
  };

  const showFormError = (msg: string) => {
    setFormError(msg);
    toast.error(msg);
  };

  const handleExpressOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!activeProduct) return;

    if (isProductOutOfStock(activeProduct)) {
      return showFormError('দুঃখিত, এই প্রোডাক্টটি স্টকে নেই');
    }

    if (honeypot.trim().length > 0) {
      return showFormError('অবৈধ অনুরোধ শনাক্ত করা হয়েছে।');
    }

    const nameCheck = validateCustomerName(name);
    if (!nameCheck.valid) return showFormError(nameCheck.error || 'সঠিক নাম লিখুন');

    const cleanPhone = normalizePhoneInput(phone);
    const phoneCheck = validateBangladeshPhone(cleanPhone);
    if (!phoneCheck.valid) return showFormError(phoneCheck.error || '১১ ডিজিটের সঠিক মোবাইল নম্বর দিন');

    const addressCheck = validateCustomerAddress(address);
    if (!addressCheck.valid) return showFormError(addressCheck.error || 'সঠিক ঠিকানা লিখুন');

    const cleanTrxId = trxId.trim().toUpperCase();
    if (paymentMethod === 'bkash') {
      const trxCheck = validateBkashTrxId(cleanTrxId);
      if (!trxCheck.valid) return showFormError(trxCheck.error || 'সঠিক বিকাশ TrxID দিন');
    }

    const antiFakeEnabled = siteSettings.antiFakeEnabled !== false;
    const requireCaptcha = antiFakeEnabled && siteSettings.requireCaptcha !== false;
    const cooldownMinutes = Math.max(1, Number(siteSettings.orderCooldownMinutes ?? 10));
    const maxPendingOrders = Math.max(1, Number(siteSettings.maxPendingOrdersPerPhone ?? 2));

    if (requireCaptcha) {
      const cleanAnswer = normalizeDigitsOnly(captchaAnswer);
      if (!cleanAnswer) {
        return showFormError('নিরাপত্তা যাচাইয়ের উত্তর লিখুন');
      }
      if (localChallengeAnswer !== null && Number(cleanAnswer) !== localChallengeAnswer) {
        return showFormError('নিরাপত্তা যাচাইয়ের উত্তর সঠিক নয়। সঠিক যোগফল লিখুন।');
      }
    }

    setSubmittingOrder(true);
    try {
      // 1. Client localStorage cooldown guard
      if (antiFakeEnabled) {
        try {
          const rawGuard = localStorage.getItem(LAST_ORDER_STORAGE_KEY);
          if (rawGuard) {
            const parsed = JSON.parse(rawGuard);
            const elapsedMs = Date.now() - Number(parsed.timestamp || 0);
            const cooldownMs = cooldownMinutes * 60 * 1000;
            if (parsed.phone === cleanPhone && elapsedMs < cooldownMs) {
              const waitMins = Math.max(1, Math.ceil((cooldownMs - elapsedMs) / 60000));
              setSubmittingOrder(false);
              return showFormError(`একই নম্বর থেকে কিছুক্ষণ পর পর অর্ডার করা যাবে না। অনুগ্রহ করে ${waitMins} মিনিট পর চেষ্টা করুন।`);
            }
            if (elapsedMs < 2 * 60 * 1000) {
              setSubmittingOrder(false);
              return showFormError('খুব দ্রুত একাধিক অর্ডার করা যাবে না। অনুগ্রহ করে ২ মিনিট পর আবার চেষ্টা করুন।');
            }
          }
        } catch {
          // ignore localStorage errors
        }
      }

      // 2. Check Firestore blocked_phones blacklist (both settings map and individual doc)
      try {
        const [blockedDoc, blockedPhoneDoc] = await Promise.all([
          getDoc(doc(db, 'settings', 'blocked_phones')),
          getDoc(doc(db, 'blocked_phones', cleanPhone)),
        ]);
        const phonesMap = blockedDoc.exists() ? blockedDoc.data()?.phones || {} : {};
        if (phonesMap[cleanPhone] || blockedPhoneDoc.exists()) {
          setSubmittingOrder(false);
          return showFormError('দুঃখিত, এই মোবাইল নম্বরটি থেকে অর্ডার করা সাময়িকভাবে বন্ধ রয়েছে।');
        }
      } catch (err) {
        console.error('Blocked phone check warning:', err);
      }

      // 3. Check duplicate / pending orders for this phone in Firestore
      if (antiFakeEnabled) {
        try {
          const existingQ = query(collection(db, 'orders'), where('customerPhone', '==', cleanPhone));
          const existingSnap = await getDocs(existingQ);
          let pendingCount = 0;
          let latestOrderMs = 0;

          existingSnap.docs.forEach((d) => {
            const o = d.data();
            if (o.status === 'pending') pendingCount += 1;
            if (o.status !== 'cancelled' && o.status !== 'fake') {
              const ts = o.createdAt?.toDate
                ? o.createdAt.toDate().getTime()
                : o.createdAt
                  ? new Date(o.createdAt).getTime()
                  : 0;
              if (ts > latestOrderMs) latestOrderMs = ts;
            }
          });

          if (pendingCount >= maxPendingOrders) {
            setSubmittingOrder(false);
            return showFormError(
              `এই মোবাইল নম্বরে ইতিমধ্যে ${pendingCount}টি অপেক্ষমান (Pending) অর্ডার রয়েছে। আগের অর্ডার কনফার্ম হওয়ার পর নতুন অর্ডার করুন।`
            );
          }

          if (latestOrderMs > 0) {
            const elapsed = Date.now() - latestOrderMs;
            const cooldownMs = cooldownMinutes * 60 * 1000;
            if (elapsed < cooldownMs) {
              const waitMins = Math.max(1, Math.ceil((cooldownMs - elapsed) / 60000));
              setSubmittingOrder(false);
              return showFormError(`এই নম্বর থেকে সম্প্রতি একটি অর্ডার করা হয়েছে। অনুগ্রহ করে ${waitMins} মিনিট পর চেষ্টা করুন।`);
            }
          }
        } catch (err) {
          console.error('Duplicate order check warning:', err);
        }
      }

      // 4. Server-side Anti-Fake verification (with automatic Firestore-Rules fallback on static Firebase Hosting)
      let orderToken = '';
      let verifiedByServer = false;
      if (!isBackendApiMarkedStatic()) {
        try {
          const verifyRes = await fetch('/api/anti-fake/verify-order', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify({
              customerName: name.trim(),
              customerPhone: cleanPhone,
              customerAddress: address.trim(),
              paymentMethod,
              trxId: paymentMethod === 'bkash' ? cleanTrxId : '',
              honeypot,
              challengeId,
              captchaAnswer: normalizeDigitsOnly(captchaAnswer),
            }),
          });
          const parsed = await parseJsonResponse<{
            allowed?: boolean;
            orderToken?: string;
            refreshChallenge?: boolean;
            error?: string;
          }>(verifyRes, 'POST /api/anti-fake/verify-order');

          if (parsed.isStaticSpaFallback) {
            // Static Firebase Hosting (no Node/Express backend running):
            // Proceed using strict client validations + Firestore blacklist/duplicate checks + Firestore Security Rules.
            verifiedByServer = false;
          } else if (!parsed.isJson) {
            setSubmittingOrder(false);
            return showFormError(parsed.error || 'সার্ভার ভেরিফিকেশন API থেকে JSON রেসপন্স পাওয়া যায়নি।');
          } else if (!parsed.ok || !parsed.data?.allowed) {
            if (parsed.data?.refreshChallenge) {
              fetchChallenge();
            }
            setSubmittingOrder(false);
            return showFormError(parsed.error || parsed.data?.error || 'অর্ডার যাচাই সফল হয়নি।');
          } else {
            orderToken = parsed.data.orderToken || '';
            verifiedByServer = true;
          }
        } catch (verifyErr) {
          console.error('Server verification network error:', verifyErr);
          setSubmittingOrder(false);
          return showFormError('সার্ভারের সাথে সংযোগ করা যাচ্ছে না। অনুগ্রহ করে আবার চেষ্টা করুন।');
        }
      }

      let authorId = 'guest';
      if (user) {
        const synced = await ensureUserRecord();
        if (synced) authorId = synced.id || user.uid;
      }

      const orderPayload = {
        userId: authorId,
        customerName: name.trim(),
        customerPhone: cleanPhone,
        customerAddress: address.trim(),
        note: `Landing Page: /lp/${landingPage?.slug}`,
        items: [
          {
            id: activeProduct.id,
            name: variationsString
              ? `${activeProduct.name} - ${variationsString}`
              : activeProduct.name,
            price: finalUnitPrice,
            qty,
            variation: variationsString || null,
            image: resolvedVariationImage || activeImage || activeProduct.image || '',
          },
        ],
        totalAmount: grandTotal,
        deliveryCharge,
        paymentMethod,
        trxId: paymentMethod === 'bkash' ? cleanTrxId : '',
        status: 'pending',
        antiFakeVerified: verifiedByServer,
        createdAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, 'orders'), orderPayload);

      if (orderToken && !isBackendApiMarkedStatic()) {
        fetch('/api/anti-fake/record-order', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({ orderToken, customerPhone: cleanPhone }),
        })
          .then((res) => parseJsonResponse(res, 'POST /api/anti-fake/record-order'))
          .catch((err) => {
            console.warn('Anti-fake record-order warning:', err);
          });
      }

      try {
        localStorage.setItem(
          LAST_ORDER_STORAGE_KEY,
          JSON.stringify({ phone: cleanPhone, timestamp: Date.now() })
        );
      } catch {
        // ignore storage errors
      }

      trackPixelEvent(
        'Purchase',
        {
          value: grandTotal,
          currency: 'BDT',
          transaction_id: docRef.id,
          contents: [{ id: activeProduct.id, quantity: qty }],
          content_type: 'product',
          num_items: qty,
        },
        {
          phone: cleanPhone,
          name: name.trim(),
        }
      );

      // Email notification
      fetch(`https://formsubmit.co/ajax/${supportEmail}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          _subject: `LP Order Received! #${docRef.id}`,
          _template: 'table',
          Campaign: landingPage?.title || landingPage?.slug,
          Name: name.trim(),
          Phone: cleanPhone,
          Address: address.trim(),
          Order_ID: docRef.id,
          Total: `৳${grandTotal}`,
          Item: `${activeProduct.name} ${variationsString ? `(${variationsString})` : ''} × ${qty}`,
          Payment: paymentMethod === 'bkash' ? `bKash (TrxID: ${cleanTrxId})` : 'Cash on Delivery',
        }),
      }).catch(() => {});

      setCompletedOrderId(docRef.id);
      toast.success('অর্ডার সফলভাবে সম্পন্ন হয়েছে!');
    } catch (err: any) {
      console.error('Landing page order error:', err);
      showFormError('অর্ডার করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
      fetchChallenge();
    } finally {
      setSubmittingOrder(false);
    }
  };

  if (!landingPage && loadingProducts) {
    return <div className="min-h-screen bg-canvas py-24 text-center text-muted">লোড হচ্ছে...</div>;
  }

  if (!landingPage || landingPage.isActive === false) {
    return (
      <div className="min-h-screen bg-canvas flex flex-col items-center justify-center px-4 text-center">
        <SEO title="Campaign Not Found - Dulhan BD" url={`https://dulhanbd.com/lp/${slug || ''}`} />
        <h1 className="text-2xl font-bold text-ink mb-2">ক্যাম্পেইন পেজটি পাওয়া যায়নি</h1>
        <p className="text-sm text-muted mb-5">
          এই অফার পেজটি বর্তমানে বন্ধ আছে অথবা লিংকটি সঠিক নয়।
        </p>
        <Link
          to="/shop"
          className="px-5 py-2.5 rounded-md bg-brand text-white text-sm font-semibold hover:bg-brand-hover"
        >
          মূল স্টোর ভিজিট করুন
        </Link>
      </div>
    );
  }

  const formattedWhatsappUrl = (() => {
    const cleanNum = whatsappNumber.replace(/\D/g, '');
    const num = cleanNum.startsWith('88')
      ? cleanNum
      : cleanNum.startsWith('0')
      ? `88${cleanNum}`
      : `880${cleanNum}`;
    return `https://wa.me/${num}?text=${encodeURIComponent(`আসসালামু আলাইকুম! ${landingPage.title} অফার সম্পর্কে জানতে চাচ্ছি।`)}`;
  })();

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <SEO
        title={`${landingPage.title} | Dulhan BD`}
        description={
          landingPage.subtitle ||
          `Order ${landingPage.title} with Cash on Delivery & ${bkashDiscountPct}% bKash discount at Dulhan BD.`
        }
        image={formatImageUrl(landingPage.bannerImage || activeProduct?.image || '')}
        url={`https://dulhanbd.com/lp/${landingPage.slug}`}
      />

      {/* Focused Distraction-Free Header */}
      <header className="sticky top-0 z-40 bg-[#FCEBF1] border-b border-[#F3CEDB]">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center shrink-0">
            <img
              src={siteSettings.headerLogo ? formatImageUrl(siteSettings.headerLogo) : '/logo-landscape.svg'}
              onError={(e) => {
                const target = e.currentTarget;
                target.onerror = null;
                target.src = '/logo-landscape.svg';
              }}
              referrerPolicy="no-referrer"
              alt="DulhanBD"
              className="h-9 sm:h-10 w-auto max-w-[180px] object-contain"
            />
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            {landingPage.hideDistractions === false && (
              <Link
                to="/shop"
                className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-border-subtle text-xs font-semibold text-ink hover:border-brand hover:text-brand"
              >
                <Store size={14} /> সব কালেকশন
              </Link>
            )}
            <a
              href={`tel:${helplinePhone.replace(/\s+/g, '')}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-accent text-brand text-xs font-semibold tabular-nums"
            >
              <Phone size={13} />
              <span className="hidden xs:inline">{helplinePhone}</span>
              <span className="xs:hidden">কল করুন</span>
            </a>
            <a
              href={formattedWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#25D366] text-white text-xs font-semibold"
            >
              WhatsApp
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-6">
        {/* Campaign Hero Header */}
        <section className="bg-surface rounded-lg border border-border-subtle overflow-hidden">
          {landingPage.bannerImage && (
            <div className="w-full h-[180px] sm:h-[260px] md:h-[320px] bg-canvas overflow-hidden">
              <img
                src={formatImageUrl(landingPage.bannerImage)}
                alt={landingPage.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          )}
          <div className="p-5 sm:p-7 text-center max-w-3xl mx-auto">
            <h1 className="text-xl sm:text-3xl font-bold text-ink leading-snug mb-2">
              {landingPage.title}
            </h1>
            {landingPage.subtitle && (
              <p className="text-xs sm:text-base text-muted leading-relaxed mb-4">
                {landingPage.subtitle}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-medium text-ink">
              <span className="inline-flex items-center gap-1 bg-canvas px-3 py-1.5 rounded-md border border-border-subtle">
                <Truck size={14} className="text-brand" /> সারা দেশে দ্রুত হোম ডেলিভারি
              </span>
              <span className="inline-flex items-center gap-1 bg-canvas px-3 py-1.5 rounded-md border border-border-subtle tabular-nums">
                <ShieldCheck size={14} className="text-terracotta" /> বিকাশ পেমেন্টে {bkashDiscountPct}% ছাড়
              </span>
              <span className="inline-flex items-center gap-1 bg-canvas px-3 py-1.5 rounded-md border border-border-subtle">
                <CheckCircle2 size={14} className="text-brand" /> ক্যাশ অন ডেলিভারি
              </span>
            </div>
          </div>
        </section>

        {/* Products Showcase */}
        {availableProducts.length === 0 ? (
          <div className="bg-surface rounded-lg border border-border-subtle p-10 text-center">
            <p className="text-base font-bold text-ink mb-2">
              এই ক্যাম্পেইনের সব প্রোডাক্ট বর্তমানে স্টক আউট
            </p>
            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-md bg-brand text-white text-sm font-semibold"
            >
              অন্যান্য কালেকশন দেখুন <ArrowRight size={15} />
            </Link>
          </div>
        ) : landingPage.mode === 'multi' ? (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg sm:text-xl font-bold text-ink">
                পছন্দের প্রোডাক্ট বেছে নিয়ে অর্ডার করুন
              </h2>
              <span className="text-xs text-muted tabular-nums">
                {availableProducts.length} টি প্রোডাক্ট
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {availableProducts.map((p) => {
                const isSelected = activeProduct?.id === p.id;
                const price = Number(p.price || 0);
                const orig = Number(p.originalPrice || price);
                return (
                  <div
                    key={p.id}
                    className={`bg-surface rounded-lg border p-4 flex flex-col justify-between transition-colors ${
                      isSelected ? 'border-brand ring-1 ring-brand/20' : 'border-border-subtle'
                    }`}
                  >
                    <div className="flex gap-3.5 mb-3">
                      <img
                        src={formatImageUrl(p.image)}
                        alt={p.name}
                        referrerPolicy="no-referrer"
                        className="w-24 h-24 rounded-md object-cover border border-border-soft shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-medium text-muted mb-0.5">
                          {p.category}
                        </div>
                        <h3 className="text-sm sm:text-base font-bold text-ink line-clamp-2 mb-1.5">
                          {p.name}
                        </h3>
                        <div className="flex items-baseline gap-2 tabular-nums">
                          <span className="text-lg font-bold text-brand">
                            ৳{price.toLocaleString('en-US')}
                          </span>
                          {orig > price && (
                            <span className="text-xs text-muted line-through">
                              ৳{orig.toLocaleString('en-US')}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => scrollToOrderForm(p)}
                      className={`w-full py-2.5 px-4 rounded-md text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-1.5 ${
                        isSelected
                          ? 'bg-brand text-white'
                          : 'bg-accent text-brand hover:bg-brand hover:text-white'
                      }`}
                    >
                      <span>{landingPage.ctaText || 'এই পণ্যটি অর্ডার করুন'}</span>
                      <ArrowRight size={15} />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        ) : (
          /* Single Product Showcase */
          activeProduct && (
            <section className="bg-surface rounded-lg border border-border-subtle overflow-hidden grid grid-cols-1 md:grid-cols-12">
              <div className="md:col-span-6 bg-canvas border-b md:border-b-0 md:border-r border-border-subtle flex flex-col">
                <div className="aspect-square overflow-hidden bg-surface">
                  <img
                    src={formatImageUrl(activeImage || activeProduct.image)}
                    alt={activeProduct.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                {galleryImages.length > 1 && (
                  <div className="p-3 flex gap-2 overflow-x-auto bg-surface border-t border-border-soft no-scrollbar">
                    {galleryImages.map((img: string, idx: number) => {
                      const isActiveThumb =
                        formatImageUrl(activeImage || activeProduct.image) === img;
                      return (
                        <button
                          key={`${img}-${idx}`}
                          type="button"
                          onClick={() => handleSelectGalleryImage(img)}
                          className={`w-16 h-16 rounded-md overflow-hidden border-2 shrink-0 transition-colors ${
                            isActiveThumb
                              ? 'border-brand ring-1 ring-brand/25'
                              : 'border-border-subtle hover:border-brand/50'
                          }`}
                        >
                          <img
                            src={img}
                            alt={`Gallery ${idx + 1}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="md:col-span-6 p-5 sm:p-7 flex flex-col justify-center">
                <div className="text-xs font-semibold text-brand uppercase mb-1">
                  {activeProduct.category}
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-ink mb-2">
                  {activeProduct.name}
                </h2>
                <div className="flex items-baseline gap-2.5 mb-4 tabular-nums">
                  <span className="text-2xl sm:text-3xl font-bold text-ink">
                    ৳{finalUnitPrice.toLocaleString('en-US')}
                  </span>
                  {finalUnitPrice < finalOriginalPrice && (
                    <span className="text-sm text-muted line-through">
                      ৳{finalOriginalPrice.toLocaleString('en-US')}
                    </span>
                  )}
                </div>

                {activeProduct.description && (
                  <div
                    className="prose prose-sm max-w-none text-muted mb-5 line-clamp-5"
                    dangerouslySetInnerHTML={{ __html: activeProduct.description }}
                  />
                )}

                <div className="flex flex-wrap gap-2.5 mt-auto">
                  <button
                    type="button"
                    onClick={() => scrollToOrderForm()}
                    className="flex-1 py-3 px-5 rounded-md bg-brand hover:bg-brand-hover text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>{landingPage.ctaText || 'অর্ডার করুন (ক্যাশ অন ডেলিভারি)'}</span>
                    <ArrowRight size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      addToCart(
                        {
                          id: activeProduct.id,
                          name: activeProduct.name,
                          price: finalUnitPrice,
                          image: resolvedVariationImage || activeImage || activeProduct.image,
                          variation: variationsString,
                          freeDelivery: activeProduct.freeDelivery || false,
                          customBkashDiscount: activeProduct.customBkashDiscount || 0,
                        },
                        qty
                      );
                      navigate('/checkout');
                    }}
                    className="px-4 py-3 rounded-md bg-accent hover:bg-accent-hover text-brand text-xs sm:text-sm font-bold flex items-center gap-1.5"
                  >
                    <ShoppingBag size={15} /> কার্ট চেকআউট
                  </button>
                </div>
              </div>
            </section>
          )
        )}

        {/* Direct Express Checkout Section */}
        {activeProduct && (
          <section
            ref={checkoutSectionRef}
            className="bg-surface rounded-lg border border-border-subtle p-5 sm:p-8"
          >
            {completedOrderId ? (
              <div className="text-center py-8 max-w-md mx-auto">
                <CheckCircle2 size={48} className="mx-auto text-brand mb-3" />
                <h2 className="text-2xl font-bold text-ink mb-2">
                  আপনার অর্ডার সফলভাবে কনফার্ম হয়েছে!
                </h2>
                <p className="text-sm text-muted mb-4">
                  অর্ডার আইডি: <strong className="text-ink tabular-nums">{completedOrderId}</strong>
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                  <Link
                    to={`/tracking?id=${completedOrderId}`}
                    className="px-5 py-2.5 rounded-md bg-brand text-white text-sm font-semibold hover:bg-brand-hover"
                  >
                    অর্ডার ট্র্যাক করুন
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setCompletedOrderId(null);
                      setFormError('');
                      fetchChallenge();
                    }}
                    className="px-5 py-2.5 rounded-md border border-border-subtle text-sm font-semibold text-ink hover:bg-canvas"
                  >
                    আরেকটি অর্ডার করুন
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div className="mb-6 pb-3 border-b border-border-soft">
                  <h2 className="text-xl font-bold text-ink">
                    অর্ডার কনফার্ম করতে নিচের ফর্মটি পূরণ করুন
                  </h2>
                  <p className="text-xs sm:text-sm text-muted mt-0.5">
                    কোনো লগইন ছাড়াই ১ মিনিটে অর্ডার সাবমিট করুন
                  </p>
                </div>

                <form onSubmit={handleExpressOrder} className="grid lg:grid-cols-12 gap-6 relative">
                  {/* Hidden Honeypot field */}
                  <div
                    className="absolute -left-[9999px] opacity-0 h-0 w-0 overflow-hidden pointer-events-none"
                    aria-hidden="true"
                  >
                    <label htmlFor="lp_company_website">Website</label>
                    <input
                      id="lp_company_website"
                      name="website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={honeypot}
                      onChange={(e) => setHoneypot(e.target.value)}
                    />
                  </div>

                  {/* Left Form Inputs */}
                  <div className="lg:col-span-7 space-y-4">
                    {/* Selected Product + Variation Controls */}
                    <div className="p-3.5 rounded-md bg-canvas border border-border-subtle space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={formatImageUrl(
                              activeImage || resolvedVariationImage || activeProduct.image
                            )}
                            alt={activeProduct.name}
                            referrerPolicy="no-referrer"
                            className="w-14 h-14 rounded-md object-cover border border-border-subtle shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-ink truncate">
                              {activeProduct.name}
                            </div>
                            <div className="text-xs font-bold text-brand tabular-nums">
                              ৳{finalUnitPrice.toLocaleString('en-US')}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center bg-surface rounded-md border border-border-subtle shrink-0">
                          <button
                            type="button"
                            onClick={() => setQty((q) => Math.max(1, q - 1))}
                            className="w-8 h-8 flex items-center justify-center text-ink hover:text-brand"
                          >
                            <Minus size={14} />
                          </button>
                          <span className="w-8 text-center text-xs font-bold tabular-nums">{qty}</span>
                          <button
                            type="button"
                            onClick={() => setQty((q) => q + 1)}
                            className="w-8 h-8 flex items-center justify-center text-ink hover:text-brand"
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                      </div>

                      {productVariations.length > 0 && (
                        <div className="pt-2 border-t border-border-soft space-y-2.5">
                          {productVariations.map((v, idx: number) => (
                            <div key={idx}>
                              <div className="text-xs font-bold text-ink mb-1.5">
                                {v.name} নির্বাচন করুন
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {v.options.map((option: string) => {
                                  const parsedOpt = parseVariationOption(option);
                                  const selected = currentVariations[v.name] === option;
                                  const optImg = getOptionImage(v, option);
                                  return (
                                    <button
                                      key={option}
                                      type="button"
                                      onClick={() => handleSelectVariation(v.name, option)}
                                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-semibold transition-colors ${
                                        selected
                                          ? 'bg-brand text-white border-brand'
                                          : 'bg-surface text-ink border-border-subtle hover:border-brand/50'
                                      }`}
                                    >
                                      {optImg && (
                                        <img
                                          src={optImg}
                                          alt={parsedOpt.label}
                                          referrerPolicy="no-referrer"
                                          className="w-5 h-5 rounded-sm object-cover shrink-0"
                                        />
                                      )}
                                      <span>
                                        {parsedOpt.label}
                                        {parsedOpt.priceDiff !== 0
                                          ? ` (${parsedOpt.priceDiff > 0 ? '+' : ''}৳${parsedOpt.priceDiff})`
                                          : ''}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-ink mb-1">
                        আপনার নাম <span className="text-terracotta">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        minLength={3}
                        maxLength={100}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="আপনার সম্পূর্ণ নাম লিখুন"
                        className="w-full bg-canvas border border-border-subtle rounded-md px-3.5 py-2.5 text-sm focus:outline-none focus:border-brand"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-semibold text-ink">
                          মোবাইল নম্বর (অবশ্যই ১১ ডিজিট) <span className="text-terracotta">*</span>
                        </label>
                        <span
                          className={`text-[11px] font-bold tabular-nums ${
                            phone.length === 11 && phoneValidation?.valid
                              ? 'text-emerald-700'
                              : phone.length > 0
                                ? 'text-amber-700'
                                : 'text-muted'
                          }`}
                        >
                          {phone.length}/11 ডিজিট
                        </span>
                      </div>
                      <input
                        type="tel"
                        required
                        inputMode="numeric"
                        maxLength={11}
                        minLength={11}
                        pattern="01[3-9][0-9]{8}"
                        autoComplete="tel-national"
                        value={phone}
                        onChange={handlePhoneChange}
                        placeholder="01XXXXXXXXX"
                        className={`w-full bg-canvas border rounded-md px-3.5 py-2.5 text-sm font-mono tracking-wider focus:outline-none tabular-nums ${
                          phone.length === 11 && phoneValidation?.valid
                            ? 'border-emerald-600'
                            : phone.length === 11 && phoneValidation && !phoneValidation.valid
                              ? 'border-terracotta'
                              : 'border-border-subtle focus:border-brand'
                        }`}
                      />
                      {phone.length === 0 && (
                        <p className="text-[11px] text-muted mt-1">
                          ১১ ডিজিটের সচল বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)
                        </p>
                      )}
                      {phone.length > 0 && phone.length < 11 && (
                        <p className="text-[11px] text-amber-700 mt-1 flex items-center gap-1 font-medium">
                          <AlertCircle size={12} />
                          আরও {11 - phone.length}টি সংখ্যা লিখুন (কম বা বেশি লেখা যাবে না)
                        </p>
                      )}
                      {phone.length === 11 && phoneValidation?.valid && (
                        <p className="text-[11px] text-emerald-700 mt-1 flex items-center gap-1 font-medium">
                          <CheckCircle2 size={12} />
                          ১১ ডিজিটের সঠিক মোবাইল নম্বর
                        </p>
                      )}
                      {phone.length === 11 && phoneValidation && !phoneValidation.valid && (
                        <p className="text-[11px] text-terracotta mt-1 flex items-center gap-1 font-medium">
                          <AlertCircle size={12} />
                          {phoneValidation.error}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-ink mb-1">
                        সম্পূর্ণ ডেলিভারি ঠিকানা <span className="text-terracotta">*</span>
                      </label>
                      <textarea
                        required
                        minLength={10}
                        maxLength={500}
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="বাসা/হোল্ডিং নম্বর, রোড, এলাকা, থানা ও জেলা"
                        className="w-full bg-canvas border border-border-subtle rounded-md px-3.5 py-2.5 text-sm min-h-[82px] focus:outline-none focus:border-brand"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setDeliveryArea('inside')}
                        className={`p-3 rounded-md border text-left transition-colors ${
                          deliveryArea === 'inside'
                            ? 'border-brand bg-accent'
                            : 'border-border-subtle bg-canvas'
                        }`}
                      >
                        <div className="text-xs font-bold text-ink">ঢাকার ভিতরে</div>
                        <div className="text-xs font-bold text-brand mt-0.5 tabular-nums">
                          {activeProduct.freeDelivery
                            ? 'ফ্রি ডেলিভারি'
                            : `৳${siteSettings.deliveryChargeInside ?? 70}`}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeliveryArea('outside')}
                        className={`p-3 rounded-md border text-left transition-colors ${
                          deliveryArea === 'outside'
                            ? 'border-brand bg-accent'
                            : 'border-border-subtle bg-canvas'
                        }`}
                      >
                        <div className="text-xs font-bold text-ink">ঢাকার বাইরে</div>
                        <div className="text-xs font-bold text-brand mt-0.5 tabular-nums">
                          {activeProduct.freeDelivery
                            ? 'ফ্রি ডেলিভারি'
                            : `৳${siteSettings.deliveryChargeOutside ?? 120}`}
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Right Order Summary & Payment */}
                  <div className="lg:col-span-5 bg-canvas rounded-lg border border-border-subtle p-4 sm:p-5 flex flex-col justify-between space-y-4">
                    <div className="space-y-4">
                      <h3 className="text-base font-bold text-ink pb-2 border-b border-border-subtle">
                        পেমেন্ট ও অর্ডার সামারি
                      </h3>

                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('cod')}
                          className={`p-3 rounded-md border text-center transition-colors ${
                            paymentMethod === 'cod'
                              ? 'border-brand bg-accent'
                              : 'border-border-subtle bg-surface'
                          }`}
                        >
                          <div className="text-xs font-bold text-ink">ক্যাশ অন ডেলিভারি</div>
                          <div className="text-[11px] text-muted mt-0.5">পণ্য হাতে পেয়ে পেমেন্ট</div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('bkash')}
                          className={`p-3 rounded-md border text-center transition-colors ${
                            paymentMethod === 'bkash'
                              ? 'border-[#E2136E] bg-[#E2136E]/5'
                              : 'border-border-subtle bg-surface'
                          }`}
                        >
                          <div className="text-xs font-bold text-[#E2136E]">বিকাশ পেমেন্ট</div>
                          <div className="text-[11px] text-muted mt-0.5 tabular-nums">
                            {effectiveBkashPct}% ডিসকাউন্ট!
                          </div>
                        </button>
                      </div>

                      {paymentMethod === 'bkash' && (
                        <div className="p-3 rounded-md bg-surface border border-[#E2136E]/30 space-y-2">
                          <div className="text-xs font-bold text-[#E2136E] tabular-nums">
                            bKash Send Money: {bkashNumber}
                          </div>
                          <input
                            type="text"
                            required
                            value={trxId}
                            onChange={(e) =>
                              setTrxId(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 14))
                            }
                            placeholder="বিকাশ TrxID লিখুন (যেমন: 8GF8HJ9K2L)"
                            className="w-full bg-canvas border border-border-subtle rounded-md px-3 py-2 text-xs font-mono uppercase focus:outline-none focus:border-[#E2136E]"
                          />
                        </div>
                      )}

                      {siteSettings.antiFakeEnabled !== false && siteSettings.requireCaptcha !== false && (
                        <div className="bg-beige/70 border border-border-subtle rounded-md p-3.5 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink">
                              <ShieldCheck size={15} className="text-brand" />
                              নিরাপত্তা যাচাই <span className="text-terracotta">*</span>
                            </span>
                            <button
                              type="button"
                              onClick={fetchChallenge}
                              disabled={loadingChallenge}
                              className="text-[11px] text-muted hover:text-brand inline-flex items-center gap-1 font-medium"
                            >
                              <RefreshCw size={12} className={loadingChallenge ? 'animate-spin' : ''} />
                              পরিবর্তন
                            </button>
                          </div>
                          <div className="flex items-center gap-2.5">
                            <div className="bg-surface border border-border-subtle rounded-md px-3 py-2 font-bold text-sm text-ink select-none shrink-0">
                              {challengeQuestion || '...'}
                            </div>
                            <input
                              required
                              type="text"
                              inputMode="numeric"
                              maxLength={3}
                              value={captchaAnswer}
                              onChange={(e) => setCaptchaAnswer(normalizeDigitsOnly(e.target.value).slice(0, 3))}
                              placeholder="উত্তর লিখুন"
                              className="flex-1 min-w-0 bg-surface border border-border-subtle rounded-md px-3 py-2 text-xs font-bold text-ink focus:outline-none focus:border-brand"
                            />
                          </div>
                        </div>
                      )}

                      <div className="space-y-2 text-xs sm:text-sm pt-2 border-t border-border-subtle tabular-nums">
                        <div className="flex justify-between">
                          <span className="text-muted">সাবটোটাল ({qty}টি)</span>
                          <span className="font-semibold">৳{subtotal.toLocaleString('en-US')}</span>
                        </div>
                        {bkashDiscountAmount > 0 && (
                          <div className="flex justify-between text-brand">
                            <span>বিকাশ ডিসকাউন্ট ({effectiveBkashPct}%)</span>
                            <span className="font-semibold">
                              -৳{bkashDiscountAmount.toLocaleString('en-US')}
                            </span>
                          </div>
                        )}
                        <div className="flex justify-between">
                          <span className="text-muted">ডেলিভারি চার্জ</span>
                          <span className="font-semibold">
                            {deliveryCharge === 0 ? 'ফ্রি' : `৳${deliveryCharge.toLocaleString('en-US')}`}
                          </span>
                        </div>
                        <div className="flex justify-between text-base font-bold text-ink pt-2 border-t border-border-subtle">
                          <span>সর্বমোট</span>
                          <span className="text-brand">৳{grandTotal.toLocaleString('en-US')}</span>
                        </div>
                      </div>

                      {formError && (
                        <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2.5 rounded-md text-xs font-medium flex items-start gap-2">
                          <AlertCircle size={15} className="shrink-0 mt-0.5" />
                          <span>{formError}</span>
                        </div>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={submittingOrder}
                      className="w-full py-3.5 px-5 rounded-md bg-brand hover:bg-brand-hover text-white font-bold text-sm transition-colors disabled:opacity-60"
                    >
                      {submittingOrder
                        ? 'যাচাই ও অর্ডার প্রসেস হচ্ছে...'
                        : `অর্ডার কনফার্ম করুন (৳${grandTotal.toLocaleString('en-US')})`}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
