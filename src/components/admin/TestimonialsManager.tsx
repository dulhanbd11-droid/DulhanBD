/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useState } from 'react';
import { db } from '../../firebase';
import { collection, query, orderBy, getDocs, addDoc, deleteDoc, doc } from 'firebase/firestore';
import toast from 'react-hot-toast';
import { Plus, X, Trash2, Check } from 'lucide-react';
import { formatImageUrl } from '../../utils/formatImage';
import ImageUploader from './ImageUploader';

export default function TestimonialsManager() {
  const [testimonials, setTestimonials] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    location: '',
    text: '',
    image: '',
    rating: 5,
  });

  const fetchTestimonials = async () => {
    try {
      const q = query(collection(db, 'testimonials'), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      const data = querySnapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      setTestimonials(data || []);
    } catch (error) {
      console.error('Error fetching testimonials:', error);
      toast.error('রিভিউ লোড করতে সমস্যা হয়েছে');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTestimonials();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'testimonials'), {
        ...formData,
        image: formatImageUrl(formData.image),
        createdAt: new Date(),
      });
      toast.success('রিভিউ যোগ করা হয়েছে');
      setIsAdding(false);
      setFormData({ name: '', location: '', text: '', image: '', rating: 5 });
      fetchTestimonials();
    } catch (error) {
      console.error('Error creating testimonial:', error);
      toast.error('রিভিউ যোগ করতে সমস্যা হয়েছে');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'testimonials', id));
      toast.success('রিভিউ ডিলিট করা হয়েছে');
      setTestimonials((prev) => prev.filter((t) => t.id !== id));
      setConfirmDeleteId(null);
    } catch (error) {
      console.error('Error deleting testimonial:', error);
      toast.error('রিভিউ ডিলিট করতে সমস্যা হয়েছে');
    }
  };

  if (loading) return <div className="py-20 text-center text-muted text-sm">লোড হচ্ছে...</div>;

  return (
    <div className="bg-surface p-5 sm:p-6 rounded-lg border border-border-subtle text-ink space-y-6">
      <div className="flex justify-between items-center pb-4 border-b border-border-soft">
        <h2 className="text-xl font-bold">কাস্টমার রিভিউ ({testimonials.length})</h2>
        <button
          type="button"
          onClick={() => setIsAdding(!isAdding)}
          className="bg-brand hover:bg-brand-hover text-white px-4 py-2 rounded-md font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-colors"
        >
          {isAdding ? <X size={15} /> : <Plus size={15} />}
          <span>{isAdding ? 'বাতিল' : 'নতুন রিভিউ'}</span>
        </button>
      </div>

      {isAdding && (
        <form
          onSubmit={handleCreate}
          className="p-5 bg-canvas rounded-lg border border-border-subtle grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">কাস্টমারের নাম</label>
            <input
              required
              type="text"
              className="w-full bg-surface border border-border-subtle p-2.5 rounded-md text-sm outline-none focus:border-brand"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">এলাকা (যেমন: ঢাকা)</label>
            <input
              required
              type="text"
              className="w-full bg-surface border border-border-subtle p-2.5 rounded-md text-sm outline-none focus:border-brand"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">রেটিং (১-৫)</label>
            <input
              required
              type="number"
              min="1"
              max="5"
              className="w-full bg-surface border border-border-subtle p-2.5 rounded-md text-sm tabular-nums outline-none focus:border-brand"
              value={formData.rating}
              onChange={(e) => setFormData({ ...formData, rating: Number(e.target.value) })}
            />
          </div>
          <div>
            <ImageUploader
              value={formData.image}
              onChange={(url) => setFormData({ ...formData, image: url })}
              label="কাস্টমারের ছবি (ঐচ্ছিক)"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-ink mb-1">মতামত</label>
            <textarea
              required
              className="w-full bg-surface border border-border-subtle p-2.5 rounded-md text-sm outline-none h-20 focus:border-brand"
              value={formData.text}
              onChange={(e) => setFormData({ ...formData, text: e.target.value })}
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              className="bg-brand hover:bg-brand-hover text-white w-full py-2.5 rounded-md font-bold text-sm transition-colors"
            >
              সেভ করুন
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {testimonials.map((t) => (
          <div
            key={t.id}
            className="bg-canvas p-4 rounded-lg border border-border-subtle flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2.5">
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
                    <div className="font-bold text-sm text-ink">{t.name}</div>
                    <div className="text-[11px] text-muted">
                      {t.location} · <span className="text-gold">{t.rating} ★</span>
                    </div>
                  </div>
                </div>

                {confirmDeleteId === t.id ? (
                  <button
                    type="button"
                    onClick={() => handleDelete(t.id)}
                    className="px-2 py-1 rounded bg-terracotta text-white text-[11px] font-bold inline-flex items-center gap-0.5"
                  >
                    <Check size={12} /> নিশ্চিত
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(t.id)}
                    className="p-1.5 rounded bg-surface border border-border-subtle text-terracotta hover:bg-terracotta hover:text-white"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
              <p className="text-xs sm:text-sm text-ink italic leading-relaxed">"{t.text}"</p>
            </div>
          </div>
        ))}
      </div>
      {testimonials.length === 0 && (
        <div className="text-center text-muted py-10 text-sm">কোনো রিভিউ নেই</div>
      )}
    </div>
  );
}
