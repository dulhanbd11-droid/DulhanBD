/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useState } from 'react';
import { db } from '../../firebase';
import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
} from 'firebase/firestore';
import toast from 'react-hot-toast';
import { Edit2, Trash2, Check, Plus, X } from 'lucide-react';
import RichTextEditor from './RichTextEditor';
import ImageUploader from './ImageUploader';
import { useData } from '../../context/DataContext';
import { logFirestoreError, OperationType } from '../../context/AuthContext';
import { DEFAULT_CATEGORIES } from '../../constants/storeDefaults';
import { formatImageUrl } from '../../utils/formatImage';
import { isProductOutOfStock } from '../ProductCard';
import {
  ProductVariation,
  parseVariationOption,
  getOptionImage,
} from '../../utils/variationUtils';
import {
  generateEnglishSlug,
  ensureUniqueProductSlug,
} from '../../utils/slugify';

export default function ProductsManager() {
  const { categories } = useData();
  const displayCategories = categories.length > 0 ? categories : DEFAULT_CATEGORIES;

  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [slugTouched, setSlugTouched] = useState(false);
  const [migratingSlugs, setMigratingSlugs] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    category: displayCategories[0]?.name || 'Winter Collection',
    subCategory: displayCategories[0]?.subCategories?.[0]?.name || 'Kashmiri Sweater',
    price: 0,
    originalPrice: 0,
    description: '',
    badge: '',
    image: '',
    gallery: [] as string[],
    stock: 15,
    inStock: true,
    isFeatured: true,
    isNew: false,
    freeDelivery: false,
    customBkashDiscount: 0,
    variations: [] as ProductVariation[],
  });

  const [galleryText, setGalleryText] = useState('');

  const parsedGalleryUrls = Array.from(
    new Set(
      [formData.image, ...galleryText.split(',')]
        .map((u) => formatImageUrl(u.trim()))
        .filter(Boolean)
    )
  );

  const selectedCatObj = displayCategories.find(
    (c) => c.name.toLowerCase() === formData.category.toLowerCase()
  );
  const availableSubCategories = selectedCatObj?.subCategories || [];

  const fetchProducts = async () => {
    try {
      const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      const data = querySnapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      setProducts(data || []);
    } catch (error) {
      console.error('Error fetching products:', error);
      toast.error('প্রোডাক্ট লোড করতে সমস্যা হয়েছে');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const resetForm = () => {
    setIsAdding(false);
    setEditingId(null);
    setSlugTouched(false);
    const defaultCat = displayCategories[0];
    setFormData({
      name: '',
      slug: '',
      category: defaultCat?.name || 'Winter Collection',
      subCategory: defaultCat?.subCategories?.[0]?.name || 'Kashmiri Sweater',
      price: 0,
      originalPrice: 0,
      description: '',
      badge: '',
      image: '',
      gallery: [],
      stock: 15,
      inStock: true,
      isFeatured: true,
      isNew: false,
      freeDelivery: false,
      customBkashDiscount: 0,
      variations: [],
    });
    setGalleryText('');
  };

  const handleCreateOrUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    const gallery = galleryText
      .split(',')
      .map((url) => formatImageUrl(url.trim()))
      .filter((url) => url !== '');
    const formattedMainImage = formatImageUrl(formData.image.trim());

    const processedVariations = formData.variations
      .filter((v) => v.name.trim() !== '')
      .map((v) => {
        const cleanOptions = v.options.map((o) => o.trim()).filter((o) => o !== '');
        const cleanOptionImages: Record<string, string> = {};
        if (v.optionImages) {
          cleanOptions.forEach((optStr) => {
            const label = parseVariationOption(optStr).label;
            const mapped = v.optionImages?.[label] || v.optionImages?.[optStr];
            if (mapped && mapped.trim()) {
              cleanOptionImages[label] = formatImageUrl(mapped.trim());
            }
          });
        }
        return {
          name: v.name.trim(),
          options: cleanOptions,
          ...(Object.keys(cleanOptionImages).length > 0
            ? { optionImages: cleanOptionImages }
            : {}),
        };
      })
      .filter((v) => v.options.length > 0);

    const stockNum = Number(formData.stock || 0);
    const desiredRawSlug = formData.slug.trim() || formData.name.trim();
    const finalSlug = ensureUniqueProductSlug(desiredRawSlug, products, editingId || undefined);

    const existingProduct = editingId ? products.find((p) => p.id === editingId) : null;
    const prevLegacySlugs: string[] = Array.isArray(existingProduct?.legacySlugs)
      ? existingProduct.legacySlugs.filter((s: any) => typeof s === 'string' && s.trim())
      : [];
    const nextLegacySlugs = Array.from(
      new Set(
        [
          ...prevLegacySlugs,
          ...(existingProduct?.slug && existingProduct.slug !== finalSlug
            ? [existingProduct.slug]
            : []),
        ]
          .map((s) => s.trim().toLowerCase())
          .filter((s) => s && s !== finalSlug)
      )
    );

    const productPayload: any = {
      name: formData.name.trim(),
      slug: finalSlug,
      ...(nextLegacySlugs.length > 0 ? { legacySlugs: nextLegacySlugs } : {}),
      category: formData.category.trim(),
      subCategory: formData.subCategory.trim(),
      price: Number(formData.price || 0),
      originalPrice: Number(formData.originalPrice || 0),
      description: formData.description,
      badge: formData.badge.trim(),
      image: formattedMainImage,
      gallery,
      stock: stockNum,
      inStock: formData.inStock && stockNum > 0,
      isFeatured: Boolean(formData.isFeatured),
      isNew: Boolean(formData.isNew),
      freeDelivery: formData.freeDelivery,
      customBkashDiscount: Number(formData.customBkashDiscount || 0),
      variations: processedVariations,
      updatedAt: new Date(),
    };

    try {
      if (editingId) {
        await updateDoc(doc(db, 'products', editingId), productPayload);
        toast.success('প্রোডাক্ট আপডেট করা হয়েছে');
      } else {
        productPayload.createdAt = new Date();
        await addDoc(collection(db, 'products'), productPayload);
        toast.success('প্রোডাক্ট যোগ করা হয়েছে');
      }

      resetForm();
      fetchProducts();
    } catch (error: any) {
      logFirestoreError(
        error,
        editingId ? OperationType.UPDATE : OperationType.CREATE,
        editingId ? `products/${editingId}` : 'products'
      );
      toast.error(editingId ? 'প্রোডাক্ট আপডেট করতে সমস্যা হয়েছে' : 'প্রোডাক্ট যোগ করতে সমস্যা হয়েছে');
    }
  };

  const handleBackfillSlugs = async () => {
    const missing = products.filter((p) => !p.slug || !String(p.slug).trim());
    if (missing.length === 0) {
      toast.success('সব প্রোডাক্টে ইতোমধ্যেই SEO Slug রয়েছে!');
      return;
    }

    setMigratingSlugs(true);
    try {
      const workingList = products.map((p) => ({ ...p }));
      let updatedCount = 0;

      for (const item of workingList) {
        if (item.slug && String(item.slug).trim()) continue;
        const nextSlug = ensureUniqueProductSlug(item.name || 'product', workingList, item.id);
        item.slug = nextSlug;
        await updateDoc(doc(db, 'products', item.id), {
          slug: nextSlug,
          updatedAt: new Date(),
        });
        updatedCount += 1;
      }

      toast.success(`${updatedCount}টি প্রোডাক্টে পরিষ্কার SEO Slug সেট করা হয়েছে!`);
      fetchProducts();
    } catch (error: any) {
      logFirestoreError(error, OperationType.UPDATE, 'products');
      toast.error('Slug আপডেট করতে সমস্যা হয়েছে');
    } finally {
      setMigratingSlugs(false);
    }
  };

  const startEditing = (p: any) => {
    setEditingId(p.id);
    setIsAdding(true);
    setSlugTouched(Boolean(p.slug));
    let variationsArr = p.variations || [];
    if ((!variationsArr || variationsArr.length === 0) && p.variationType && p.variationType !== 'none') {
      variationsArr = [
        {
          name: p.variationType === 'size' ? 'Size' : p.variationType,
          options: Array.isArray(p.availableVariations)
            ? p.availableVariations
            : String(p.availableVariations || '')
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
        },
      ];
    }

    setFormData({
      name: p.name || '',
      slug: p.slug || generateEnglishSlug(p.name || '', 'product'),
      category: p.category || displayCategories[0]?.name || 'Winter Collection',
      subCategory: p.subCategory || '',
      price: p.price || 0,
      originalPrice: p.originalPrice || 0,
      description: p.description || '',
      badge: p.badge || '',
      image: p.image || '',
      gallery: p.gallery || [],
      stock: p.stock ?? 10,
      inStock: !isProductOutOfStock(p),
      isFeatured: p.isFeatured !== false,
      isNew: Boolean(p.isNew),
      freeDelivery: p.freeDelivery || false,
      customBkashDiscount: p.customBkashDiscount || 0,
      variations: variationsArr,
    });
    setGalleryText(Array.isArray(p.gallery) ? p.gallery.join(', ') : '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickStockToggle = async (p: any) => {
    const currentlyOut = isProductOutOfStock(p);
    const nextInStock = currentlyOut;
    const nextStock = nextInStock ? Math.max(10, Number(p.stock || 0)) : 0;

    try {
      await updateDoc(doc(db, 'products', p.id), {
        inStock: nextInStock,
        stock: nextStock,
        updatedAt: new Date(),
      });
      setProducts((prev) =>
        prev.map((item) =>
          item.id === p.id ? { ...item, inStock: nextInStock, stock: nextStock } : item
        )
      );
      toast.success(nextInStock ? 'স্টকে যুক্ত করা হয়েছে (In Stock)' : 'স্টক আউট করা হয়েছে');
    } catch (err) {
      console.error('Quick stock toggle error:', err);
      toast.error('স্টক পরিবর্তন করতে সমস্যা হয়েছে');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'products', id));
      toast.success('প্রোডাক্ট ডিলিট করা হয়েছে');
      setProducts((prev) => prev.filter((p) => p.id !== id));
      setConfirmDeleteId(null);
    } catch (error) {
      console.error('Error deleting product:', error);
      toast.error('প্রোডাক্ট ডিলিট করতে সমস্যা হয়েছে');
    }
  };

  const addVariationPreset = (name: string, options: string[]) => {
    setFormData((prev) => ({
      ...prev,
      variations: [...prev.variations, { name, options, optionImages: {} }],
    }));
  };

  const setVariationOptionImage = (varIdx: number, optionLabel: string, imageUrl: string) => {
    setFormData((prev) => {
      const nextVars = [...prev.variations];
      const current = nextVars[varIdx];
      if (!current) return prev;
      const nextImages = { ...(current.optionImages || {}) };
      if (imageUrl.trim()) {
        nextImages[optionLabel] = formatImageUrl(imageUrl.trim());
      } else {
        delete nextImages[optionLabel];
      }
      nextVars[varIdx] = { ...current, optionImages: nextImages };
      return { ...prev, variations: nextVars };
    });
  };

  if (loading) return <div className="py-20 text-center text-muted text-sm">লোড হচ্ছে...</div>;

  const missingSlugCount = products.filter((p) => !p.slug || !String(p.slug).trim()).length;

  return (
    <div className="bg-surface p-5 sm:p-6 rounded-lg border border-border-subtle text-ink space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3 pb-4 border-b border-border-soft">
        <div>
          <h2 className="text-xl font-bold text-ink">সকল প্রোডাক্ট ({products.length})</h2>
          <p className="text-xs text-muted mt-0.5">
            Winter Collection, Sub-Category, SEO URL Slug ও গুগল ড্রাইভ ইমেজ পরিচালনা করুন।
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {missingSlugCount > 0 && (
            <button
              type="button"
              onClick={handleBackfillSlugs}
              disabled={migratingSlugs}
              className="bg-accent hover:bg-accent-hover text-brand border border-brand/25 px-3 py-2 rounded-md font-bold text-xs transition-colors disabled:opacity-60"
            >
              {migratingSlugs
                ? 'Slug আপডেট হচ্ছে...'
                : `পুরোনো ${missingSlugCount}টি প্রোডাক্টে SEO Slug সেট করুন`}
            </button>
          )}
          <button
            type="button"
            onClick={() => (isAdding ? resetForm() : setIsAdding(true))}
            className="bg-brand hover:bg-brand-hover text-white px-4 py-2 rounded-md font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-colors"
          >
            {isAdding ? <X size={15} /> : <Plus size={15} />}
            <span>{isAdding ? 'বাতিল' : 'নতুন প্রোডাক্ট'}</span>
          </button>
        </div>
      </div>

      {isAdding && (
        <form
          onSubmit={handleCreateOrUpdate}
          className="p-5 bg-canvas rounded-lg border border-border-subtle grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          <div className="md:col-span-2">
            <label className="block text-xs text-ink font-semibold mb-1">
              প্রোডাক্টের নাম <span className="text-terracotta">*</span>
            </label>
            <input
              required
              type="text"
              className="w-full bg-surface border border-border-subtle p-2.5 rounded-md text-sm outline-none focus:border-brand"
              value={formData.name}
              onChange={(e) => {
                const nextName = e.target.value;
                setFormData((prev) => ({
                  ...prev,
                  name: nextName,
                  slug: slugTouched ? prev.slug : generateEnglishSlug(nextName, 'product'),
                }));
              }}
              placeholder="যেমন: Soft Blush Kashmiri Wool Sweater"
            />
          </div>

          <div className="md:col-span-2">
            <div className="flex items-center justify-between gap-2 mb-1">
              <label className="block text-xs text-ink font-semibold">
                SEO Product URL Slug (ইংরেজি ছোট হাতের অক্ষর ও হাইফেন)
              </label>
              {slugTouched && (
                <button
                  type="button"
                  onClick={() => {
                    setSlugTouched(false);
                    setFormData((prev) => ({
                      ...prev,
                      slug: generateEnglishSlug(prev.name, 'product'),
                    }));
                  }}
                  className="text-[11px] font-semibold text-brand hover:underline"
                >
                  নাম থেকে অটো তৈরি করুন
                </button>
              )}
            </div>
            <div className="flex items-center bg-surface border border-border-subtle rounded-md overflow-hidden focus-within:border-brand">
              <span className="px-3 py-2.5 text-xs text-muted bg-canvas border-r border-border-subtle select-none whitespace-nowrap">
                dulhanbd.com/product/
              </span>
              <input
                type="text"
                className="flex-1 bg-surface p-2.5 text-sm outline-none font-mono"
                value={formData.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setFormData({
                    ...formData,
                    slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-'),
                  });
                }}
                onBlur={() => {
                  if (formData.slug) {
                    setFormData((prev) => ({
                      ...prev,
                      slug: generateEnglishSlug(prev.slug, 'product'),
                    }));
                  }
                }}
                placeholder="yellow-black-white-stripe-pants"
              />
            </div>
            <p className="text-[11px] text-muted mt-1">
              নাম বা স্লাগ পরিবর্তন করলেও পুরোনো শেয়ার করা লিংক অটোমেটিক নতুন URL-এ রিডাইরেক্ট হবে।
            </p>
          </div>

          <div>
            <label className="block text-xs text-ink font-semibold mb-1">
              Main Category <span className="text-terracotta">*</span>
            </label>
            <select
              required
              value={formData.category}
              onChange={(e) => {
                const nextCat = e.target.value;
                const matched = displayCategories.find((c) => c.name === nextCat);
                setFormData({
                  ...formData,
                  category: nextCat,
                  subCategory: matched?.subCategories?.[0]?.name || '',
                });
              }}
              className="w-full bg-surface border border-border-subtle p-2.5 rounded-md text-sm font-medium outline-none focus:border-brand"
            >
              {displayCategories.map((cat) => (
                <option key={cat.id || cat.slug} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-ink font-semibold mb-1">Sub-Category</label>
            {availableSubCategories.length > 0 ? (
              <select
                value={formData.subCategory}
                onChange={(e) => setFormData({ ...formData, subCategory: e.target.value })}
                className="w-full bg-surface border border-border-subtle p-2.5 rounded-md text-sm font-medium outline-none focus:border-brand"
              >
                <option value="">নির্বাচন করুন (ঐচ্ছিক)</option>
                {availableSubCategories.map((sub) => (
                  <option key={sub.slug} value={sub.name}>
                    {sub.name}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={formData.subCategory}
                onChange={(e) => setFormData({ ...formData, subCategory: e.target.value })}
                placeholder="যেমন: Kashmiri Sweater"
                className="w-full bg-surface border border-border-subtle p-2.5 rounded-md text-sm outline-none focus:border-brand"
              />
            )}
          </div>

          <div>
            <label className="block text-xs text-ink font-semibold mb-1">
              বিক্রয় মূল্য (BDT ৳) <span className="text-terracotta">*</span>
            </label>
            <input
              required
              type="number"
              className="w-full bg-surface border border-border-subtle p-2.5 rounded-md text-sm tabular-nums outline-none focus:border-brand"
              value={formData.price}
              onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
            />
          </div>

          <div>
            <label className="block text-xs text-ink font-semibold mb-1">
              আগের মূল্য (Special Offer দেখাতে চাইলে)
            </label>
            <input
              type="number"
              className="w-full bg-surface border border-border-subtle p-2.5 rounded-md text-sm tabular-nums outline-none focus:border-brand"
              value={formData.originalPrice}
              onChange={(e) => setFormData({ ...formData, originalPrice: Number(e.target.value) })}
            />
          </div>

          <div>
            <label className="block text-xs text-ink font-semibold mb-1">
              ব্যাজ (যেমন: NEW, OFFER, BEST SELLER)
            </label>
            <input
              type="text"
              className="w-full bg-surface border border-border-subtle p-2.5 rounded-md text-sm outline-none focus:border-brand"
              value={formData.badge}
              onChange={(e) => setFormData({ ...formData, badge: e.target.value })}
              placeholder="NEW"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-ink font-semibold mb-1">স্টক পরিমাণ</label>
              <input
                required
                type="number"
                className="w-full bg-surface border border-border-subtle p-2.5 rounded-md text-sm tabular-nums outline-none focus:border-brand"
                value={formData.stock}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setFormData({ ...formData, stock: val, inStock: val > 0 });
                }}
              />
            </div>
            <div>
              <label className="block text-xs text-ink font-semibold mb-1">কাস্টম বিকাশ ছাড় (%)</label>
              <input
                type="number"
                className="w-full bg-surface border border-border-subtle p-2.5 rounded-md text-sm tabular-nums outline-none focus:border-brand"
                value={formData.customBkashDiscount}
                onChange={(e) =>
                  setFormData({ ...formData, customBkashDiscount: Number(e.target.value) })
                }
              />
            </div>
          </div>

          <div className="md:col-span-2 flex flex-wrap items-center gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={formData.inStock}
                onChange={(e) => setFormData({ ...formData, inStock: e.target.checked })}
                className="w-4 h-4 accent-brand"
              />
              In Stock
            </label>

            <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isFeatured}
                onChange={(e) => setFormData({ ...formData, isFeatured: e.target.checked })}
                className="w-4 h-4 accent-brand"
              />
              Featured Product
            </label>

            <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isNew}
                onChange={(e) => setFormData({ ...formData, isNew: e.target.checked })}
                className="w-4 h-4 accent-brand"
              />
              New Arrival
            </label>

            <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={formData.freeDelivery}
                onChange={(e) => setFormData({ ...formData, freeDelivery: e.target.checked })}
                className="w-4 h-4 accent-brand"
              />
              ফ্রি ডেলিভারি
            </label>
          </div>

          {/* Variations Builder */}
          <div className="md:col-span-2 border-t border-border-subtle pt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-sm font-bold text-ink">
                ভেরিয়েশন (Style / Color / Size)
              </label>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    addVariationPreset('Style', ['Kashmiri Knit|0', 'Hoodie|0', 'Poncho|0'])
                  }
                  className="px-2.5 py-1 rounded-md bg-accent text-brand text-xs font-semibold hover:bg-accent-hover"
                >
                  + Style Preset
                </button>
                <button
                  type="button"
                  onClick={() => addVariationPreset('Size', ['M|0', 'L|0', 'XL|0', 'Free Size|0'])}
                  className="px-2.5 py-1 rounded-md bg-accent text-brand text-xs font-semibold hover:bg-accent-hover"
                >
                  + Size Preset
                </button>
                <button
                  type="button"
                  onClick={() => addVariationPreset('Color', ['Pink|0', 'White|0', 'Beige|0'])}
                  className="px-2.5 py-1 rounded-md bg-accent text-brand text-xs font-semibold hover:bg-accent-hover"
                >
                  + Color Preset
                </button>
                <button
                  type="button"
                  onClick={() => addVariationPreset('', [])}
                  className="px-2.5 py-1 rounded-md bg-surface border border-border-subtle text-ink text-xs font-semibold hover:border-brand"
                >
                  + Custom
                </button>
              </div>
            </div>

            {formData.variations.map((variation, index) => {
              const validOptions = variation.options
                .map((o) => o.trim())
                .filter((o) => o !== '');

              return (
                <div
                  key={index}
                  className="bg-surface p-4 rounded-md border border-border-subtle space-y-3.5 relative"
                >
                  <button
                    type="button"
                    onClick={() => {
                      const next = [...formData.variations];
                      next.splice(index, 1);
                      setFormData({ ...formData, variations: next });
                    }}
                    className="absolute top-2 right-2 text-terracotta p-1 hover:bg-canvas rounded"
                    title="রিমুভ"
                  >
                    <X size={14} />
                  </button>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs text-muted mb-1">ভেরিয়েশন নাম</label>
                      <input
                        type="text"
                        className="w-full bg-canvas border border-border-subtle p-2 rounded-md text-sm focus:outline-none focus:border-brand"
                        value={variation.name}
                        onChange={(e) => {
                          const next = [...formData.variations];
                          next[index] = { ...next[index], name: e.target.value };
                          setFormData({ ...formData, variations: next });
                        }}
                        placeholder="Size / Color"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs text-muted mb-1">
                        অপশনসমূহ (ফরম্যাট: Option|PriceDiff)
                      </label>
                      <input
                        type="text"
                        className="w-full bg-canvas border border-border-subtle p-2 rounded-md text-sm font-mono focus:outline-none focus:border-brand"
                        value={variation.options.join(', ')}
                        onChange={(e) => {
                          const next = [...formData.variations];
                          next[index] = { ...next[index], options: e.target.value.split(',') };
                          setFormData({ ...formData, variations: next });
                        }}
                        placeholder="Pink|0, White|0, Beige|0"
                      />
                    </div>
                  </div>

                  {validOptions.length > 0 && (
                    <div className="pt-3 border-t border-border-soft space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-ink">
                          অপশন অনুযায়ী ছবি লিংক করুন (ঐচ্ছিক — সিলেক্ট করলে মূল ছবি বদলাবে)
                        </span>
                        {parsedGalleryUrls.length === 0 && (
                          <span className="text-[11px] text-muted">
                            নিচে প্রধান বা গ্যালারি ছবি দিলে এখান থেকে ১ ক্লিকে সিলেক্ট করা যাবে
                          </span>
                        )}
                      </div>

                      <div className="space-y-2">
                        {validOptions.map((optStr, optIdx) => {
                          const label = parseVariationOption(optStr).label;
                          if (!label) return null;
                          const assignedImg = getOptionImage(variation, optStr);

                          return (
                            <div
                              key={`${label}-${optIdx}`}
                              className="p-2.5 rounded-md bg-canvas border border-border-subtle flex flex-col gap-2"
                            >
                              <div className="flex flex-wrap items-center gap-2.5">
                                <span className="min-w-[90px] px-2.5 py-1 rounded-sm bg-accent text-brand text-xs font-bold">
                                  {label}
                                </span>

                                {assignedImg ? (
                                  <img
                                    src={assignedImg}
                                    alt={label}
                                    referrerPolicy="no-referrer"
                                    className="w-9 h-9 rounded-sm object-cover border border-brand shrink-0"
                                  />
                                ) : (
                                  <div className="w-9 h-9 rounded-sm border border-dashed border-border-subtle bg-surface flex items-center justify-center text-[10px] text-muted shrink-0">
                                    কোনো ছবি নেই
                                  </div>
                                )}

                                <input
                                  type="text"
                                  value={variation.optionImages?.[label] || ''}
                                  onChange={(e) =>
                                    setVariationOptionImage(index, label, e.target.value)
                                  }
                                  placeholder="গ্যালারি থেকে বাছুন বা ছবির/ড্রাইভ লিংক দিন..."
                                  className="flex-1 min-w-[180px] bg-surface border border-border-subtle rounded-md px-2.5 py-1.5 text-xs focus:outline-none focus:border-brand"
                                />

                                {assignedImg && (
                                  <button
                                    type="button"
                                    onClick={() => setVariationOptionImage(index, label, '')}
                                    className="px-2 py-1 text-[11px] font-semibold text-terracotta hover:bg-surface rounded border border-border-subtle"
                                  >
                                    রিমুভ
                                  </button>
                                )}
                              </div>

                              {parsedGalleryUrls.length > 0 && (
                                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                                  <span className="text-[11px] text-muted shrink-0 mr-1">
                                    গ্যালারি থেকে বাছুন:
                                  </span>
                                  {parsedGalleryUrls.map((gUrl, gIdx) => {
                                    const isSelected = assignedImg === gUrl;
                                    return (
                                      <button
                                        key={`${gUrl}-${gIdx}`}
                                        type="button"
                                        onClick={() =>
                                          setVariationOptionImage(
                                            index,
                                            label,
                                            isSelected ? '' : gUrl
                                          )
                                        }
                                        className={`w-10 h-10 rounded-sm overflow-hidden border-2 shrink-0 transition-colors ${
                                          isSelected
                                            ? 'border-brand ring-1 ring-brand/30'
                                            : 'border-border-subtle hover:border-brand/50'
                                        }`}
                                        title={`${label} এর জন্য ছবি #${gIdx + 1}`}
                                      >
                                        <img
                                          src={gUrl}
                                          alt={`Gallery option ${gIdx + 1}`}
                                          referrerPolicy="no-referrer"
                                          className="w-full h-full object-cover"
                                        />
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="md:col-span-2">
            <ImageUploader
              value={formData.image}
              onChange={(url) => setFormData({ ...formData, image: url })}
              label="প্রধান ছবি (গুগল ড্রাইভ লিংক বা আপলোড)"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-ink mb-1">
              গ্যালারি ছবির লিংক (কমা দিয়ে আলাদা করুন)
            </label>
            <textarea
              className="w-full bg-surface border border-border-subtle p-2.5 rounded-md outline-none focus:border-brand h-16 text-xs sm:text-sm mb-2"
              placeholder="URL1, URL2, URL3..."
              value={galleryText}
              onChange={(e) => setGalleryText(e.target.value)}
            />
            <ImageUploader
              value=""
              onChange={(url) => {
                if (!url) return;
                setGalleryText((prev) => (prev ? `${prev}, ${url}` : url));
              }}
              label="অতিরিক্ত গ্যালারি ছবি যোগ করুন"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-ink mb-1">বিস্তারিত বিবরণ</label>
            <RichTextEditor
              content={formData.description}
              onChange={(c) => setFormData({ ...formData, description: c })}
              placeholder="প্রোডাক্টের বিস্তারিত বিবরণ লিখুন..."
            />
          </div>

          <div className="md:col-span-2 flex gap-3 pt-2">
            <button
              type="submit"
              className="flex-1 py-2.5 bg-brand hover:bg-brand-hover text-white rounded-md font-bold text-sm transition-colors"
            >
              {editingId ? 'প্রোডাক্ট আপডেট করুন' : 'প্রোডাক্ট সেভ করুন'}
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="px-6 py-2.5 bg-surface border border-border-subtle text-ink rounded-md font-semibold text-sm hover:bg-canvas"
            >
              বাতিল
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {products.map((p) => {
          const out = isProductOutOfStock(p);
          return (
            <div
              key={p.id}
              className="bg-canvas p-3.5 rounded-lg border border-border-subtle flex flex-col justify-between gap-3"
            >
              <div>
                <div className="relative aspect-[4/3] rounded-md overflow-hidden bg-surface border border-border-soft mb-2.5">
                  <img
                    src={formatImageUrl(p.image)}
                    alt={p.name}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover ${out ? 'opacity-60' : ''}`}
                  />
                  <span
                    className={`absolute top-2 left-2 px-2 py-0.5 rounded-sm text-[10px] font-bold ${
                      out ? 'bg-ink text-white' : 'bg-brand text-white'
                    }`}
                  >
                    {out ? 'OUT OF STOCK' : `IN STOCK (${p.stock ?? 0})`}
                  </span>
                </div>

                <div className="text-[11px] font-medium text-muted truncate">
                  {p.subCategory ? `${p.category} · ${p.subCategory}` : p.category}
                </div>
                <div className="font-bold text-sm text-ink truncate mb-0.5" title={p.name}>
                  {p.name}
                </div>
                <div className="text-[11px] text-muted font-mono truncate mb-1">
                  /product/{p.slug || `${generateEnglishSlug(p.name || '', 'product')}/${p.id}`}
                </div>
                <div className="flex items-baseline gap-2 tabular-nums">
                  <span className="text-brand font-bold text-sm">৳{p.price}</span>
                  {p.originalPrice > p.price && (
                    <span className="text-muted line-through text-xs">৳{p.originalPrice}</span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 pt-2 border-t border-border-soft">
                <button
                  type="button"
                  onClick={() => handleQuickStockToggle(p)}
                  className={`flex-1 py-1.5 px-2 rounded-md text-[11px] font-bold border transition-colors ${
                    out
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                      : 'bg-accent text-brand border-brand/20 hover:bg-brand hover:text-white'
                  }`}
                >
                  {out ? 'In Stock করুন' : 'Stock Out করুন'}
                </button>

                <button
                  type="button"
                  onClick={() => startEditing(p)}
                  className="p-1.5 rounded-md bg-surface border border-border-subtle text-ink hover:text-brand"
                  title="এডিট"
                >
                  <Edit2 size={14} />
                </button>

                {confirmDeleteId === p.id ? (
                  <button
                    type="button"
                    onClick={() => handleDelete(p.id)}
                    className="px-2 py-1.5 rounded-md bg-terracotta text-white text-[11px] font-bold inline-flex items-center gap-0.5"
                  >
                    <Check size={12} /> নিশ্চিত
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(p.id)}
                    className="p-1.5 rounded-md bg-surface border border-border-subtle text-terracotta hover:bg-terracotta hover:text-white"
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

      {products.length === 0 && (
        <div className="text-center text-muted py-10 text-sm">কোনো প্রোডাক্ট নেই</div>
      )}
    </div>
  );
}
