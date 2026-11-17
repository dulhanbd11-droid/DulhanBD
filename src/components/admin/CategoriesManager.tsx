/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState } from 'react';
import { db } from '../../firebase';
import { doc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import toast from 'react-hot-toast';
import { Plus, Trash2, Edit2, Sparkles, Check, X } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { logFirestoreError, OperationType } from '../../context/AuthContext';
import { DEFAULT_CATEGORIES } from '../../constants/storeDefaults';
import { formatImageUrl } from '../../utils/formatImage';
import { generateSlug } from '../../utils/slugify';
import ImageUploader from './ImageUploader';

export default function CategoriesManager() {
  const { categories } = useData();
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    subtitle: '',
    image: '',
    bannerImage: '',
    order: 1,
    subCategoriesText: '',
  });

  const handleSeedDefaults = async () => {
    setSeeding(true);
    try {
      for (const cat of DEFAULT_CATEGORIES) {
        await setDoc(doc(db, 'categories', cat.slug), {
          name: cat.name,
          slug: cat.slug,
          subtitle: cat.subtitle || '',
          image: cat.image,
          bannerImage: cat.bannerImage || cat.image,
          order: cat.order,
          subCategories: cat.subCategories || [],
          styles: cat.styles || [],
          updatedAt: serverTimestamp(),
        });
      }
      toast.success('সকল প্রধান ক্যাটাগরি ও সাব-ক্যাটাগরি সফলভাবে লোড হয়েছে!');
    } catch (err: any) {
      logFirestoreError(err, OperationType.WRITE, 'categories');
      toast.error(
        err?.code === 'permission-denied'
          ? 'পারমিশন নেই। অনুগ্রহ করে ভেরিফাইড অ্যাডমিন অ্যাকাউন্ট দিয়ে লগইন করুন।'
          : 'ক্যাটাগরি লোড করতে সমস্যা হয়েছে'
      );
    } finally {
      setSeeding(false);
    }
  };

  const resetForm = () => {
    setIsEditing(false);
    setEditingId(null);
    setFormData({
      name: '',
      slug: '',
      subtitle: '',
      image: '',
      bannerImage: '',
      order: categories.length + 1,
      subCategoriesText: '',
    });
  };

  const startEdit = (cat: any) => {
    setEditingId(cat.id || cat.slug);
    const subText = Array.isArray(cat.subCategories)
      ? cat.subCategories.map((s: any) => s.name).join(', ')
      : Array.isArray(cat.styles)
      ? cat.styles.join(', ')
      : '';
    setFormData({
      name: cat.name || '',
      slug: cat.slug || '',
      subtitle: cat.subtitle || '',
      image: cat.image || '',
      bannerImage: cat.bannerImage || cat.image || '',
      order: cat.order ?? 1,
      subCategoriesText: subText,
    });
    setIsEditing(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = formData.name.trim();
    const cleanSlug = generateSlug(formData.slug.trim() || cleanName);

    if (!cleanName) {
      toast.error('ক্যাটাগরির নাম লিখুন');
      return;
    }

    setSaving(true);
    try {
      const targetId = editingId || cleanSlug;
      const subNames = formData.subCategoriesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const formattedImg = formatImageUrl(formData.image.trim());
      const formattedBanner = formatImageUrl(formData.bannerImage.trim()) || formattedImg;

      const subCategories = subNames.map((name) => ({
        name,
        slug: generateSlug(name),
        image: formattedImg,
      }));

      await setDoc(
        doc(db, 'categories', targetId),
        {
          name: cleanName,
          slug: cleanSlug,
          subtitle: formData.subtitle.trim() || subNames.join(', '),
          image: formattedImg,
          bannerImage: formattedBanner,
          order: Number(formData.order || 1),
          subCategories,
          styles: subNames,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      toast.success(editingId ? 'ক্যাটাগরি আপডেট হয়েছে' : 'নতুন ক্যাটাগরি যোগ হয়েছে');
      resetForm();
    } catch (err: any) {
      logFirestoreError(err, OperationType.WRITE, 'categories');
      toast.error(
        err?.code === 'permission-denied'
          ? 'পারমিশন নেই। অনুগ্রহ করে ভেরিফাইড অ্যাডমিন অ্যাকাউন্ট দিয়ে লগইন করুন।'
          : 'ক্যাটাগরি সেভ করতে সমস্যা হয়েছে'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'categories', id));
      toast.success('ক্যাটাগরি ডিলিট হয়েছে');
      setConfirmDeleteId(null);
    } catch (err: any) {
      logFirestoreError(err, OperationType.DELETE, `categories/${id}`);
      toast.error(
        err?.code === 'permission-denied' ? 'ডিলিট করার পারমিশন নেই।' : 'ডিলিট করতে সমস্যা হয়েছে'
      );
    }
  };

  return (
    <div className="bg-surface p-5 sm:p-6 rounded-lg border border-border-subtle text-ink space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border-soft">
        <div>
          <h2 className="text-xl font-bold text-ink">ক্যাটাগরি ও সাব-ক্যাটাগরি ম্যানেজার</h2>
          <p className="text-xs text-muted mt-0.5">
            Winter Collection, Bags, Fashion Accessories, Jewelry ও Women's Fashion পরিচালনা করুন।
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeedDefaults}
            className="px-3.5 py-2 rounded-md bg-accent hover:bg-accent-hover text-brand text-xs font-bold inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
          >
            <Sparkles size={15} />
            {seeding ? 'লোড হচ্ছে...' : 'ডিফল্ট ক্যাটাগরি লোড করুন'}
          </button>

          <button
            type="button"
            onClick={() => (isEditing ? resetForm() : setIsEditing(true))}
            className="px-4 py-2 rounded-md bg-brand hover:bg-brand-hover text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
          >
            {isEditing ? <X size={15} /> : <Plus size={15} />}
            <span>{isEditing ? 'বাতিল' : 'নতুন ক্যাটাগরি'}</span>
          </button>
        </div>
      </div>

      {isEditing && (
        <form
          onSubmit={handleSave}
          className="p-5 bg-canvas rounded-lg border border-border-subtle grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Category Name <span className="text-terracotta">*</span>
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => {
                const val = e.target.value;
                setFormData((prev) => ({
                  ...prev,
                  name: val,
                  slug: editingId ? prev.slug : generateSlug(val),
                }));
              }}
              placeholder="e.g. Winter Collection"
              className="w-full bg-surface border border-border-subtle rounded-md px-3 py-2 text-sm focus:outline-none focus:border-brand"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">URL Slug</label>
            <input
              type="text"
              value={formData.slug}
              onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
              placeholder="e.g. winter-collection"
              className="w-full bg-surface border border-border-subtle rounded-md px-3 py-2 text-sm font-mono focus:outline-none focus:border-brand"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">Sort Order</label>
            <input
              type="number"
              value={formData.order}
              onChange={(e) => setFormData({ ...formData, order: Number(e.target.value) })}
              className="w-full bg-surface border border-border-subtle rounded-md px-3 py-2 text-sm tabular-nums focus:outline-none focus:border-brand"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Sub-Categories (কমা দিয়ে আলাদা করুন)
            </label>
            <input
              type="text"
              value={formData.subCategoriesText}
              onChange={(e) => setFormData({ ...formData, subCategoriesText: e.target.value })}
              placeholder="Kashmiri Sweater, Hoodie Collection, Poncho Collection"
              className="w-full bg-surface border border-border-subtle rounded-md px-3 py-2 text-sm focus:outline-none focus:border-brand"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-ink mb-1">Subtitle / Description</label>
            <input
              type="text"
              value={formData.subtitle}
              onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
              placeholder="Kashmiri Sweater, Hoodie Collection & Poncho Collection"
              className="w-full bg-surface border border-border-subtle rounded-md px-3 py-2 text-sm focus:outline-none focus:border-brand"
            />
          </div>

          <div>
            <ImageUploader
              value={formData.image}
              onChange={(url) => setFormData({ ...formData, image: url })}
              label="Category Thumbnail Image"
            />
          </div>

          <div>
            <ImageUploader
              value={formData.bannerImage}
              onChange={(url) => setFormData({ ...formData, bannerImage: url })}
              label="Category Banner Image"
            />
          </div>

          <div className="md:col-span-2 flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-2.5 bg-brand hover:bg-brand-hover text-white rounded-md font-bold text-sm transition-colors disabled:opacity-60"
            >
              {saving ? 'সেভ হচ্ছে...' : editingId ? 'আপডেট করুন' : 'সেভ করুন'}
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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((cat) => {
          const catId = cat.id || cat.slug;
          return (
            <div
              key={catId}
              className="p-4 bg-canvas rounded-lg border border-border-subtle flex items-center gap-3.5 justify-between"
            >
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={formatImageUrl(cat.image)}
                  alt={cat.name}
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 rounded-lg object-cover border border-border-subtle bg-surface shrink-0"
                />
                <div className="min-w-0">
                  <div className="font-bold text-sm text-ink truncate">{cat.name}</div>
                  <div className="text-[11px] text-muted truncate">
                    {Array.isArray(cat.subCategories) && cat.subCategories.length > 0
                      ? cat.subCategories.map((s) => s.name).join(' · ')
                      : `/${cat.slug}`}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => startEdit(cat)}
                  className="p-2 rounded-md bg-surface border border-border-subtle text-ink hover:text-brand hover:border-brand/40"
                  title="এডিট"
                >
                  <Edit2 size={14} />
                </button>
                {confirmDeleteId === catId ? (
                  <button
                    type="button"
                    onClick={() => handleDelete(catId)}
                    className="px-2 py-1.5 rounded-md bg-terracotta text-white text-[11px] font-bold flex items-center gap-1"
                  >
                    <Check size={12} /> নিশ্চিত
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(catId)}
                    className="p-2 rounded-md bg-surface border border-border-subtle text-terracotta hover:bg-terracotta hover:text-white transition-colors"
                    title="ডিলিট"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
