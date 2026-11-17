/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState } from 'react';
import { db } from '../../firebase';
import { collection, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import toast from 'react-hot-toast';
import { Plus, Copy, ExternalLink, Edit2, Trash2, Check, X } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { logFirestoreError, OperationType } from '../../context/AuthContext';
import { isProductOutOfStock } from '../ProductCard';
import { formatImageUrl } from '../../utils/formatImage';
import { generateSlug } from '../../utils/slugify';
import ImageUploader from './ImageUploader';

export default function LandingPagesManager() {
  const { landingPages, products } = useData();
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [productSearch, setProductSearch] = useState('');

  const [formData, setFormData] = useState({
    slug: '',
    title: '',
    subtitle: '',
    bannerImage: '',
    mode: 'single' as 'single' | 'multi',
    productIds: [] as string[],
    hideDistractions: true,
    isActive: true,
    ctaText: 'অর্ডার করুন (ক্যাশ অন ডেলিভারি)',
  });

  const resetForm = () => {
    setIsEditing(false);
    setEditingId(null);
    setProductSearch('');
    setFormData({
      slug: '',
      title: '',
      subtitle: '',
      bannerImage: '',
      mode: 'single',
      productIds: [],
      hideDistractions: true,
      isActive: true,
      ctaText: 'অর্ডার করুন (ক্যাশ অন ডেলিভারি)',
    });
  };

  const startEdit = (lp: any) => {
    setEditingId(lp.id);
    setFormData({
      slug: lp.slug || '',
      title: lp.title || '',
      subtitle: lp.subtitle || '',
      bannerImage: lp.bannerImage || '',
      mode: lp.mode === 'multi' ? 'multi' : 'single',
      productIds: Array.isArray(lp.productIds) ? lp.productIds : [],
      hideDistractions: lp.hideDistractions !== false,
      isActive: lp.isActive !== false,
      ctaText: lp.ctaText || 'অর্ডার করুন (ক্যাশ অন ডেলিভারি)',
    });
    setIsEditing(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleProductSelect = (pid: string) => {
    if (formData.mode === 'single') {
      setFormData((prev) => ({ ...prev, productIds: [pid] }));
      return;
    }

    const exists = formData.productIds.includes(pid);
    if (!exists && formData.productIds.length >= 4) {
      toast.error('মাল্টি মোডে সর্বোচ্চ ৪টি প্রোডাক্ট নির্বাচন করা যাবে');
      return;
    }

    setFormData((prev) => {
      const prevExists = prev.productIds.includes(pid);
      if (prevExists) {
        return { ...prev, productIds: prev.productIds.filter((id) => id !== pid) };
      }
      if (prev.productIds.length >= 4) {
        return prev;
      }
      return { ...prev, productIds: [...prev.productIds, pid] };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSlug = generateSlug(formData.slug.trim() || formData.title.trim());
    if (!cleanSlug || !formData.title.trim()) {
      toast.error('শিরোনাম এবং URL Slug অবশ্যই দিন');
      return;
    }
    if (formData.productIds.length === 0) {
      toast.error('অন্তত ১টি প্রোডাক্ট নির্বাচন করুন');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        slug: cleanSlug,
        title: formData.title.trim(),
        subtitle: formData.subtitle.trim(),
        bannerImage: formatImageUrl(formData.bannerImage.trim()),
        mode: formData.mode,
        productIds:
          formData.mode === 'single' ? formData.productIds.slice(0, 1) : formData.productIds.slice(0, 4),
        hideDistractions: formData.hideDistractions,
        isActive: formData.isActive,
        ctaText: formData.ctaText.trim() || 'অর্ডার করুন',
        updatedAt: serverTimestamp(),
      };

      if (editingId) {
        await updateDoc(doc(db, 'landing_pages', editingId), payload);
        toast.success('ল্যান্ডিং পেজ আপডেট হয়েছে!');
      } else {
        await addDoc(collection(db, 'landing_pages'), {
          ...payload,
          createdAt: serverTimestamp(),
        });
        toast.success('নতুন অ্যাড ল্যান্ডিং পেজ তৈরি হয়েছে!');
      }
      resetForm();
    } catch (err: any) {
      logFirestoreError(
        err,
        editingId ? OperationType.UPDATE : OperationType.CREATE,
        editingId ? `landing_pages/${editingId}` : 'landing_pages'
      );
      if (err?.code === 'permission-denied') {
        toast.error(
          'সেভ করার পারমিশন নেই। অনুগ্রহ করে ভেরিফাইড অ্যাডমিন অ্যাকাউন্ট (Google) দিয়ে লগইন করুন।'
        );
      } else {
        toast.error('ল্যান্ডিং পেজ সেভ করতে সমস্যা হয়েছে');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'landing_pages', id));
      toast.success('ল্যান্ডিং পেজ ডিলিট হয়েছে');
      setConfirmDeleteId(null);
    } catch (err: any) {
      logFirestoreError(err, OperationType.DELETE, `landing_pages/${id}`);
      if (err?.code === 'permission-denied') {
        toast.error('ডিলিট করার পারমিশন নেই। অনুগ্রহ করে অ্যাডমিন অ্যাকাউন্ট দিয়ে লগইন করুন।');
      } else {
        toast.error('ডিলিট করতে সমস্যা হয়েছে');
      }
    }
  };

  const copyLiveUrl = (slug: string) => {
    const url = `https://dulhanbd.com/lp/${slug}`;
    navigator.clipboard.writeText(url);
    toast.success(`URL কপি হয়েছে: ${url}`);
  };

  const filteredProductsForPick = products.filter((p) =>
    String(p.name || '').toLowerCase().includes(productSearch.trim().toLowerCase())
  );

  return (
    <div className="bg-surface p-5 sm:p-6 rounded-lg border border-border-subtle text-ink space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border-soft">
        <div>
          <h2 className="text-xl font-bold text-ink">অ্যাড ল্যান্ডিং পেজ (/lp/:slug)</h2>
          <p className="text-xs text-muted mt-0.5">
            Meta Ads ট্রাফিকের জন্য সিঙ্গেল বা ২-৪টি প্রোডাক্টের ফোকাসড ল্যান্ডিং পেজ তৈরি ও কপি করুন।
          </p>
        </div>

        <button
          type="button"
          onClick={() => (isEditing ? resetForm() : setIsEditing(true))}
          className="px-4 py-2 rounded-md bg-brand hover:bg-brand-hover text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors self-start sm:self-auto"
        >
          {isEditing ? <X size={15} /> : <Plus size={15} />}
          <span>{isEditing ? 'বাতিল' : 'নতুন ল্যান্ডিং পেজ'}</span>
        </button>
      </div>

      {isEditing && (
        <form
          onSubmit={handleSave}
          className="p-5 bg-canvas rounded-lg border border-border-subtle grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Campaign Title <span className="text-terracotta">*</span>
            </label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => {
                const val = e.target.value;
                setFormData((prev) => ({
                  ...prev,
                  title: val,
                  slug: editingId ? prev.slug : generateSlug(val),
                }));
              }}
              placeholder="যেমন: প্রিমিয়াম উইন্টার ফ্লিস হুডি কম্বো অফার"
              className="w-full bg-surface border border-border-subtle rounded-md px-3 py-2 text-sm focus:outline-none focus:border-brand"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              URL Slug (e.g. winter-hoodie-offer) <span className="text-terracotta">*</span>
            </label>
            <div className="flex items-center bg-surface border border-border-subtle rounded-md overflow-hidden">
              <span className="px-2.5 py-2 bg-canvas text-xs text-muted border-r border-border-subtle font-mono">
                /lp/
              </span>
              <input
                type="text"
                required
                value={formData.slug}
                onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                placeholder="winter-hoodie-offer"
                className="flex-1 px-3 py-2 text-sm font-mono focus:outline-none"
              />
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-ink mb-1">
              Sub-headline / Offer Description
            </label>
            <input
              type="text"
              value={formData.subtitle}
              onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
              placeholder="সারা দেশে ক্যাশ অন ডেলিভারি ও বিকাশ পেমেন্টে স্পেশাল ডিসকাউন্ট!"
              className="w-full bg-surface border border-border-subtle rounded-md px-3 py-2 text-sm focus:outline-none focus:border-brand"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">Landing Page Mode</label>
            <select
              value={formData.mode}
              onChange={(e) => {
                const nextMode = e.target.value === 'multi' ? 'multi' : 'single';
                setFormData((prev) => ({
                  ...prev,
                  mode: nextMode,
                  productIds: nextMode === 'single' ? prev.productIds.slice(0, 1) : prev.productIds,
                }));
              }}
              className="w-full bg-surface border border-border-subtle rounded-md px-3 py-2 text-sm focus:outline-none focus:border-brand"
            >
              <option value="single">Single Product Focus (১টি প্রোডাক্ট)</option>
              <option value="multi">Curated Multi-Product Offer (২-৪টি প্রোডাক্ট)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">CTA Button Text</label>
            <input
              type="text"
              value={formData.ctaText}
              onChange={(e) => setFormData({ ...formData, ctaText: e.target.value })}
              className="w-full bg-surface border border-border-subtle rounded-md px-3 py-2 text-sm focus:outline-none focus:border-brand"
            />
          </div>

          <div className="md:col-span-2">
            <ImageUploader
              value={formData.bannerImage}
              onChange={(url) => setFormData({ ...formData, bannerImage: url })}
              label="Campaign Hero Banner Image"
            />
          </div>

          <div className="md:col-span-2 bg-surface p-4 rounded-md border border-border-subtle space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="text-xs font-bold text-ink">
                প্রোডাক্ট নির্বাচন করুন ({formData.productIds.length} টি নির্বাচিত)
              </label>
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="প্রোডাক্ট খুঁজুন..."
                className="bg-canvas border border-border-subtle rounded-md px-3 py-1.5 text-xs focus:outline-none focus:border-brand"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-64 overflow-y-auto pr-1">
              {filteredProductsForPick.map((p) => {
                const selected = formData.productIds.includes(p.id);
                const out = isProductOutOfStock(p);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleProductSelect(p.id)}
                    className={`flex items-center gap-2.5 p-2 rounded-md border text-left transition-colors ${
                      selected
                        ? 'border-brand bg-accent'
                        : 'border-border-subtle bg-canvas hover:border-brand/40'
                    }`}
                  >
                    <img
                      src={formatImageUrl(p.image)}
                      alt={p.name}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-ink truncate">{p.name}</div>
                      <div className="text-[11px] text-muted tabular-nums">
                        ৳{p.price} {out && <span className="text-terracotta">(স্টক আউট)</span>}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="md:col-span-2 flex flex-wrap gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={formData.hideDistractions}
                onChange={(e) => setFormData({ ...formData, hideDistractions: e.target.checked })}
                className="w-4 h-4 accent-brand"
              />
              Hide Store Navigation Distractions (হাই-কনভার্সন অ্যাড মোড)
            </label>

            <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isActive}
                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                className="w-4 h-4 accent-brand"
              />
              Active (লাইভ রাখুন)
            </label>
          </div>

          <div className="md:col-span-2 flex gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-2.5 bg-brand hover:bg-brand-hover text-white rounded-md font-bold text-sm transition-colors disabled:opacity-60"
            >
              {saving ? 'সেভ হচ্ছে...' : editingId ? 'আপডেট করুন' : 'ল্যান্ডিং পেজ তৈরি করুন'}
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="px-5 py-2.5 bg-surface border border-border-subtle text-ink rounded-md font-semibold text-sm hover:bg-canvas"
            >
              বাতিল
            </button>
          </div>
        </form>
      )}

      {landingPages.length === 0 ? (
        <div className="text-center py-12 bg-canvas rounded-lg border border-border-subtle text-sm text-muted">
          এখনো কোনো অ্যাড ল্যান্ডিং পেজ তৈরি করা হয়নি।
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {landingPages.map((lp) => (
            <div
              key={lp.id}
              className="p-4 bg-canvas rounded-lg border border-border-subtle flex flex-col justify-between gap-3"
            >
              <div className="flex gap-3">
                {lp.bannerImage && (
                  <img
                    src={formatImageUrl(lp.bannerImage)}
                    alt={lp.title}
                    referrerPolicy="no-referrer"
                    className="w-20 h-16 rounded-md object-cover border border-border-subtle shrink-0"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span
                      className={`px-2 py-0.5 rounded-sm text-[10px] font-bold ${
                        lp.isActive !== false
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-terracotta/10 text-terracotta'
                      }`}
                    >
                      {lp.isActive !== false ? 'LIVE' : 'PAUSED'}
                    </span>
                    <span className="px-2 py-0.5 rounded-sm bg-accent text-brand text-[10px] font-bold uppercase">
                      {lp.mode === 'multi' ? 'Multi (2-4)' : 'Single'}
                    </span>
                  </div>
                  <h3 className="font-bold text-sm text-ink line-clamp-1">{lp.title}</h3>
                  <div className="text-xs text-muted font-mono truncate">/lp/{lp.slug}</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border-soft">
                <button
                  type="button"
                  onClick={() => copyLiveUrl(lp.slug)}
                  className="px-3 py-1.5 rounded-md bg-brand text-white text-xs font-semibold inline-flex items-center gap-1 hover:bg-brand-hover"
                >
                  <Copy size={13} /> URL কপি করুন
                </button>
                <a
                  href={`/lp/${lp.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-md bg-surface border border-border-subtle text-xs font-semibold text-ink hover:text-brand inline-flex items-center gap-1"
                >
                  <ExternalLink size={13} /> প্রিভিউ
                </a>
                <button
                  type="button"
                  onClick={() => startEdit(lp)}
                  className="ml-auto p-1.5 rounded-md bg-surface border border-border-subtle text-ink hover:text-brand"
                  title="এডিট"
                >
                  <Edit2 size={14} />
                </button>
                {confirmDeleteId === lp.id ? (
                  <button
                    type="button"
                    onClick={() => handleDelete(lp.id)}
                    className="px-2.5 py-1.5 rounded-md bg-terracotta text-white text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Check size={13} /> নিশ্চিত
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(lp.id)}
                    className="p-1.5 rounded-md bg-surface border border-border-subtle text-terracotta hover:bg-terracotta hover:text-white"
                    title="ডিলিট"
                  >
                    <Trash2 size={14} />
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
