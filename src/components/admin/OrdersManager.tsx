/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useState } from 'react';
import { db } from '../../firebase';
import {
  collection,
  query,
  orderBy,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
} from 'firebase/firestore';
import toast from 'react-hot-toast';
import { X, Package, Copy, Trash2, Check, Search } from 'lucide-react';
import { formatImageUrl } from '../../utils/formatImage';

export default function OrdersManager() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  useEffect(() => {
    let isMounted = true;
    const fetchOrders = async () => {
      try {
        const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
        const querySnapshot = await getDocs(q);
        const data = querySnapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        if (!isMounted) return;
        setOrders(data || []);
      } catch (error) {
        console.error('Error fetching orders:', error);
        if (isMounted) toast.error('অর্ডার লোড করতে সমস্যা হয়েছে');
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchOrders();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleUpdateStatus = async (orderId: string, status: string) => {
    try {
      const orderRef = doc(db, 'orders', orderId);
      await updateDoc(orderRef, { status });
      toast.success('স্ট্যাটাস আপডেট হয়েছে');
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
      if (selectedOrder?.id === orderId) {
        setSelectedOrder((prev: any) => (prev ? { ...prev, status } : null));
      }
    } catch (e) {
      console.error('Error updating order status:', e);
      toast.error('স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে');
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    try {
      await deleteDoc(doc(db, 'orders', orderId));
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
      setConfirmDeleteId(null);
      if (selectedOrder?.id === orderId) setSelectedOrder(null);
      toast.success('অর্ডার ডিলিট করা হয়েছে');
    } catch (err) {
      console.error('Delete order error:', err);
      toast.error('অর্ডার ডিলিট করতে সমস্যা হয়েছে');
    }
  };

  const handleCopy = (value: string, label: string) => {
    navigator.clipboard.writeText(value);
    toast.success(`${label} কপি হয়েছে: ${value}`);
  };

  const filteredOrders = orders.filter((o) => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      const matchId = String(o.id || '').toLowerCase().includes(q);
      const matchPhone = String(o.customerPhone || '').toLowerCase().includes(q);
      const matchName = String(o.customerName || '').toLowerCase().includes(q);
      if (!matchId && !matchPhone && !matchName) return false;
    }
    return true;
  });

  if (loading) return <div className="py-20 text-center text-muted text-sm">লোড হচ্ছে...</div>;

  return (
    <div className="bg-surface p-5 sm:p-6 rounded-lg border border-border-subtle text-ink space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border-soft">
        <div>
          <h2 className="text-xl font-bold text-ink">সকল অর্ডার ({filteredOrders.length})</h2>
          <p className="text-xs text-muted mt-0.5">
            ১-ক্লিকে অর্ডার আইডি/ফোন কপি, স্ট্যাটাস পরিবর্তন ও কুরিয়ার বুকিংয়ের তথ্য দেখুন।
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search
              size={14}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none"
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="নাম, ফোন বা অর্ডার আইডি..."
              className="bg-canvas border border-border-subtle rounded-md pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:border-brand"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-canvas border border-border-subtle rounded-md px-3 py-1.5 text-xs focus:outline-none focus:border-brand"
          >
            <option value="all">সব স্ট্যাটাস</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="processing">Processing</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[820px]">
          <thead>
            <tr className="border-b border-border-subtle text-xs text-muted">
              <th className="p-3 font-semibold">অর্ডার আইডি</th>
              <th className="p-3 font-semibold">কাস্টমার ও ফোন</th>
              <th className="p-3 font-semibold">তারিখ ও পেমেন্ট</th>
              <th className="p-3 font-semibold">মোট</th>
              <th className="p-3 font-semibold">স্ট্যাটাস</th>
              <th className="p-3 font-semibold">অ্যাকশন</th>
            </tr>
          </thead>
          <tbody className="text-sm">
            {filteredOrders.map((order) => (
              <tr
                key={order.id}
                className="border-b border-border-soft hover:bg-canvas transition-colors"
              >
                <td className="p-3">
                  <div className="flex items-center gap-1.5 font-mono text-xs font-bold tabular-nums">
                    <span>#{order.id.slice(0, 8).toUpperCase()}</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(order.id, 'অর্ডার আইডি')}
                      title="সম্পূর্ণ অর্ডার আইডি কপি করুন"
                      className="p-1 rounded hover:bg-accent text-muted hover:text-brand"
                    >
                      <Copy size={13} />
                    </button>
                  </div>
                </td>
                <td className="p-3">
                  <div className="font-bold text-ink">{order.customerName}</div>
                  <div className="flex items-center gap-1.5 text-xs text-muted tabular-nums mt-0.5">
                    <span>{order.customerPhone}</span>
                    {order.customerPhone && (
                      <button
                        type="button"
                        onClick={() => handleCopy(order.customerPhone, 'ফোন নম্বর')}
                        title="ফোন নম্বর কপি করুন"
                        className="p-0.5 rounded hover:bg-accent text-brand"
                      >
                        <Copy size={12} />
                      </button>
                    )}
                  </div>
                  <div className="text-[11px] text-muted mt-0.5 line-clamp-1">
                    {order.customerAddress}
                  </div>
                </td>
                <td className="p-3 text-xs text-muted">
                  <div>
                    {order.createdAt?.toDate
                      ? order.createdAt.toDate().toLocaleDateString('bn-BD')
                      : ''}
                  </div>
                  <div className="mt-1">
                    <span className="px-1.5 py-0.5 rounded-sm bg-canvas border border-border-subtle uppercase text-[10px] font-bold">
                      {order.paymentMethod || 'cod'}
                    </span>
                    {order.trxId && (
                      <span className="ml-1 text-[10px] font-mono text-[#E2136E]">
                        {order.trxId}
                      </span>
                    )}
                  </div>
                </td>
                <td className="p-3 font-bold text-brand tabular-nums">
                  ৳{Number(order.totalAmount || 0).toLocaleString('en-US')}
                </td>
                <td className="p-3">
                  <select
                    value={order.status}
                    onChange={(e) => handleUpdateStatus(order.id, e.target.value)}
                    className="bg-surface border border-border-subtle rounded-md px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-brand"
                  >
                    <option value="pending">Pending</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="processing">Processing</option>
                    <option value="shipped">Shipped</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </td>
                <td className="p-3">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(order)}
                      className="text-xs bg-accent text-brand hover:bg-accent-hover px-3 py-1.5 rounded-md transition-colors font-semibold"
                    >
                      বিস্তারিত
                    </button>
                    {confirmDeleteId === order.id ? (
                      <button
                        type="button"
                        onClick={() => handleDeleteOrder(order.id)}
                        className="text-xs bg-terracotta text-white px-2.5 py-1.5 rounded-md font-bold inline-flex items-center gap-1"
                      >
                        <Check size={12} /> নিশ্চিত
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(order.id)}
                        title="ডিলিট করুন"
                        className="p-1.5 rounded-md border border-border-subtle text-terracotta hover:bg-terracotta hover:text-white transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filteredOrders.length === 0 && (
        <div className="text-center py-10 text-muted text-sm">কোনো অর্ডার পাওয়া যায়নি</div>
      )}

      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/50">
          <div className="bg-surface rounded-lg border border-border-subtle w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-surface border-b border-border-subtle p-4 flex justify-between items-center z-10">
              <h3 className="text-base font-bold flex items-center gap-2 text-ink">
                <Package className="text-brand" size={18} />
                অর্ডার #{selectedOrder.id.slice(0, 8).toUpperCase()}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 bg-canvas hover:bg-accent rounded-md transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 space-y-5">
              <div className="bg-canvas p-4 rounded-md border border-border-subtle">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-bold text-sm text-ink">কাস্টমার তথ্য</h4>
                  <button
                    type="button"
                    onClick={() => handleCopy(selectedOrder.id, 'অর্ডার আইডি')}
                    className="text-xs text-brand font-semibold inline-flex items-center gap-1 hover:underline"
                  >
                    <Copy size={12} /> আইডি কপি
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                  <div>
                    <span className="text-muted block">নাম:</span>
                    <span className="font-semibold text-ink">{selectedOrder.customerName}</span>
                  </div>
                  <div>
                    <span className="text-muted block">ফোন নম্বর:</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(selectedOrder.customerPhone, 'ফোন নম্বর')}
                      className="font-semibold text-brand inline-flex items-center gap-1 tabular-nums hover:underline"
                    >
                      {selectedOrder.customerPhone} <Copy size={12} />
                    </button>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-muted block">ঠিকানা:</span>
                    <span className="font-semibold text-ink">{selectedOrder.customerAddress}</span>
                  </div>
                  {selectedOrder.trxId && (
                    <div>
                      <span className="text-muted block">বিকাশ TrxID:</span>
                      <span className="font-mono font-bold text-[#E2136E]">
                        {selectedOrder.trxId}
                      </span>
                    </div>
                  )}
                  <div className="sm:col-span-2">
                    <span className="text-muted block">অর্ডার নোট:</span>
                    <span className="font-medium text-ink">
                      {selectedOrder.note || 'কোনো নোট নেই'}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-sm text-ink mb-3">প্রোডাক্টসমূহ</h4>
                <div className="space-y-2.5">
                  {selectedOrder.items?.map((item: any, index: number) => (
                    <div
                      key={index}
                      className="flex items-center gap-3 border border-border-subtle p-3 rounded-md bg-surface"
                    >
                      <div className="w-14 h-14 bg-canvas rounded-md overflow-hidden shrink-0 flex items-center justify-center border border-border-soft">
                        {item.image ? (
                          <img
                            src={formatImageUrl(item.image)}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Package size={18} className="text-muted" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h5 className="font-bold text-ink text-xs sm:text-sm line-clamp-1">
                          {item.name}
                        </h5>
                        {item.variation && (
                          <span className="inline-block mt-1 bg-accent px-2 py-0.5 rounded-sm text-[11px] font-semibold text-brand">
                            {item.variation}
                          </span>
                        )}
                      </div>
                      <div className="text-right shrink-0 tabular-nums">
                        <div className="font-bold text-sm text-brand">৳{item.price}</div>
                        <div className="text-xs text-muted">Qty: {item.qty}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-border-subtle pt-4 flex justify-between items-center text-base font-bold tabular-nums">
                <span>সর্বমোট পেমেন্ট:</span>
                <span className="text-brand">
                  ৳{Number(selectedOrder.totalAmount || 0).toLocaleString('en-US')}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
