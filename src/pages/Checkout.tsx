/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useEffect } from 'react';
import { useCart } from '../context/CartContext';
import { useAuth, handleFirestoreError, OperationType } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp, doc, getDoc, query, where, getDocs } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import SEO from '../components/SEO';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import {
  normalizePhoneInput,
  validateBangladeshPhone,
  validateCustomerName,
  validateCustomerAddress,
  validateBkashTrxId,
} from '../utils/orderValidation';
import { parseJsonResponse, isBackendApiMarkedStatic } from '../utils/apiResponse';

const LAST_ORDER_STORAGE_KEY = 'dulhanbd_last_order_guard';

export default function Checkout() {
  const { cart, cartTotal, clearCart } = useCart();
  const { user, ensureUserRecord } = useAuth();
  const { siteSettings } = useData();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [note, setNote] = useState('');
  const [deliveryArea, setDeliveryArea] = useState<'inside' | 'outside'>('inside');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'bkash'>('cod');
  const [trxId, setTrxId] = useState('');
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState('');

  // Anti-fake honeypot state
  const [honeypot, setHoneypot] = useState('');

  const bkashNumber = siteSettings.bkashNumber || '01580739209';
  const supportEmail = siteSettings.supportEmail || 'dulhanbd11@gmail.com';
  const deliveryInside = Number(siteSettings.deliveryChargeInside ?? 70);
  const deliveryOutside = Number(siteSettings.deliveryChargeOutside ?? 120);
  const bkashDiscountPct = Number(siteSettings.bkashDiscountPercentage ?? 10);

  useEffect(() => {
    if (user) {
      if (!name && user.displayName) setName(user.displayName);
      if (!email && user.email) setEmail(user.email);
    }
  }, [user]);

  useEffect(() => {
    import('../utils/tracking').then(({ trackPixelEvent }) => {
      trackPixelEvent('InitiateCheckout', {
        value: cartTotal,
        currency: 'BDT',
        num_items: cart.length,
      });
    });
  }, [cart, cartTotal]);

  const hasFreeDelivery = cart.some((item) => item.freeDelivery);
  const deliveryCharge = hasFreeDelivery
    ? 0
    : deliveryArea === 'inside'
      ? deliveryInside
      : deliveryOutside;

  let discount = 0;
  if (paymentMethod === 'bkash') {
    discount = cart.reduce((total, item) => {
      const discountPercentage =
        item.customBkashDiscount && item.customBkashDiscount > 0
          ? item.customBkashDiscount
          : bkashDiscountPct;
      return total + Math.round(item.price * item.qty * (discountPercentage / 100));
    }, 0);
  }

  const finalTotal = Math.max(0, cartTotal - discount + deliveryCharge);
  const phoneValidation = phone.length === 11 ? validateBangladeshPhone(phone) : null;

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const normalized = normalizePhoneInput(e.target.value);
    setPhone(normalized);
    if (formError) setFormError('');
  };

  if (cart.length === 0) {
    return (
      <div className="py-32 text-center text-ink bg-canvas min-h-screen">
        <SEO title="Checkout - Dulhan BD" url="https://dulhanbd.com/checkout" noindex={true} />
        <h2 className="text-2xl font-bold mb-4">আপনার কার্ট খালি</h2>
        <button onClick={() => navigate('/shop')} className="text-brand hover:text-brand-hover underline font-semibold">
          শপিং করুন
        </button>
      </div>
    );
  }

  const showError = (msg: string) => {
    setFormError(msg);
    toast.error(msg);
  };

  const handleOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (honeypot.trim().length > 0) {
      return showError('অবৈধ অনুরোধ শনাক্ত করা হয়েছে।');
    }

    const nameCheck = validateCustomerName(name);
    if (!nameCheck.valid) return showError(nameCheck.error || 'সঠিক নাম লিখুন');

    const cleanPhone = normalizePhoneInput(phone);
    const phoneCheck = validateBangladeshPhone(cleanPhone);
    if (!phoneCheck.valid) return showError(phoneCheck.error || '১১ ডিজিটের সঠিক মোবাইল নম্বর দিন');

    const addressCheck = validateCustomerAddress(address);
    if (!addressCheck.valid) return showError(addressCheck.error || 'সঠিক ঠিকানা লিখুন');

    const cleanTrxId = trxId.trim().toUpperCase();
    if (paymentMethod === 'bkash') {
      const trxCheck = validateBkashTrxId(cleanTrxId);
      if (!trxCheck.valid) return showError(trxCheck.error || 'বিকাশ TrxID প্রয়োজন');
    }

    const antiFakeEnabled = siteSettings.antiFakeEnabled !== false;
    const cooldownMinutes = Math.max(1, Number(siteSettings.orderCooldownMinutes ?? 10));
    const maxPendingOrders = Math.max(1, Number(siteSettings.maxPendingOrdersPerPhone ?? 2));

    setLoading(true);
    const orderPath = 'orders';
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
              setLoading(false);
              return showError(`একই নম্বর থেকে কিছুক্ষণ পর পর অর্ডার করা যাবে না। অনুগ্রহ করে ${waitMins} মিনিট পর চেষ্টা করুন।`);
            }
            if (elapsedMs < 2 * 60 * 1000) {
              setLoading(false);
              return showError('খুব দ্রুত একাধিক অর্ডার করা যাবে না। অনুগ্রহ করে ২ মিনিট পর আবার চেষ্টা করুন।');
            }
          }
        } catch {
          // ignore localStorage parse errors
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
          setLoading(false);
          return showError('দুঃখিত, এই মোবাইল নম্বরটি থেকে অর্ডার করা সাময়িকভাবে বন্ধ রয়েছে।');
        }
      } catch (err) {
        console.error('Blocked phone check warning:', err);
      }

      // 3. Check duplicate / pending order limits in Firestore for this phone number
      if (antiFakeEnabled) {
        try {
          const existingQ = query(collection(db, orderPath), where('customerPhone', '==', cleanPhone));
          const existingSnap = await getDocs(existingQ);
          let pendingCount = 0;
          let latestOrderMs = 0;

          existingSnap.docs.forEach((d) => {
            const o = d.data();
            if (o.status === 'pending') {
              pendingCount += 1;
            }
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
            setLoading(false);
            return showError(
              `এই মোবাইল নম্বরে ইতিমধ্যে ${pendingCount}টি অপেক্ষমান (Pending) অর্ডার রয়েছে। আগের অর্ডার কনফার্ম হওয়ার পর নতুন অর্ডার করুন।`
            );
          }

          if (latestOrderMs > 0) {
            const elapsed = Date.now() - latestOrderMs;
            const cooldownMs = cooldownMinutes * 60 * 1000;
            if (elapsed < cooldownMs) {
              const waitMins = Math.max(1, Math.ceil((cooldownMs - elapsed) / 60000));
              setLoading(false);
              return showError(`এই নম্বর থেকে সম্প্রতি একটি অর্ডার করা হয়েছে। অনুগ্রহ করে ${waitMins} মিনিট পর চেষ্টা করুন।`);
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
            }),
          });
          const parsed = await parseJsonResponse<{
            allowed?: boolean;
            orderToken?: string;
            error?: string;
          }>(verifyRes, 'POST /api/anti-fake/verify-order');

          if (parsed.isStaticSpaFallback) {
            // Static Firebase Hosting (no Node/Express backend running):
            // Proceed using strict client validations + Firestore blacklist/duplicate checks + Firestore Security Rules.
            verifiedByServer = false;
          } else if (!parsed.isJson) {
            setLoading(false);
            return showError(parsed.error || 'সার্ভার ভেরিফিকেশন API থেকে JSON রেসপন্স পাওয়া যায়নি।');
          } else if (!parsed.ok || !parsed.data?.allowed) {
            setLoading(false);
            return showError(parsed.error || parsed.data?.error || 'অর্ডার যাচাই সফল হয়নি।');
          } else {
            orderToken = parsed.data.orderToken || '';
            verifiedByServer = true;
          }
        } catch (verifyErr) {
          console.error('Server verification network error:', verifyErr);
          setLoading(false);
          return showError('সার্ভারের সাথে সংযোগ করা যাচ্ছে না। অনুগ্রহ করে আবার চেষ্টা করুন।');
        }
      }

      // 5. Sync authenticated user if logged in
      let authorId = 'guest';
      if (user) {
        const syncedUser = await ensureUserRecord();
        if (!syncedUser) {
          throw new Error('User synchronization failed.');
        }
        authorId = syncedUser.id || user.uid;
      }

      const orderData = {
        userId: authorId,
        customerName: name.trim(),
        customerPhone: cleanPhone,
        customerAddress: address.trim(),
        note: note.trim(),
        items: cart.map((c) => ({
          id: c.id,
          name: c.variation ? `${c.name} - ${c.variation}` : c.name,
          price: c.price,
          qty: c.qty,
          variation: c.variation || null,
          image: c.image || '',
        })),
        totalAmount: finalTotal,
        deliveryCharge: deliveryCharge,
        paymentMethod: paymentMethod,
        trxId: paymentMethod === 'bkash' ? cleanTrxId : '',
        status: 'pending',
        antiFakeVerified: verifiedByServer,
        createdAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, orderPath), orderData);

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

      import('../utils/tracking').then(({ trackPixelEvent }) => {
        trackPixelEvent(
          'Purchase',
          {
            value: finalTotal,
            currency: 'BDT',
            transaction_id: docRef.id,
            contents: cart.map((item) => ({
              id: item.id,
              quantity: item.qty,
            })),
            content_type: 'product',
            num_items: cart.length,
          },
          {
            phone: cleanPhone,
            name: name.trim(),
            email: email.trim(),
          }
        );
      });

      // Trigger automatic email for admin using FormSubmit
      try {
        const orderDetails = cart.map((item) => `${item.name} x ${item.qty} (৳${item.price * item.qty})`).join('\n');

        fetch(`https://formsubmit.co/ajax/${supportEmail}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            _subject: `New Order Received! #${docRef.id}`,
            _template: 'table',
            Name: name.trim(),
            Phone: cleanPhone,
            Email: email || 'Not provided',
            Address: address.trim(),
            Order_ID: docRef.id,
            Total: `৳${finalTotal}`,
            Items: orderDetails,
            Note: note.trim(),
          }),
        }).catch((err) => console.error('Failed to trigger FormSubmit:', err));
      } catch (e) {
        console.error('FormSubmit send trigger failed', e);
      }

      if (user) {
        toast.success('অর্ডার সফল হয়েছে!');
        navigate('/dashboard');
      } else {
        toast.success(`অর্ডার সফল হয়েছে! আপনার অর্ডার আইডি: ${docRef.id}`, { duration: 10000 });
        navigate(`/tracking?id=${docRef.id}`);
      }
      clearCart();
    } catch (error) {
      console.error('Final error catch:', error);
      const e = error as Error;
      try {
        handleFirestoreError(e, OperationType.WRITE, orderPath);
      } catch {
        // toast displays user-friendly error below
      }
      showError('অর্ডার করতে সমস্যা হয়েছে: ' + (e.message || 'সার্ভার রেসপন্স দিচ্ছে না'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="py-10 sm:py-14 px-4 sm:px-6 max-w-6xl mx-auto text-ink bg-canvas min-h-screen">
      <SEO title="Checkout - Dulhan BD" url="https://dulhanbd.com/checkout" noindex={true} />
      <h1 className="text-2xl sm:text-3xl font-bold mb-8">চেকআউট</h1>

      <div className="grid lg:grid-cols-2 gap-8">
        <div className="bg-surface p-6 sm:p-8 rounded-lg border border-border-subtle">
          <h2 className="text-xl font-bold mb-6 text-ink">ডেলিভারি ইনফরমেশন</h2>
          <form id="checkout-form" onSubmit={handleOrder} className="space-y-5 relative">
            {/* Hidden Honeypot field */}
            <div className="absolute -left-[9999px] opacity-0 h-0 w-0 overflow-hidden pointer-events-none" aria-hidden="true">
              <label htmlFor="company_website">Website</label>
              <input
                id="company_website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1.5 text-ink">
                আপনার নাম <span className="text-terracotta">*</span>
              </label>
              <input
                required
                minLength={3}
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                type="text"
                className="w-full bg-canvas border border-border-subtle rounded-md px-4 py-3 text-sm focus:outline-none focus:border-brand transition-colors"
                placeholder="সম্পূর্ণ নাম"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-sm font-semibold text-ink">
                  মোবাইল নম্বর (অবশ্যই ১১ ডিজিট) <span className="text-terracotta">*</span>
                </label>
                <span
                  className={`text-xs font-bold tabular-nums ${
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
                required
                value={phone}
                onChange={handlePhoneChange}
                type="tel"
                inputMode="numeric"
                maxLength={11}
                minLength={11}
                pattern="01[3-9][0-9]{8}"
                autoComplete="tel-national"
                className={`w-full bg-canvas border rounded-md px-4 py-3 text-sm font-mono tracking-wider focus:outline-none transition-colors ${
                  phone.length === 11 && phoneValidation?.valid
                    ? 'border-emerald-600'
                    : phone.length === 11 && phoneValidation && !phoneValidation.valid
                      ? 'border-terracotta'
                      : 'border-border-subtle focus:border-brand'
                }`}
                placeholder="01XXXXXXXXX"
              />
              {phone.length === 0 && (
                <p className="text-xs text-muted mt-1.5">
                  ১১ ডিজিটের সচল বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)
                </p>
              )}
              {phone.length > 0 && phone.length < 11 && (
                <p className="text-xs text-amber-700 mt-1.5 flex items-center gap-1 font-medium">
                  <AlertCircle size={13} />
                  আরও {11 - phone.length}টি সংখ্যা লিখুন (কম বা বেশি লেখা যাবে না)
                </p>
              )}
              {phone.length === 11 && phoneValidation?.valid && (
                <p className="text-xs text-emerald-700 mt-1.5 flex items-center gap-1 font-medium">
                  <CheckCircle2 size={13} />
                  ১১ ডিজিটের সঠিক মোবাইল নম্বর
                </p>
              )}
              {phone.length === 11 && phoneValidation && !phoneValidation.valid && (
                <p className="text-xs text-terracotta mt-1.5 flex items-center gap-1 font-medium">
                  <AlertCircle size={13} />
                  {phoneValidation.error}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1.5 text-ink">
                ইমেইল <span className="text-muted font-normal">(অপশনাল, কনফার্মেশন এর জন্য)</span>
              </label>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                className="w-full bg-canvas border border-border-subtle rounded-md px-4 py-3 text-sm focus:outline-none focus:border-brand transition-colors"
                placeholder="example@example.com"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1.5 text-ink">
                ঠিকানা <span className="text-terracotta">*</span>
              </label>
              <textarea
                required
                minLength={10}
                maxLength={500}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full bg-canvas border border-border-subtle rounded-md px-4 py-3 text-sm min-h-[96px] focus:outline-none focus:border-brand transition-colors"
                placeholder="বাসা নম্বর, রোড, এলাকা, থানা, জেলা"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1.5 text-ink">অর্ডার নোট (অপশনাল)</label>
              <textarea
                maxLength={500}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full bg-canvas border border-border-subtle rounded-md px-4 py-3 text-sm min-h-[76px] focus:outline-none focus:border-brand transition-colors"
                placeholder="অর্ডারের বিষয়ে কোনো বিশেষ নির্দেশনা থাকলে এখানে লিখুন..."
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1.5 text-ink">
                ডেলিভারি এরিয়া <span className="text-terracotta">*</span>
              </label>
              <div className="flex gap-3">
                <label
                  className={`flex-1 p-3.5 rounded-md border cursor-pointer text-center transition-colors ${
                    deliveryArea === 'inside' ? 'border-brand bg-accent' : 'border-border-subtle bg-canvas'
                  }`}
                >
                  <input type="radio" className="hidden" checked={deliveryArea === 'inside'} onChange={() => setDeliveryArea('inside')} />
                  <div className="font-bold text-sm text-ink">ঢাকার ভিতরে</div>
                  <div className="text-brand font-bold text-sm mt-1 tabular-nums">{hasFreeDelivery ? 'ফ্রি' : `৳${deliveryInside}`}</div>
                </label>
                <label
                  className={`flex-1 p-3.5 rounded-md border cursor-pointer text-center transition-colors ${
                    deliveryArea === 'outside' ? 'border-brand bg-accent' : 'border-border-subtle bg-canvas'
                  }`}
                >
                  <input type="radio" className="hidden" checked={deliveryArea === 'outside'} onChange={() => setDeliveryArea('outside')} />
                  <div className="font-bold text-sm text-ink">ঢাকার বাইরে</div>
                  <div className="text-brand font-bold text-sm mt-1 tabular-nums">{hasFreeDelivery ? 'ফ্রি' : `৳${deliveryOutside}`}</div>
                </label>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1.5 text-ink">
                পেমেন্ট মেথড <span className="text-terracotta">*</span>
              </label>
              <div className="flex gap-3 mb-4">
                <label
                  className={`flex-1 p-3.5 rounded-md border cursor-pointer text-center transition-colors ${
                    paymentMethod === 'cod' ? 'border-brand bg-accent' : 'border-border-subtle bg-canvas'
                  }`}
                >
                  <input type="radio" className="hidden" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} />
                  <div className="font-bold text-sm text-ink">ক্যাশ অন ডেলিভারি</div>
                  <div className="text-xs mt-1 text-muted">পণ্য হাতে পেয়ে পেমেন্ট</div>
                </label>
                <label
                  className={`flex-1 p-3.5 rounded-md border cursor-pointer text-center transition-colors ${
                    paymentMethod === 'bkash' ? 'border-[#E2136E] bg-[#E2136E]/5' : 'border-border-subtle bg-canvas'
                  }`}
                >
                  <input type="radio" className="hidden" checked={paymentMethod === 'bkash'} onChange={() => setPaymentMethod('bkash')} />
                  <div className="font-bold text-sm text-[#E2136E]">বিকাশ</div>
                  <div className="text-xs mt-1 text-muted">
                    {cart.some((item) => item.customBkashDiscount && item.customBkashDiscount > 0)
                      ? 'স্পেশাল ডিসকাউন্ট!'
                      : `${bkashDiscountPct}% ডিসকাউন্ট!`}
                  </div>
                </label>
              </div>

              {paymentMethod === 'bkash' && (
                <div className="bg-[#E2136E]/5 border border-[#E2136E]/25 p-4 rounded-md">
                  <div className="text-[#E2136E] font-bold text-base mb-1 tabular-nums">{bkashNumber}</div>
                  <div className="text-xs text-muted mb-3 font-medium">পার্সোনাল নম্বর — Send Money করুন</div>
                  <label className="block text-xs font-semibold mb-1.5 text-ink">
                    ট্রানজেকশন আইডি (TrxID) <span className="text-[#E2136E]">*</span>
                  </label>
                  <input
                    required
                    value={trxId}
                    onChange={(e) => setTrxId(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 14))}
                    type="text"
                    className="w-full bg-surface border border-border-subtle rounded-md px-4 py-2.5 text-sm font-mono uppercase focus:outline-none focus:border-[#E2136E]"
                    placeholder="যেমন: 8GF8HJ9K2L"
                  />
                </div>
              )}
            </div>

            {formError && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm font-medium flex items-start gap-2">
                <AlertCircle size={18} className="shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}
          </form>
        </div>

        <div>
          <div className="bg-surface p-6 sm:p-8 rounded-lg border border-border-subtle sticky top-24">
            <h2 className="text-xl font-bold mb-6 text-ink pb-3 border-b border-border-soft">অর্ডার সামারি</h2>
            <div className="space-y-3 mb-6">
              {cart.map((item) => {
                const itemKey = item.variation ? `${item.id}-${item.variation}` : item.id;
                return (
                  <div key={itemKey} className="flex justify-between items-center text-sm">
                    <span className="product-name text-ink font-medium">
                      {item.name} {item.variation && <span className="text-brand ml-1">({item.variation})</span>}{' '}
                      <span className="text-muted">× {item.qty}</span>
                    </span>
                    <span className="font-bold text-ink tabular-nums">৳{Number(item.price * item.qty).toLocaleString('en-US')}</span>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-border-soft pt-4 space-y-2.5 mb-6 text-sm">
              <div className="flex justify-between">
                <span className="text-muted font-medium">সাবটোটাল</span>
                <span className="font-bold text-ink tabular-nums">৳{cartTotal.toLocaleString('en-US')}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-brand">
                  <span className="font-medium">বিকাশ ডিসকাউন্ট</span>
                  <span className="font-bold tabular-nums">-৳{discount.toLocaleString('en-US')}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted font-medium">ডেলিভারি চার্জ</span>
                <span className="font-bold text-ink tabular-nums">
                  {deliveryCharge === 0 ? 'ফ্রি' : `৳${deliveryCharge.toLocaleString('en-US')}`}
                </span>
              </div>
            </div>

            <div className="border-t border-border-subtle pt-4 mb-6">
              <div className="flex justify-between text-xl font-bold text-ink tabular-nums">
                <span>সর্বমোট</span>
                <span className="text-brand">৳{finalTotal.toLocaleString('en-US')}</span>
              </div>
            </div>

            <button
              form="checkout-form"
              type="submit"
              disabled={loading}
              className="w-full bg-brand hover:bg-brand-hover text-white py-3.5 rounded-md font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {loading ? 'যাচাই ও প্রসেস হচ্ছে...' : 'অর্ডার কনফার্ম করুন'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
