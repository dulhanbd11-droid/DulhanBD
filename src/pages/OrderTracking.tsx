/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Package, TrendingUp, CheckCircle, Clock } from 'lucide-react';
import { db } from '../firebase';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import SEO from '../components/SEO';

interface OrderData {
  id?: string;
  customerPhone?: string;
  status?: string;
  createdAt?: any;
  items?: Array<{ name: string; qty: number; price: number; variation?: string; image?: string }>;
  totalAmount?: number;
  [key: string]: unknown;
}

export default function OrderTracking() {
  const [searchParams] = useSearchParams();
  const [orderId, setOrderId] = useState(() => searchParams.get('id') || '');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState<OrderData | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const qId = searchParams.get('id');
    if (qId && !orderId) setOrderId(qId);
  }, [searchParams]);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedOrderId = orderId.trim();
    const trimmedPhone = phoneNumber.trim();

    if (!trimmedOrderId || !trimmedPhone) {
      setError('ট্র্যাকিং আইডি এবং ফোন নম্বর দিন');
      return;
    }

    setLoading(true);
    setError('');

    try {
      let foundOrderData: OrderData | null = null;

      // 1. Direct lookup if full 20-char Firestore document ID
      if (trimmedOrderId.length >= 18) {
        const orderRef = doc(db, 'orders', trimmedOrderId);
        const orderSnap = await getDoc(orderRef);
        if (orderSnap.exists()) {
          const data = { id: orderSnap.id, ...orderSnap.data() } as OrderData;
          if (data.customerPhone === trimmedPhone) {
            foundOrderData = data;
          }
        }
      }

      // 2. Fallback query by customerPhone checking full ID or 8-char prefix (case-insensitive)
      if (!foundOrderData) {
        const ordersRef = collection(db, 'orders');
        const q = query(ordersRef, where('customerPhone', '==', trimmedPhone));
        const querySnap = await getDocs(q);

        for (const docSnap of querySnap.docs) {
          const docId = docSnap.id;
          if (
            docId.toLowerCase() === trimmedOrderId.toLowerCase() ||
            docId.slice(0, 8).toLowerCase() === trimmedOrderId.toLowerCase()
          ) {
            foundOrderData = { id: docSnap.id, ...docSnap.data() } as OrderData;
            break;
          }
        }
      }

      if (!foundOrderData) {
        setError('অর্ডার আইডি বা ফোন নম্বরটি সঠিক নয়। দয়া করে সঠিক তথ্য দিয়ে আবার চেষ্টা করুন।');
        setOrder(null);
        return;
      }

      setOrder(foundOrderData);
      setError('');
    } catch (err) {
      console.error('Error tracking order:', err);
      setError('সার্ভারের সাথে যোগাযোগ করা যাচ্ছে না। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।');
    } finally {
      setLoading(false);
    }
  };

  const getStatusDisplay = (status: string) => {
    switch (status) {
      case 'pending':
        return { text: 'অপেক্ষমান', color: 'text-amber-700', bg: 'bg-amber-50', icon: Clock };
      case 'confirmed':
        return { text: 'নিশ্চিত হয়েছে', color: 'text-brand', bg: 'bg-accent', icon: CheckCircle };
      case 'processing':
        return { text: 'প্রসেসিং চলছে', color: 'text-brand', bg: 'bg-accent', icon: TrendingUp };
      case 'shipped':
        return { text: 'ডেলিভারিতে আছে', color: 'text-brand', bg: 'bg-accent', icon: Package };
      case 'delivered':
        return { text: 'ডেলিভারি সম্পন্ন', color: 'text-emerald-700', bg: 'bg-emerald-50', icon: CheckCircle };
      case 'cancelled':
        return { text: 'বাতিল হয়েছে', color: 'text-terracotta', bg: 'bg-terracotta/10', icon: CheckCircle };
      default:
        return { text: 'অপেক্ষমান', color: 'text-muted', bg: 'bg-canvas', icon: Package };
    }
  };

  return (
    <div className="min-h-screen bg-canvas py-10 sm:py-14 px-3 sm:px-6 text-ink">
      <SEO title="Order Tracking - Dulhan BD" url="https://dulhanbd.com/tracking" />
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-ink mb-2">
            অর্ডার <span className="text-brand">ট্র্যাকিং</span>
          </h1>
          <p className="text-xs sm:text-sm text-muted">
            আপনার অর্ডার আইডি (সম্পূর্ণ অথবা প্রথম ৮ অক্ষর) এবং মোবাইল নম্বর দিয়ে লাইভ অবস্থা জানুন
          </p>
        </div>

        <div className="bg-surface rounded-lg border border-border-subtle p-4 sm:p-6 mb-6">
          <form className="flex flex-col md:flex-row gap-3" onSubmit={handleTrack}>
            <div className="flex-1">
              <input
                type="text"
                placeholder="অর্ডার আইডি (যেমন: Y3GEAFAV)"
                className="w-full px-3.5 py-2.5 rounded-md bg-canvas border border-border-subtle text-sm focus:outline-none focus:border-brand"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                required
              />
            </div>
            <div className="flex-1">
              <input
                type="tel"
                placeholder="আপনার মোবাইল নম্বর"
                className="w-full px-3.5 py-2.5 rounded-md bg-canvas border border-border-subtle text-sm focus:outline-none focus:border-brand tabular-nums"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="bg-brand hover:bg-brand-hover text-white px-6 py-2.5 rounded-md text-sm font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-60"
            >
              <Search size={17} />
              <span>{loading ? 'খুঁজছে...' : 'ট্র্যাক করুন'}</span>
            </button>
          </form>
          {error && (
            <p className="text-terracotta mt-3 text-center text-xs sm:text-sm font-medium bg-terracotta/10 p-2.5 rounded-md">
              {error}
            </p>
          )}
        </div>

        {order && (
          <div className="bg-surface rounded-lg border border-border-subtle overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-border-soft bg-canvas flex flex-wrap justify-between items-center gap-4">
              <div>
                <p className="text-xs text-muted mb-0.5">অর্ডার নং</p>
                <p className="text-base sm:text-lg font-bold text-ink tabular-nums">{order.id}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted mb-0.5">অর্ডারের তারিখ</p>
                <p className="text-sm font-semibold text-ink">
                  {order.createdAt
                    ? (order.createdAt.toDate
                        ? order.createdAt.toDate()
                        : new Date(order.createdAt as string)
                      ).toLocaleDateString('bn-BD', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })
                    : 'অজানা'}
                </p>
              </div>
            </div>

            <div className="p-5 sm:p-6">
              <h3 className="text-base font-bold text-ink mb-5 pb-2 border-b border-border-soft">
                ট্র্যাকিং ডিটেইলস
              </h3>

              <div className="mb-8 mt-2">
                <div className="flex items-center w-full">
                  {['pending', 'processing', 'shipped', 'delivered'].map((step, index, array) => {
                    const statusOrder = ['pending', 'processing', 'shipped', 'delivered'];
                    const normalizedStatus =
                      order.status === 'confirmed' ? 'pending' : order.status || 'pending';
                    const currentIndex = statusOrder.indexOf(normalizedStatus);
                    const isActive = index <= currentIndex;
                    const isLast = index === array.length - 1;

                    let StepIcon = Clock;
                    let label = 'অপেক্ষমান';
                    if (step === 'processing') {
                      StepIcon = TrendingUp;
                      label = 'প্রসেসিং';
                    }
                    if (step === 'shipped') {
                      StepIcon = Package;
                      label = 'ডেলিভারিতে';
                    }
                    if (step === 'delivered') {
                      StepIcon = CheckCircle;
                      label = 'ডেলিভার্ড';
                    }

                    return (
                      <React.Fragment key={step}>
                        <div className="flex flex-col items-center flex-1 relative">
                          <div
                            className={`w-9 h-9 sm:w-11 sm:h-11 rounded-md flex items-center justify-center mb-1.5 z-10 border transition-colors ${
                              isActive
                                ? 'bg-brand border-brand text-white'
                                : 'bg-surface border-border-subtle text-muted'
                            }`}
                          >
                            <StepIcon size={18} />
                          </div>
                          <span
                            className={`text-[11px] font-semibold text-center ${
                              isActive ? 'text-brand' : 'text-muted'
                            }`}
                          >
                            {label}
                          </span>
                        </div>
                        {!isLast && (
                          <div className="flex-1 h-0.5 bg-border-subtle relative -mt-5">
                            <div
                              className="absolute h-full bg-brand transition-all duration-500"
                              style={{ width: index < currentIndex ? '100%' : '0%' }}
                            />
                          </div>
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>

              {(() => {
                const statusInfo = getStatusDisplay(order.status || 'pending');
                const StatusIcon = statusInfo.icon;
                return (
                  <div className="flex items-center gap-3.5 mb-6 bg-canvas p-4 rounded-md border border-border-subtle">
                    <div
                      className={`w-10 h-10 rounded-md ${statusInfo.bg} ${statusInfo.color} flex items-center justify-center shrink-0`}
                    >
                      <StatusIcon size={20} />
                    </div>
                    <div>
                      <p className={`text-base font-bold ${statusInfo.color}`}>{statusInfo.text}</p>
                      <p className="text-muted text-xs">অর্ডারটি বর্তমানে এই অবস্থায় আছে।</p>
                    </div>
                  </div>
                );
              })()}

              <h3 className="text-base font-bold text-ink mb-3 pb-2 border-b border-border-soft">
                অর্ডারের বিবরণ
              </h3>
              <div className="space-y-3 mb-5">
                {Array.isArray(order.items) &&
                  order.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-start text-sm gap-4">
                      <div className="flex-1">
                        <span className="font-semibold text-ink">
                          {item.name}{' '}
                          <span className="text-muted font-normal tabular-nums">× {item.qty}</span>
                        </span>
                        {item.variation && (
                          <div className="text-xs text-muted mt-0.5">{item.variation}</div>
                        )}
                      </div>
                      <span className="font-bold text-ink shrink-0 tabular-nums">
                        ৳{(item.price * item.qty).toLocaleString('en-US')}
                      </span>
                    </div>
                  ))}
              </div>

              <div className="flex justify-between border-t border-border-subtle pt-4 text-base sm:text-lg font-bold text-ink tabular-nums">
                <span>মোট পেমেন্ট</span>
                <span className="text-brand">
                  ৳{(order.totalAmount || 0).toLocaleString('en-US')}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
