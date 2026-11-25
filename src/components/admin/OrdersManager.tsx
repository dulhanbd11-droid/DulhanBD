import React, { useEffect, useState, useMemo } from 'react';
import { db } from '../../firebase';
import { collection, query, orderBy, getDocs, doc, updateDoc, getDoc, setDoc } from 'firebase/firestore';
import toast from 'react-hot-toast';
import { X, Package, ShieldAlert, Ban, CheckCircle2, ShieldCheck, AlertTriangle } from 'lucide-react';
import { formatImageUrl } from '../../utils/formatImage';
import { useAuth } from '../../context/AuthContext';
import { normalizePhoneInput, validateBangladeshPhone } from '../../utils/orderValidation';

interface BlockedPhoneEntry {
  phone: string;
  reason?: string;
  orderId?: string;
  blockedBy?: string;
  createdAt?: string;
}

export default function OrdersManager() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [blockedPhones, setBlockedPhones] = useState<Record<string, BlockedPhoneEntry>>({});
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showBlockedModal, setShowBlockedModal] = useState(false);
  const [newBlockPhone, setNewBlockPhone] = useState('');
  const [newBlockReason, setNewBlockReason] = useState('');
  const [savingBlock, setSavingBlock] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const fetchData = async () => {
      try {
        const [ordersSnap, blockedSnap] = await Promise.all([
          getDocs(query(collection(db, 'orders'), orderBy('createdAt', 'desc'))),
          getDoc(doc(db, 'settings', 'blocked_phones')),
        ]);

        if (!isMounted) return;
        const data = ordersSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setOrders(data || []);

        if (blockedSnap.exists()) {
          setBlockedPhones(blockedSnap.data()?.phones || {});
        }
      } catch (error: any) {
        console.error('Error fetching orders:', error);
        if (isMounted) toast.error('অর্ডার লোড করতে সমস্যা হয়েছে');
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchData();
    return () => {
      isMounted = false;
    };
  }, []);

  const phoneOrderCounts = useMemo(() => {
    const counts: Record<string, { total: number; pending: number }> = {};
    orders.forEach((o) => {
      const p = o.customerPhone;
      if (!p) return;
      if (!counts[p]) counts[p] = { total: 0, pending: 0 };
      counts[p].total += 1;
      if (o.status === 'pending') counts[p].pending += 1;
    });
    return counts;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    if (statusFilter === 'all') return orders;
    return orders.filter((o) => o.status === statusFilter);
  }, [orders, statusFilter]);

  const handleUpdateStatus = async (orderId: string, status: string) => {
    try {
      const orderRef = doc(db, 'orders', orderId);
      await updateDoc(orderRef, { status });
      toast.success('স্ট্যাটাস আপডেট হয়েছে');
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
      if (selectedOrder?.id === orderId) {
        setSelectedOrder((prev: any) => (prev ? { ...prev, status } : prev));
      }
    } catch (e: any) {
      console.error('Error updating order status:', e);
      toast.error('স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে');
    }
  };

  const persistBlockedPhones = async (updatedMap: Record<string, BlockedPhoneEntry>) => {
    await setDoc(doc(db, 'settings', 'blocked_phones'), { phones: updatedMap }, { merge: true });
    setBlockedPhones(updatedMap);
  };

  const handleBlockPhone = async (phone: string, orderId?: string, markOrderFake = false, reason = 'ফেইক অর্ডার') => {
    const cleanPhone = normalizePhoneInput(phone);
    if (!cleanPhone) return toast.error('সঠিক মোবাইল নম্বর পাওয়া যায়নি');

    setSavingBlock(true);
    try {
      const updatedMap: Record<string, BlockedPhoneEntry> = {
        ...blockedPhones,
        [cleanPhone]: {
          phone: cleanPhone,
          reason,
          orderId: orderId || '',
          blockedBy: user?.email || 'admin',
          createdAt: new Date().toISOString(),
        },
      };
      await persistBlockedPhones(updatedMap);

      if (markOrderFake && orderId) {
        await updateDoc(doc(db, 'orders', orderId), { status: 'fake' });
        setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: 'fake' } : o)));
        if (selectedOrder?.id === orderId) {
          setSelectedOrder((prev: any) => (prev ? { ...prev, status: 'fake' } : prev));
        }
      }

      toast.success(`${cleanPhone} নম্বরটি ব্লক করা হয়েছে`);
    } catch (e) {
      console.error('Error blocking phone:', e);
      toast.error('নম্বর ব্লক করতে সমস্যা হয়েছে');
    } finally {
      setSavingBlock(false);
    }
  };

  const handleUnblockPhone = async (phone: string) => {
    setSavingBlock(true);
    try {
      const updatedMap = { ...blockedPhones };
      delete updatedMap[phone];
      await setDoc(doc(db, 'settings', 'blocked_phones'), { phones: updatedMap });
      setBlockedPhones(updatedMap);
      toast.success(`${phone} নম্বরটি আনব্লক করা হয়েছে`);
    } catch (e) {
      console.error('Error unblocking phone:', e);
      toast.error('নম্বর আনব্লক করতে সমস্যা হয়েছে');
    } finally {
      setSavingBlock(false);
    }
  };

  const handleManualAddBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = normalizePhoneInput(newBlockPhone);
    const check = validateBangladeshPhone(cleanPhone);
    if (!check.valid) {
      return toast.error(check.error || '১১ ডিজিটের সঠিক মোবাইল নম্বর দিন');
    }
    await handleBlockPhone(cleanPhone, '', false, newBlockReason.trim() || 'ম্যানুয়াল ব্লক (ফেইক/স্প্যাম)');
    setNewBlockPhone('');
    setNewBlockReason('');
  };

  if (loading) return <div className="py-20 text-center">লোড হচ্ছে...</div>;

  const blockedList = Object.values(blockedPhones);

  const filterOptions = [
    { id: 'all', label: `সব (${orders.length})` },
    { id: 'pending', label: `Pending (${orders.filter((o) => o.status === 'pending').length})` },
    { id: 'confirmed', label: `Confirmed (${orders.filter((o) => o.status === 'confirmed').length})` },
    { id: 'delivered', label: `Delivered (${orders.filter((o) => o.status === 'delivered').length})` },
    { id: 'cancelled', label: `Cancelled (${orders.filter((o) => o.status === 'cancelled').length})` },
    { id: 'fake', label: `Fake (${orders.filter((o) => o.status === 'fake').length})` },
  ];

  return (
    <div className="bg-surface p-5 sm:p-6 rounded-lg border border-border-subtle overflow-x-auto text-ink">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h2 className="text-xl font-bold text-ink">সকল অর্ডার</h2>
        <button
          onClick={() => setShowBlockedModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-red-50 text-red-700 hover:bg-red-100 border border-red-200 text-sm font-bold transition-colors"
        >
          <Ban size={16} />
          ব্লকড নম্বর ({blockedList.length})
        </button>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {filterOptions.map((opt) => (
          <button
            key={opt.id}
            onClick={() => setStatusFilter(opt.id)}
            className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors border ${
              statusFilter === opt.id
                ? 'bg-brand text-white border-brand'
                : 'bg-canvas text-ink border-border-subtle hover:bg-accent'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <table className="w-full text-left border-collapse min-w-[850px]">
        <thead>
          <tr className="border-b border-border-subtle text-muted text-sm">
            <th className="p-3 font-medium">অর্ডার আইডি</th>
            <th className="p-3 font-medium">কাস্টমার</th>
            <th className="p-3 font-medium">তারিখ</th>
            <th className="p-3 font-medium">মোট</th>
            <th className="p-3 font-medium">স্ট্যাটাস</th>
            <th className="p-3 font-medium">অ্যাকশন</th>
          </tr>
        </thead>
        <tbody>
          {filteredOrders.map((order) => {
            const phone = order.customerPhone;
            const isBlocked = Boolean(phone && blockedPhones[phone]);
            const counts = phone ? phoneOrderCounts[phone] : undefined;
            const isDuplicateSuspicious = counts && (counts.pending > 1 || counts.total > 2);

            return (
              <tr
                key={order.id}
                className={`border-b border-border-soft hover:bg-canvas/70 transition-colors ${
                  order.status === 'fake' ? 'bg-red-50/40' : ''
                }`}
              >
                <td className="p-3 font-mono text-sm">
                  <div>{order.id.slice(0, 8).toUpperCase()}</div>
                  {order.antiFakeVerified && (
                    <div className="inline-flex items-center gap-1 text-[10px] text-emerald-700 font-sans font-semibold mt-1">
                      <ShieldCheck size={11} /> যাচাইকৃত
                    </div>
                  )}
                </td>
                <td className="p-3">
                  <div className="font-bold text-ink">{order.customerName}</div>
                  <div className="flex flex-wrap items-center gap-2 mt-0.5">
                    <span className="text-xs font-mono text-ink">{phone}</span>
                    {isBlocked && (
                      <span className="text-[10px] font-bold bg-red-100 text-red-700 px-1.5 py-0.5 rounded">
                        ব্লকড
                      </span>
                    )}
                    {isDuplicateSuspicious && (
                      <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded inline-flex items-center gap-0.5">
                        <AlertTriangle size={10} />
                        {counts.total} অর্ডার ({counts.pending} Pending)
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-muted mt-1 line-clamp-1">{order.customerAddress}</div>
                </td>
                <td className="p-3 text-sm text-muted">
                  {order.createdAt?.toDate ? order.createdAt.toDate().toLocaleDateString('bn-BD') : ''}
                </td>
                <td className="p-3 font-bold text-brand tabular-nums">৳{order.totalAmount}</td>
                <td className="p-3">
                  <select
                    value={order.status}
                    onChange={(e) => handleUpdateStatus(order.id, e.target.value)}
                    className={`bg-surface border rounded-md px-2 py-1 text-sm outline-none focus:border-brand ${
                      order.status === 'fake'
                        ? 'border-red-300 text-red-700 font-bold'
                        : 'border-border-subtle text-ink'
                    }`}
                  >
                    <option value="pending">Pending</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="processing">Processing</option>
                    <option value="shipped">Shipped</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="fake">Fake (ফেইক)</option>
                  </select>
                </td>
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSelectedOrder(order)}
                      className="text-xs bg-canvas border border-border-subtle text-ink hover:bg-accent px-3 py-1.5 rounded-md transition-colors font-medium"
                    >
                      বিস্তারিত
                    </button>
                    {phone &&
                      (isBlocked ? (
                        <button
                          onClick={() => handleUnblockPhone(phone)}
                          disabled={savingBlock}
                          className="text-xs bg-emerald-50 text-emerald-700 hover:bg-emerald-100 px-2.5 py-1.5 rounded-md transition-colors font-medium"
                        >
                          আনব্লক
                        </button>
                      ) : (
                        <button
                          onClick={() => handleBlockPhone(phone, order.id, true, 'ফেইক অর্ডার চিহ্নিত')}
                          disabled={savingBlock}
                          className="text-xs bg-red-50 text-red-700 hover:bg-red-100 px-2.5 py-1.5 rounded-md transition-colors font-medium inline-flex items-center gap-1"
                          title="অর্ডারটি ফেইক হিসেবে চিহ্নিত করুন ও নম্বরটি ব্লক করুন"
                        >
                          <ShieldAlert size={13} />
                          ফেইক ও ব্লক
                        </button>
                      ))}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {filteredOrders.length === 0 && <div className="text-center py-10 text-muted">কোনো অর্ডার নেই</div>}

      {/* Order Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-surface rounded-lg border border-border-subtle w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="sticky top-0 bg-surface border-b border-border-soft p-4 flex justify-between items-center z-10">
              <h3 className="text-lg font-bold flex items-center gap-2 text-ink">
                <Package className="text-brand" size={20} />
                অর্ডারের বিস্তারিত
              </h3>
              <button
                onClick={() => setSelectedOrder(null)}
                className="p-2 bg-canvas hover:bg-accent rounded-md transition-colors text-ink"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Customer Info */}
              <div className="bg-canvas p-4 rounded-lg border border-border-subtle">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-bold text-ink">কাস্টমার তথ্য</h4>
                  {selectedOrder.customerPhone && (
                    blockedPhones[selectedOrder.customerPhone] ? (
                      <button
                        onClick={() => handleUnblockPhone(selectedOrder.customerPhone)}
                        disabled={savingBlock}
                        className="text-xs bg-emerald-100 text-emerald-800 hover:bg-emerald-200 px-3 py-1.5 rounded-md font-bold inline-flex items-center gap-1"
                      >
                        <CheckCircle2 size={14} />
                        নম্বর আনব্লক করুন
                      </button>
                    ) : (
                      <button
                        onClick={() => handleBlockPhone(selectedOrder.customerPhone, selectedOrder.id, true, 'ফেইক অর্ডার চিহ্নিত')}
                        disabled={savingBlock}
                        className="text-xs bg-red-100 text-red-700 hover:bg-red-200 px-3 py-1.5 rounded-md font-bold inline-flex items-center gap-1"
                      >
                        <Ban size={14} />
                        ফেইক মার্ক ও ব্লক করুন
                      </button>
                    )
                  )}
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted block mb-1">নাম:</span>
                    <span className="font-medium text-ink">{selectedOrder.customerName}</span>
                  </div>
                  <div>
                    <span className="text-muted block mb-1">ফোন নম্বর:</span>
                    <span className="font-mono font-medium text-ink">{selectedOrder.customerPhone}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-muted block mb-1">ঠিকানা:</span>
                    <span className="font-medium text-ink">{selectedOrder.customerAddress}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-muted block mb-1">অর্ডার নোট:</span>
                    <span className="font-medium text-ink">{selectedOrder.note || 'কোনো নোট নেই'}</span>
                  </div>
                </div>
              </div>

              {/* Items List */}
              <div>
                <h4 className="font-bold text-ink mb-3">প্রোডাক্টসমূহ</h4>
                <div className="space-y-3">
                  {selectedOrder.items?.map((item: any, index: number) => (
                    <div key={index} className="flex items-center gap-4 border border-border-subtle p-3 rounded-lg bg-surface">
                      <div className="w-16 h-16 bg-canvas rounded-md overflow-hidden shrink-0 flex items-center justify-center">
                        {item.image ? (
                          <img src={formatImageUrl(item.image)} alt={item.name} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-xl">📦</span>
                        )}
                      </div>
                      <div className="flex-1">
                        <h5 className="font-bold text-ink text-sm line-clamp-1">{item.name}</h5>
                        {item.variation && (
                          <span className="inline-block mt-1 bg-accent px-2 py-0.5 rounded text-xs font-bold text-brand">
                            {item.variation}
                          </span>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-bold text-brand tabular-nums">৳{item.price}</div>
                        <div className="text-xs text-muted">Qty: {item.qty}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-border-subtle pt-4 flex justify-between items-center text-lg font-bold">
                <span>সর্বমোট:</span>
                <span className="text-brand tabular-nums">৳{selectedOrder.totalAmount?.toLocaleString('bn-BD')}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Blocked Phones Modal */}
      {showBlockedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-surface rounded-lg border border-border-subtle w-full max-w-lg max-h-[85vh] overflow-y-auto shadow-xl">
            <div className="sticky top-0 bg-surface border-b border-border-soft p-4 flex justify-between items-center z-10">
              <h3 className="text-lg font-bold flex items-center gap-2 text-ink">
                <Ban className="text-red-600" size={20} />
                ব্লকড মোবাইল নম্বর ম্যানেজমেন্ট
              </h3>
              <button
                onClick={() => setShowBlockedModal(false)}
                className="p-2 bg-canvas hover:bg-accent rounded-md transition-colors text-ink"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <form onSubmit={handleManualAddBlock} className="bg-canvas p-4 rounded-lg border border-border-subtle space-y-3">
                <h4 className="font-bold text-sm text-ink">নতুন নম্বর ব্লক করুন</h4>
                <div className="flex gap-2">
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={11}
                    value={newBlockPhone}
                    onChange={(e) => setNewBlockPhone(normalizePhoneInput(e.target.value))}
                    placeholder="১১ ডিজিট (01XXXXXXXXX)"
                    className="flex-1 bg-surface border border-border-subtle rounded-md px-3 py-2 text-sm font-mono focus:outline-none focus:border-brand"
                    required
                  />
                  <button
                    type="submit"
                    disabled={savingBlock}
                    className="bg-red-600 text-white px-4 py-2 rounded-md text-sm font-bold hover:bg-red-700 transition-colors disabled:opacity-50"
                  >
                    ব্লক করুন
                  </button>
                </div>
                <input
                  type="text"
                  value={newBlockReason}
                  onChange={(e) => setNewBlockReason(e.target.value)}
                  placeholder="কারণ (অপশনাল, যেমন: ফেইক অর্ডার)"
                  className="w-full bg-surface border border-border-subtle rounded-md px-3 py-2 text-sm focus:outline-none focus:border-brand"
                />
              </form>

              <div>
                <h4 className="font-bold text-sm text-ink mb-3">ব্লক তালিকা ({blockedList.length})</h4>
                {blockedList.length === 0 ? (
                  <p className="text-sm text-muted text-center py-6 bg-canvas rounded-lg border border-border-subtle">
                    কোনো নম্বর ব্লক করা নেই
                  </p>
                ) : (
                  <div className="space-y-2">
                    {blockedList.map((entry) => (
                      <div
                        key={entry.phone}
                        className="flex items-center justify-between p-3 bg-surface border border-border-subtle rounded-lg"
                      >
                        <div>
                          <div className="font-mono font-bold text-ink">{entry.phone}</div>
                          <div className="text-xs text-muted">{entry.reason || 'ফেইক অর্ডার'}</div>
                        </div>
                        <button
                          onClick={() => handleUnblockPhone(entry.phone)}
                          disabled={savingBlock}
                          className="text-xs bg-emerald-50 text-emerald-700 hover:bg-emerald-100 px-3 py-1.5 rounded-md font-bold"
                        >
                          আনব্লক
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
