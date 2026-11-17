/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useState } from 'react';
import { db } from '../../firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import toast from 'react-hot-toast';
import { Plus, Trash2, ArrowUp, ArrowDown } from 'lucide-react';
import { formatImageUrl } from '../../utils/formatImage';
import {
  DEFAULT_HERO_SLIDES,
  DEFAULT_PROMO_CARDS,
  DEFAULT_SIGNATURE_BANNER,
} from '../../constants/storeDefaults';
import ImageUploader from './ImageUploader';

export default function HomeSettingsManager() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    heroSlides: DEFAULT_HERO_SLIDES as Array<{ image: string; link?: string }>,
    videoUrl: '',
    promoCards: DEFAULT_PROMO_CARDS as Array<{ image: string; link?: string; title?: string }>,
    signatureBanner: { ...DEFAULT_SIGNATURE_BANNER },
  });

  useEffect(() => {
    let isMounted = true;
    const fetchSettings = async () => {
      try {
        const docRef = doc(db, 'settings', 'home');
        const docSnap = await getDoc(docRef);

        if (!isMounted) return;
        if (docSnap.exists()) {
          const d = docSnap.data()?.data;
          if (d) {
            const slides =
              Array.isArray(d.heroSlides) && d.heroSlides.length > 0
                ? d.heroSlides
                : Array.isArray(d.topBanners) && d.topBanners.length > 0
                ? d.topBanners.map((b: any) => ({ image: b.image, link: b.link }))
                : DEFAULT_HERO_SLIDES;

            setFormData({
              heroSlides: slides,
              videoUrl: d.videoUrl || '',
              promoCards:
                Array.isArray(d.promoCards) && d.promoCards.length >= 2
                  ? d.promoCards.slice(0, 2)
                  : DEFAULT_PROMO_CARDS,
              signatureBanner: {
                ...DEFAULT_SIGNATURE_BANNER,
                ...(d.signatureBanner || {}),
              },
            });
          }
        }
      } catch (error) {
        console.error('Error fetching home settings:', error);
        if (isMounted) toast.error('সেটিং লোড করতে সমস্যা হয়েছে');
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchSettings();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const processed = {
        heroSlides: (formData.heroSlides || []).map((s) => ({
          image: formatImageUrl(s.image || ''),
          link: s.link || '/shop',
        })),
        videoUrl: (formData.videoUrl || '').trim(),
        promoCards: (formData.promoCards || []).map((card) => ({
          ...card,
          image: formatImageUrl(card.image || ''),
        })),
        signatureBanner: {
          ...formData.signatureBanner,
          image: formatImageUrl(formData.signatureBanner.image || ''),
        },
      };

      await setDoc(doc(db, 'settings', 'home'), { data: processed }, { merge: true });
      toast.success('হোমপেজ সেটিং সেভ হয়েছে!');
    } catch (error) {
      console.error('Error saving home settings:', error);
      toast.error('সেটিং সেভ করতে সমস্যা হয়েছে');
    } finally {
      setSaving(false);
    }
  };

  const addSlide = () => {
    setFormData((prev) => ({
      ...prev,
      heroSlides: [...prev.heroSlides, { image: '', link: '/shop' }],
    }));
  };

  const updateSlide = (idx: number, field: 'image' | 'link', val: string) => {
    const next = [...formData.heroSlides];
    next[idx] = { ...next[idx], [field]: val };
    setFormData({ ...formData, heroSlides: next });
  };

  const moveSlide = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= formData.heroSlides.length) return;
    const next = [...formData.heroSlides];
    const [removed] = next.splice(idx, 1);
    next.splice(target, 0, removed);
    setFormData({ ...formData, heroSlides: next });
  };

  const removeSlide = (idx: number) => {
    setFormData((prev) => ({
      ...prev,
      heroSlides: prev.heroSlides.filter((_, i) => i !== idx),
    }));
  };

  const updatePromoCard = (idx: number, field: string, val: string) => {
    const next = [...formData.promoCards];
    next[idx] = { ...next[idx], [field]: val };
    setFormData({ ...formData, promoCards: next });
  };

  if (loading) return <div className="py-20 text-center text-muted text-sm">লোড হচ্ছে...</div>;

  return (
    <div className="bg-surface p-5 sm:p-6 rounded-lg border border-border-subtle text-ink space-y-6">
      <div className="pb-4 border-b border-border-soft">
        <h2 className="text-xl font-bold text-ink">হোমপেজ সেটিং</h2>
        <p className="text-xs text-muted mt-0.5">
          Edge-to-Edge Hero Slider, YouTube প্রমো ভিডিও, ২টি প্রোমো কার্ড ও সিগনেচার কালেকশন ব্যানার পরিচালনা করুন।
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* 1. Hero Banner Slider */}
        <div className="bg-canvas p-4 sm:p-5 rounded-lg border border-border-subtle space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border-subtle">
            <div>
              <h3 className="font-bold text-base text-ink">
                ১. হিরো ব্যানার স্লাইডার (Zero Text Overlay)
              </h3>
              <p className="text-xs text-muted">
                প্রত্যেকটি স্লাইড সম্পূর্ণ ক্লিকেবল ছবি হিসেবে প্রদর্শিত হবে। Up/Down বাটনে সিরিয়াল সাজান।
              </p>
            </div>
            <button
              type="button"
              onClick={addSlide}
              className="px-3 py-1.5 rounded-md bg-brand text-white text-xs font-bold inline-flex items-center gap-1 hover:bg-brand-hover"
            >
              <Plus size={14} /> স্লাইড যোগ করুন
            </button>
          </div>

          <div className="space-y-3">
            {formData.heroSlides.map((slide, idx) => (
              <div
                key={idx}
                className="bg-surface p-4 rounded-md border border-border-subtle space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-brand">স্লাইড #{idx + 1}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveSlide(idx, -1)}
                      className="p-1.5 rounded border border-border-subtle text-ink hover:border-brand disabled:opacity-40"
                      title="উপরে তুলুন"
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      disabled={idx === formData.heroSlides.length - 1}
                      onClick={() => moveSlide(idx, 1)}
                      className="p-1.5 rounded border border-border-subtle text-ink hover:border-brand disabled:opacity-40"
                      title="নিচে নামান"
                    >
                      <ArrowDown size={13} />
                    </button>
                    {formData.heroSlides.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeSlide(idx)}
                        className="p-1.5 rounded border border-border-subtle text-terracotta hover:bg-terracotta hover:text-white ml-1"
                        title="মুছুন"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>

                <ImageUploader
                  value={slide.image}
                  onChange={(url) => updateSlide(idx, 'image', url)}
                  label="স্লাইড ব্যানার ছবি (১৬:৬ বা চওড়া ব্যানার)"
                />

                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">
                    স্লাইড ক্লিক লিংক (যেমন: /shop?category=Winter%20Collection&sub=Hoodie%20Collection)
                  </label>
                  <input
                    type="text"
                    value={slide.link || ''}
                    onChange={(e) => updateSlide(idx, 'link', e.target.value)}
                    placeholder="/shop"
                    className="w-full bg-canvas border border-border-subtle rounded-md px-3 py-2 text-sm focus:outline-none focus:border-brand"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 2. Autoplay Promo Video */}
        <div className="bg-canvas p-4 sm:p-5 rounded-lg border border-border-subtle space-y-3">
          <h3 className="font-bold text-base text-ink">২. প্রমোশনাল ভিডিও (YouTube Autoplay)</h3>
          <p className="text-xs text-muted">
            YouTube ভিডিও লিংক দিলে ভিজিটর স্ক্রল করে আসামাত্র মিউটেড অটো-প্লে শুরু হবে।
          </p>
          <input
            type="text"
            value={formData.videoUrl}
            onChange={(e) => setFormData({ ...formData, videoUrl: e.target.value })}
            placeholder="https://www.youtube.com/watch?v=... বা youtu.be/..."
            className="w-full bg-surface border border-border-subtle rounded-md px-3.5 py-2.5 text-sm focus:outline-none focus:border-brand"
          />
        </div>

        {/* 3. Two Square Promo Cards */}
        <div className="bg-canvas p-4 sm:p-5 rounded-lg border border-border-subtle space-y-4">
          <h3 className="font-bold text-base text-ink">৩. ২টি স্কয়ার প্রোমো কার্ড</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {formData.promoCards.map((card, i) => (
              <div
                key={i}
                className="bg-surface p-4 rounded-md border border-border-subtle space-y-3"
              >
                <div className="font-bold text-xs text-brand">প্রোমো কার্ড #{i + 1}</div>
                <ImageUploader
                  value={card.image}
                  onChange={(url) => updatePromoCard(i, 'image', url)}
                  label="স্কয়ার ছবি"
                />
                <div>
                  <label className="block text-xs text-ink font-semibold mb-1">কার্ড শিরোনাম</label>
                  <input
                    type="text"
                    value={card.title || ''}
                    onChange={(e) => updatePromoCard(i, 'title', e.target.value)}
                    className="w-full bg-canvas border border-border-subtle rounded-md px-3 py-2 text-sm focus:outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label className="block text-xs text-ink font-semibold mb-1">ক্লিক লিংক</label>
                  <input
                    type="text"
                    value={card.link || ''}
                    onChange={(e) => updatePromoCard(i, 'link', e.target.value)}
                    className="w-full bg-canvas border border-border-subtle rounded-md px-3 py-2 text-sm focus:outline-none focus:border-brand"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 4. Signature Collection Split Banner */}
        <div className="bg-canvas p-4 sm:p-5 rounded-lg border border-border-subtle space-y-4">
          <h3 className="font-bold text-base text-ink">৪. সিগনেচার কালেকশন স্প্লিট ব্যানার</h3>
          <ImageUploader
            value={formData.signatureBanner.image || ''}
            onChange={(url) =>
              setFormData({
                ...formData,
                signatureBanner: { ...formData.signatureBanner, image: url },
              })
            }
            label="স্প্লিট ব্যানার ছবি"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">ব্যাজ টেক্সট</label>
              <input
                type="text"
                value={formData.signatureBanner.badge || ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    signatureBanner: { ...formData.signatureBanner, badge: e.target.value },
                  })
                }
                className="w-full bg-surface border border-border-subtle rounded-md px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">মূল শিরোনাম</label>
              <input
                type="text"
                value={formData.signatureBanner.title || ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    signatureBanner: { ...formData.signatureBanner, title: e.target.value },
                  })
                }
                className="w-full bg-surface border border-border-subtle rounded-md px-3 py-2 text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-ink mb-1">বিস্তারিত বিবরণ</label>
              <textarea
                value={formData.signatureBanner.description || ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    signatureBanner: { ...formData.signatureBanner, description: e.target.value },
                  })
                }
                className="w-full bg-surface border border-border-subtle rounded-md px-3 py-2 text-sm h-20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">১ম বাটন টেক্সট</label>
              <input
                type="text"
                value={formData.signatureBanner.primaryCtaText || ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    signatureBanner: {
                      ...formData.signatureBanner,
                      primaryCtaText: e.target.value,
                    },
                  })
                }
                className="w-full bg-surface border border-border-subtle rounded-md px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">১ম বাটন লিংক</label>
              <input
                type="text"
                value={formData.signatureBanner.primaryCtaLink || ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    signatureBanner: {
                      ...formData.signatureBanner,
                      primaryCtaLink: e.target.value,
                    },
                  })
                }
                className="w-full bg-surface border border-border-subtle rounded-md px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">২য় বাটন টেক্সট</label>
              <input
                type="text"
                value={formData.signatureBanner.secondaryCtaText || ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    signatureBanner: {
                      ...formData.signatureBanner,
                      secondaryCtaText: e.target.value,
                    },
                  })
                }
                className="w-full bg-surface border border-border-subtle rounded-md px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">২য় বাটন লিংক</label>
              <input
                type="text"
                value={formData.signatureBanner.secondaryCtaLink || ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    signatureBanner: {
                      ...formData.signatureBanner,
                      secondaryCtaLink: e.target.value,
                    },
                  })
                }
                className="w-full bg-surface border border-border-subtle rounded-md px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="bg-brand hover:bg-brand-hover text-white w-full py-3 rounded-md font-bold text-sm transition-colors disabled:opacity-60"
        >
          {saving ? 'সেভ হচ্ছে...' : 'সব হোমপেজ সেটিং সেভ করুন'}
        </button>
      </form>
    </div>
  );
}
