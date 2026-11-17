/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase';
import { collection, query, where, getDocs, doc, updateDoc } from 'firebase/firestore';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const { user, userId, userData } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrders = async () => {
      if (!userId) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const q = query(collection(db, 'orders'), where('userId', '==', userId));
        const querySnapshot = await getDocs(q);
        const data = querySnapshot.docs
          .map((d) => ({
            id: d.id,
            ...d.data(),
          }))
          .sort((a: any, b: any) => {
            const dateA = a.createdAt?.toDate
              ? a.createdAt.toDate().getTime()
              : new Date(a.createdAt || 0).getTime();
            const dateB = b.createdAt?.toDate
              ? b.createdAt.toDate().getTime()
              : new Date(b.createdAt || 0).getTime();
            return dateB - dateA;
          });

        setOrders(data || []);
      } catch (error) {
        console.error('Error fetching orders:', error);
        toast.error('অর্ডার লোড করতে সমস্যা হয়েছে');
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, [userId]);

  const handleCancelOrder = async (orderId: string) => {
    setLoading(true);
    try {
      const orderRef = doc(db, 'orders', orderId);
      await updateDoc(orderRef, { status: 'cancelled' });
      toast.success('অর্ডার ক্যানসেল করা হয়েছে');
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'cancelled' } : o))
      );
    } catch (error: any) {
      console.error('Error cancelling order:', error);
      const errorMessage =
        error.code === 'permission-denied'
          ? 'আপনার এই অর্ডারটি ক্যানসেল করার অনুমতি নেই'
          : 'অর্ডার ক্যানসেল করতে সমস্যা হয়েছে';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  if (!user || loading) {
    return <div className="py-20 text-center text-muted text-sm">লোড হচ্ছে...</div>;
  }

  return (
    <div className="py-8 sm:py-12 px-3 sm:px-6 max-w-6xl mx-auto text-ink min-h-screen">
      <h1 className="text-2xl sm:text-3xl font-bold mb-6">মাই ড্যাশবোর্ড</h1>

      <div className="bg-surface p-5 rounded-lg border border-border-subtle mb-8">
        <h2 className="text-base font-bold mb-2 text-ink">প্রোফাইল তথ্য</h2>
        <div className="text-sm text-muted">
          নাম:{' '}
          <span className="text-ink font-semibold">{userData?.name || user.displayName}</span>
        </div>
        <div className="text-sm text-muted">
          ইমেইল: <span className="text-ink font-semibold">{user.email}</span>
        </div>
      </div>

      <h2 className="text-xl font-bold mb-4 text-ink">আমার অর্ডারসমূহ</h2>

      {orders.length === 0 ? (
        <div className="bg-surface p-10 text-center rounded-lg border border-border-subtle">
          <p className="text-muted text-sm mb-4">আপনি এখনো কোনো অর্ডার করেননি।</p>
          <Link
            to="/shop"
            className="inline-block px-5 py-2.5 bg-brand text-white rounded-md text-xs sm:text-sm font-semibold hover:bg-brand-hover"
          >
            কালেকশন দেখুন
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className="bg-surface p-5 rounded-lg border border-border-subtle flex flex-col md:flex-row justify-between gap-4"
            >
              <div>
                <div className="text-xs text-muted mb-1 tabular-nums">
                  অর্ডার আইডি: #{order.id.slice(0, 8).toUpperCase()}
                </div>
                <div className="text-xs text-muted mb-3">
                  {order.createdAt?.toDate
                    ? order.createdAt.toDate().toLocaleDateString('bn-BD', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })
                    : ''}
                </div>

                <div className="space-y-1.5">
                  {order.items?.map((item: any, idx: number) => (
                    <div key={`${item.id}-${idx}`} className="text-sm font-medium text-ink">
                      {item.name}{' '}
                      <span className="text-brand font-bold tabular-nums">× {item.qty}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="md:text-right flex flex-col justify-between items-start md:items-end">
                <div>
                  <div className="font-bold text-lg mb-2 text-ink tabular-nums">
                    ৳{(order.totalAmount || 0).toLocaleString('en-US')}
                  </div>
                  <div
                    className={`inline-block px-2.5 py-1 rounded-sm text-xs font-semibold ${
                      order.status === 'pending'
                        ? 'bg-amber-100 text-amber-800'
                        : order.status === 'confirmed'
                        ? 'bg-accent text-brand'
                        : order.status === 'processing'
                        ? 'bg-accent text-brand'
                        : order.status === 'shipped'
                        ? 'bg-accent text-brand'
                        : order.status === 'delivered'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-terracotta/10 text-terracotta'
                    }`}
                  >
                    {order.status === 'pending'
                      ? 'অপেক্ষমান'
                      : order.status === 'confirmed'
                      ? 'নিশ্চিত করা হয়েছে'
                      : order.status === 'processing'
                      ? 'প্রসেসিং'
                      : order.status === 'shipped'
                      ? 'ডেলিভারিতে'
                      : order.status === 'delivered'
                      ? 'ডেলিভার্ড'
                      : order.status === 'cancelled'
                      ? 'ক্যান্সেলড'
                      : order.status}
                  </div>
                </div>

                {order.status === 'pending' && (
                  <button
                    type="button"
                    onClick={() => handleCancelOrder(order.id)}
                    className="text-xs text-terracotta hover:underline mt-3 font-semibold"
                  >
                    অর্ডার ক্যানসেল করুন
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
