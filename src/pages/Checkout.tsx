import React, { useState, useEffect, useRef } from 'react';
import { useCart } from '../context/CartContext';
import { useAuth, handleFirestoreError, OperationType } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import SEO from '../components/SEO';
import { isProductOutOfStock } from '../components/ProductCard';
import { trackPixelEvent } from '../utils/tracking';
import { formatImageUrl } from '../utils/formatImage';

export default function Checkout() {
  const { cart, cartTotal, clearCart } = useCart();
  const { user, ensureUserRecord } = useAuth();
  const { siteSettings, getProductById } = useData();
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

  const initiateCheckoutSentRef = useRef(false);

  const deliveryInside = Number(siteSettings.deliveryChargeInside ?? 70);
  const deliveryOutside = Number(siteSettings.deliveryChargeOutside ?? 120);
  const bkashDiscountPercentage = Number(siteSettings.bkashDiscountPercentage ?? 10);
  const bkashNumber = siteSettings.bkashNumber || '01580739209';
  const supportEmail = siteSettings.supportEmail || 'dulhanbd11@gmail.com';

  useEffect(() => {
    if (user) {
      if (!name && user.displayName) setName(user.displayName);
      if (!email && user.email) setEmail(user.email);
    }
  }, [user]);

  useEffect(() => {
    if (cart.length > 0 && !initiateCheckoutSentRef.current) {
      initiateCheckoutSentRef.current = true;
      trackPixelEvent('InitiateCheckout', {
        value: cartTotal,
        currency: 'BDT',
        num_items: cart.length,
        content_ids: cart.map((i) => i.id),
      });
    }
  }, [cart.length]);

  const hasFreeDelivery = cart.some((item) => item.freeDelivery);
  const deliveryCharge = hasFreeDelivery
    ? 0
    : deliveryArea === 'inside'
    ? deliveryInside
    : deliveryOutside;

  let discount = 0;
  if (paymentMethod === 'bkash') {
    discount = cart.reduce((total, item) => {
      const pct =
        item.customBkashDiscount && item.customBkashDiscount > 0
          ? item.customBkashDiscount
          : bkashDiscountPercentage;
      return total + Math.round(item.price * item.qty * (pct / 100));
    }, 0);
  }

  const finalTotal = Math.max(0, cartTotal - discount + deliveryCharge);

  if (cart.length === 0) {
    return (
      <div className="py-24 px-4 text-center text-ink max-w-md mx-auto">
        <SEO title="Checkout - Dulhan BD" url="https://dulhanbd.com/checkout" />
        <h2 className="text-xl font-bold mb-3">আপনার কার্ট খালি</h2>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-5 py-2.5 rounded-md bg-brand text-white text-sm font-semibold hover:bg-brand-hover"
        >
          শপিং করুন
        </button>
      </div>
    );
  }

  const handleOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !address.trim()) {
      return toast.error('নাম, মোবাইল নম্বর এবং ঠিকানা পূরণ করুন');
    }
    if (paymentMethod === 'bkash' && !trxId.trim()) {
      return toast.error('বিকাশ TrxID প্রয়োজন');
    }

    // Strict stock check against current catalog
    const outOfStockItem = cart.find((c) => {
      const prod = getProductById(c.id);
      return prod ? isProductOutOfStock(prod) : false;
    });
    if (outOfStockItem) {
      return toast.error(
        `দুঃখিত, "${outOfStockItem.name}" বর্তমানে স্টক আউট। কার্ট থেকে সরিয়ে পুনরায় চেষ্টা করুন।`
      );
    }

    setLoading(true);
    const orderPath = 'orders';
    try {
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
        customerPhone: phone.trim(),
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
        deliveryCharge,
        paymentMethod,
        trxId: paymentMethod === 'bkash' ? trxId.trim() : '',
        status: 'pending',
        createdAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, orderPath), orderData);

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
          num_items: cart.reduce((acc, i) => acc + i.qty, 0),
        },
        {
          phone: phone.trim(),
          email: email.trim() || undefined,
          name: name.trim(),
        }
      );

      try {
        const orderDetails = cart
          .map((item) => `${item.name} x ${item.qty} (৳${item.price * item.qty})`)
          .join('\n');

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
            Phone: phone.trim(),
            Email: email.trim() || 'Not provided',
            Address: address.trim(),
            Order_ID: docRef.id,
            Total: `৳${finalTotal}`,
            Payment:
              paymentMethod === 'bkash' ? `bKash (TrxID: ${trxId.trim()})` : 'Cash on Delivery',
            Items: orderDetails,
            Note: note.trim(),
          }),
        }).catch((err) => console.error('Failed to trigger FormSubmit:', err));
      } catch (err) {
        console.error('FormSubmit send trigger failed', err);
      }

      clearCart();
      if (user) {
        toast.success('অর্ডার সফল হয়েছে!');
        navigate('/dashboard');
      } else {
        toast.success(`অর্ডার সফল হয়েছে! আপনার অর্ডার আইডি: ${docRef.id}`, {
          duration: 10000,
        });
        navigate(`/tracking?id=${docRef.id}`);
      }
    } catch (error) {
      const e = error as Error;
      handleFirestoreError(e, OperationType.WRITE, orderPath);
      toast.error('অর্ডার করতে সমস্যা হয়েছে: ' + (e.message || 'সার্ভার রেসপন্স দিচ্ছে না'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="py-8 sm:py-12 px-3 sm:px-6 max-w-6xl mx-auto text-ink min-h-screen">
      <SEO title="Checkout - Dulhan BD" url="https://dulhanbd.com/checkout" />
      <h1 className="text-2xl sm:text-3xl font-bold mb-6">অর্ডার চেকআউট</h1>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-surface p-5 sm:p-7 rounded-lg border border-border-subtle">
          <h2 className="text-lg font-bold mb-5 pb-3 border-b border-border-soft text-ink">
            ডেলিভারি ইনফরমেশন
          </h2>
          <form id="checkout-form" onSubmit={handleOrder} className="space-y-4">
            <div>
              <label className="block text-xs sm:text-sm font-semibold mb-1.5 text-ink">
                আপনার নাম <span className="text-terracotta">*</span>
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                type="text"
                className="w-full bg-canvas border border-border-subtle rounded-md px-3.5 py-2.5 text-sm focus:outline-none focus:border-brand"
                placeholder="সম্পূর্ণ নাম লিখুন"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs sm:text-sm font-semibold mb-1.5 text-ink">
                  মোবাইল নম্বর <span className="text-terracotta">*</span>
                </label>
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  type="tel"
                  className="w-full bg-canvas border border-border-subtle rounded-md px-3.5 py-2.5 text-sm focus:outline-none focus:border-brand tabular-nums"
                  placeholder="01XXXXXXXXX"
                />
              </div>
              <div>
                <label className="block text-xs sm:text-sm font-semibold mb-1.5 text-ink">
                  ইমেইল <span className="text-muted font-normal">(অপশনাল)</span>
                </label>
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  type="email"
                  className="w-full bg-canvas border border-border-subtle rounded-md px-3.5 py-2.5 text-sm focus:outline-none focus:border-brand"
                  placeholder="example@gmail.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-semibold mb-1.5 text-ink">
                ঠিকানা <span className="text-terracotta">*</span>
              </label>
              <textarea
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full bg-canvas border border-border-subtle rounded-md px-3.5 py-2.5 text-sm min-h-[88px] focus:outline-none focus:border-brand"
                placeholder="বাসা নম্বর, রোড, এলাকা, থানা ও জেলা"
              />
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-semibold mb-1.5 text-ink">
                অর্ডার নোট (অপশনাল)
              </label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full bg-canvas border border-border-subtle rounded-md px-3.5 py-2.5 text-sm min-h-[70px] focus:outline-none focus:border-brand"
                placeholder="বিশেষ কোনো নির্দেশনা থাকলে লিখুন..."
              />
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-semibold mb-2 text-ink">
                ডেলিভারি এরিয়া <span className="text-terracotta">*</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label
                  className={`p-3.5 rounded-md border cursor-pointer transition-colors ${
                    deliveryArea === 'inside'
                      ? 'border-brand bg-accent'
                      : 'border-border-subtle bg-canvas hover:border-brand/40'
                  }`}
                >
                  <input
                    type="radio"
                    className="hidden"
                    checked={deliveryArea === 'inside'}
                    onChange={() => setDeliveryArea('inside')}
                  />
                  <div className="font-bold text-sm text-ink">ঢাকার ভিতরে</div>
                  <div className="text-brand font-bold text-xs mt-0.5 tabular-nums">
                    {hasFreeDelivery ? 'ফ্রি' : `৳${deliveryInside}`}
                  </div>
                </label>

                <label
                  className={`p-3.5 rounded-md border cursor-pointer transition-colors ${
                    deliveryArea === 'outside'
                      ? 'border-brand bg-accent'
                      : 'border-border-subtle bg-canvas hover:border-brand/40'
                  }`}
                >
                  <input
                    type="radio"
                    className="hidden"
                    checked={deliveryArea === 'outside'}
                    onChange={() => setDeliveryArea('outside')}
                  />
                  <div className="font-bold text-sm text-ink">ঢাকার বাইরে</div>
                  <div className="text-brand font-bold text-xs mt-0.5 tabular-nums">
                    {hasFreeDelivery ? 'ফ্রি' : `৳${deliveryOutside}`}
                  </div>
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-semibold mb-2 text-ink">
                পেমেন্ট মেথড <span className="text-terracotta">*</span>
              </label>
              <div className="grid grid-cols-2 gap-3 mb-3">
                <label
                  className={`p-3.5 rounded-md border cursor-pointer text-center transition-colors ${
                    paymentMethod === 'cod'
                      ? 'border-brand bg-accent'
                      : 'border-border-subtle bg-canvas hover:border-brand/40'
                  }`}
                >
                  <input
                    type="radio"
                    className="hidden"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                  />
                  <div className="font-bold text-sm text-ink">ক্যাশ অন ডেলিভারি</div>
                  <div className="text-xs mt-0.5 text-muted">হাতে পেয়ে পরিশোধ</div>
                </label>

                <label
                  className={`p-3.5 rounded-md border cursor-pointer text-center transition-colors ${
                    paymentMethod === 'bkash'
                      ? 'border-[#E2136E] bg-[#E2136E]/5'
                      : 'border-border-subtle bg-canvas hover:border-[#E2136E]/40'
                  }`}
                >
                  <input
                    type="radio"
                    className="hidden"
                    checked={paymentMethod === 'bkash'}
                    onChange={() => setPaymentMethod('bkash')}
                  />
                  <div className="font-bold text-sm text-[#E2136E]">বিকাশ</div>
                  <div className="text-xs mt-0.5 text-muted tabular-nums">
                    {cart.some((i) => i.customBkashDiscount && i.customBkashDiscount > 0)
                      ? 'স্পেশাল ডিসকাউন্ট!'
                      : `${bkashDiscountPercentage}% ডিসকাউন্ট!`}
                  </div>
                </label>
              </div>

              {paymentMethod === 'bkash' && (
                <div className="bg-[#E2136E]/5 border border-[#E2136E]/30 p-4 rounded-md space-y-2">
                  <div className="text-[#E2136E] font-bold text-base tabular-nums">
                    {bkashNumber}
                  </div>
                  <div className="text-xs text-ink font-medium">
                    পার্সোনাল নম্বর — Send Money করে নিচে TrxID দিন
                  </div>
                  <input
                    required
                    value={trxId}
                    onChange={(e) => setTrxId(e.target.value)}
                    type="text"
                    className="w-full bg-surface border border-border-subtle rounded-md px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#E2136E]"
                    placeholder="যেমন: 8GF8HJ..."
                  />
                </div>
              )}
            </div>
          </form>
        </div>

        <div className="lg:col-span-5">
          <div className="bg-surface p-5 sm:p-7 rounded-lg border border-border-subtle sticky top-24">
            <h2 className="text-lg font-bold mb-4 pb-3 border-b border-border-soft text-ink">
              অর্ডার সামারি
            </h2>
            <div className="space-y-3 mb-5">
              {cart.map((item) => {
                const itemKey = item.variation ? `${item.id}-${item.variation}` : item.id;
                return (
                  <div key={itemKey} className="flex justify-between items-center gap-3 text-sm">
                    <div className="flex items-center gap-3 min-w-0">
                      {item.image && (
                        <img
                          src={formatImageUrl(item.image)}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-md object-cover border border-border-soft shrink-0"
                        />
                      )}
                      <span className="text-ink font-medium leading-snug min-w-0">
                        <span className="line-clamp-2">{item.name}</span>
                        {item.variation && (
                          <span className="text-brand block text-xs">({item.variation})</span>
                        )}
                        <span className="text-muted text-xs tabular-nums">× {item.qty}</span>
                      </span>
                    </div>
                    <span className="font-bold text-ink shrink-0 tabular-nums">
                      ৳{(item.price * item.qty).toLocaleString('en-US')}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-border-soft pt-4 space-y-2.5 mb-5 text-sm tabular-nums">
              <div className="flex justify-between">
                <span className="text-muted">সাবটোটাল</span>
                <span className="font-semibold text-ink">
                  ৳{cartTotal.toLocaleString('en-US')}
                </span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-brand">
                  <span>বিকাশ ডিসকাউন্ট</span>
                  <span className="font-semibold">-৳{discount.toLocaleString('en-US')}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted">ডেলিভারি চার্জ</span>
                <span className="font-semibold text-ink">
                  {deliveryCharge === 0 ? 'ফ্রি' : `৳${deliveryCharge.toLocaleString('en-US')}`}
                </span>
              </div>
            </div>

            <div className="border-t border-border-subtle pt-4 mb-6 tabular-nums">
              <div className="flex justify-between text-lg font-bold text-ink">
                <span>সর্বমোট</span>
                <span className="text-brand">৳{finalTotal.toLocaleString('en-US')}</span>
              </div>
            </div>

            <button
              form="checkout-form"
              type="submit"
              disabled={loading}
              className="w-full bg-brand hover:bg-brand-hover text-white py-3.5 px-5 rounded-md font-bold text-sm transition-colors disabled:opacity-60"
            >
              {loading ? 'প্রসেস হচ্ছে...' : 'অর্ডার কনফার্ম করুন'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
