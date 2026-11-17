import React, { useState, useEffect } from 'react';
import { db } from '../../firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import toast from 'react-hot-toast';
import { formatImageUrl } from '../../utils/formatImage';
import ImageUploader from './ImageUploader';

export default function SiteSettingsManager() {
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    helplinePhone: '+880 1837-639776',
    whatsappNumber: '01837639776',
    supportEmail: 'dulhanbd11@gmail.com',
    bkashNumber: '01580739209',
    facebookUrl: 'https://www.facebook.com/dulhanbd1',
    youtubeUrl: 'https://www.youtube.com/@dulhan-bd',
    headerLogo: '',
    footerLogo: '',
    pixelId: '',
    gtmId: '',
    capiToken: '',
    siteTitle: 'Dulhan BD - Fashion, Winter Wear & Bags Store in Bangladesh',
    siteDescription:
      'Dulhan BD (dulhanbd.com) offers premium multi-style hoodies, knit sweaters, backpacks, travel duffel bags, shoulder & office bags in Bangladesh.',
    ogImage: '',
    deliveryChargeInside: 70,
    deliveryChargeOutside: 120,
    bkashDiscountPercentage: 10,
  });

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const docRef = doc(db, 'settings', 'site_settings');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setFormData((prev) => ({
            ...prev,
            ...docSnap.data(),
          }));
        }
      } catch (e) {
        console.error(e);
      }
    };
    fetchSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        ...formData,
        headerLogo: formData.headerLogo ? formatImageUrl(formData.headerLogo.trim()) : '',
        footerLogo: formData.footerLogo ? formatImageUrl(formData.footerLogo.trim()) : '',
        ogImage: formData.ogImage ? formatImageUrl(formData.ogImage.trim()) : '',
      };
      await setDoc(doc(db, 'settings', 'site_settings'), payload, { merge: true });
      toast.success('সাইট সেটিং ও SEO সফলভাবে সংরক্ষণ করা হয়েছে!');
    } catch (e) {
      console.error(e);
      toast.error('সেটিং সংরক্ষণ করতে সমস্যা হয়েছে');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-surface rounded-lg border border-border-subtle p-5 sm:p-6 text-ink">
      <div className="pb-4 mb-6 border-b border-border-soft">
        <h2 className="text-xl font-bold">সাইট সেটিং, পেমেন্ট, Meta Pixel + CAPI ও SEO</h2>
        <p className="text-xs text-muted mt-0.5">
          হেল্পলাইন, বিকাশ নম্বর, ইমেইল, লোগো, মেটা পিক্সেল ও সার্ভার-সাইড CAPI টোকেন পরিচালনা করুন।
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6 max-w-3xl">
        {/* Branding & Logos */}
        <div className="bg-canvas p-4 sm:p-5 rounded-lg border border-border-subtle space-y-4">
          <h3 className="font-bold text-base text-brand">১. লোগো ও ব্র্যান্ডিং</h3>
          <ImageUploader
            value={formData.headerLogo || ''}
            onChange={(url) => setFormData({ ...formData, headerLogo: url })}
            label="হেডার লোগো (গুগল ড্রাইভ লিংক বা ফাইল আপলোড)"
          />
          <ImageUploader
            value={formData.footerLogo || ''}
            onChange={(url) => setFormData({ ...formData, footerLogo: url })}
            label="ফুটার লোগো (গুগল ড্রাইভ লিংক বা ফাইল আপলোড)"
          />
        </div>

        {/* Tracking & Analytics */}
        <div className="bg-canvas p-4 sm:p-5 rounded-lg border border-border-subtle space-y-4">
          <h3 className="font-bold text-base text-brand">২. Meta Pixel & Conversions API (CAPI)</h3>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">Meta Pixel ID</label>
            <input
              type="text"
              value={formData.pixelId || ''}
              onChange={(e) => setFormData({ ...formData, pixelId: e.target.value })}
              className="w-full bg-surface border border-border-subtle rounded-md px-3.5 py-2 text-sm font-mono focus:outline-none focus:border-brand"
              placeholder="e.g. 123456789012345"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Facebook Conversions API Access Token (SHA-256 Deduplicated Server Events)
            </label>
            <textarea
              value={formData.capiToken || ''}
              onChange={(e) => setFormData({ ...formData, capiToken: e.target.value })}
              className="w-full bg-surface border border-border-subtle rounded-md px-3.5 py-2 text-sm font-mono min-h-[80px] focus:outline-none focus:border-brand"
              placeholder="EAAI..."
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Google Tag Manager ID
            </label>
            <input
              type="text"
              value={formData.gtmId || ''}
              onChange={(e) => setFormData({ ...formData, gtmId: e.target.value })}
              className="w-full bg-surface border border-border-subtle rounded-md px-3.5 py-2 text-sm font-mono focus:outline-none focus:border-brand"
              placeholder="e.g. GTM-XXXXXXX"
            />
          </div>
        </div>

        {/* Support & Socials */}
        <div className="bg-canvas p-4 sm:p-5 rounded-lg border border-border-subtle space-y-4">
          <h3 className="font-bold text-base text-brand">৩. কাস্টমার সাপোর্ট ও সোশ্যাল মিডিয়া</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">হেল্পলাইন নম্বর</label>
              <input
                type="text"
                value={formData.helplinePhone || ''}
                onChange={(e) => setFormData({ ...formData, helplinePhone: e.target.value })}
                className="w-full bg-surface border border-border-subtle rounded-md px-3.5 py-2 text-sm focus:outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">WhatsApp নম্বর</label>
              <input
                type="text"
                value={formData.whatsappNumber || ''}
                onChange={(e) => setFormData({ ...formData, whatsappNumber: e.target.value })}
                className="w-full bg-surface border border-border-subtle rounded-md px-3.5 py-2 text-sm focus:outline-none focus:border-brand"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-ink mb-1">
                সাপোর্ট ও অর্ডার নোটিফিকেশন ইমেইল (FormSubmit)
              </label>
              <input
                type="email"
                value={formData.supportEmail || ''}
                onChange={(e) => setFormData({ ...formData, supportEmail: e.target.value })}
                className="w-full bg-surface border border-border-subtle rounded-md px-3.5 py-2 text-sm focus:outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Facebook Page URL</label>
              <input
                type="text"
                value={formData.facebookUrl || ''}
                onChange={(e) => setFormData({ ...formData, facebookUrl: e.target.value })}
                className="w-full bg-surface border border-border-subtle rounded-md px-3.5 py-2 text-sm focus:outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">YouTube Channel URL</label>
              <input
                type="text"
                value={formData.youtubeUrl || ''}
                onChange={(e) => setFormData({ ...formData, youtubeUrl: e.target.value })}
                className="w-full bg-surface border border-border-subtle rounded-md px-3.5 py-2 text-sm focus:outline-none focus:border-brand"
              />
            </div>
          </div>
        </div>

        {/* Delivery & Payment */}
        <div className="bg-canvas p-4 sm:p-5 rounded-lg border border-border-subtle space-y-4">
          <h3 className="font-bold text-base text-brand">৪. ডেলিভারি চার্জ ও বিকাশ পেমেন্ট</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                ডেলিভারি চার্জ (ঢাকার ভিতরে - ৳)
              </label>
              <input
                type="number"
                value={formData.deliveryChargeInside}
                onChange={(e) =>
                  setFormData({ ...formData, deliveryChargeInside: Number(e.target.value) })
                }
                className="w-full bg-surface border border-border-subtle rounded-md px-3.5 py-2 text-sm tabular-nums focus:outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                ডেলিভারি চার্জ (ঢাকার বাইরে - ৳)
              </label>
              <input
                type="number"
                value={formData.deliveryChargeOutside}
                onChange={(e) =>
                  setFormData({ ...formData, deliveryChargeOutside: Number(e.target.value) })
                }
                className="w-full bg-surface border border-border-subtle rounded-md px-3.5 py-2 text-sm tabular-nums focus:outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                বিকাশ পেমেন্ট ডিসকাউন্ট (%)
              </label>
              <input
                type="number"
                value={formData.bkashDiscountPercentage}
                onChange={(e) =>
                  setFormData({ ...formData, bkashDiscountPercentage: Number(e.target.value) })
                }
                className="w-full bg-surface border border-border-subtle rounded-md px-3.5 py-2 text-sm tabular-nums focus:outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                বিকাশ পার্সোনাল নম্বর
              </label>
              <input
                type="text"
                value={formData.bkashNumber || ''}
                onChange={(e) => setFormData({ ...formData, bkashNumber: e.target.value })}
                className="w-full bg-surface border border-border-subtle rounded-md px-3.5 py-2 text-sm tabular-nums focus:outline-none focus:border-brand"
              />
            </div>
          </div>
        </div>

        {/* SEO Global */}
        <div className="bg-canvas p-4 sm:p-5 rounded-lg border border-border-subtle space-y-4">
          <h3 className="font-bold text-base text-brand">৫. গ্লোবাল SEO সেটিং</h3>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">Default Site Title</label>
            <input
              type="text"
              value={formData.siteTitle || ''}
              onChange={(e) => setFormData({ ...formData, siteTitle: e.target.value })}
              className="w-full bg-surface border border-border-subtle rounded-md px-3.5 py-2 text-sm focus:outline-none focus:border-brand"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Default Site Description
            </label>
            <textarea
              value={formData.siteDescription || ''}
              onChange={(e) => setFormData({ ...formData, siteDescription: e.target.value })}
              className="w-full bg-surface border border-border-subtle rounded-md px-3.5 py-2 text-sm min-h-[84px] focus:outline-none focus:border-brand"
            />
          </div>
          <ImageUploader
            value={formData.ogImage || ''}
            onChange={(url) => setFormData({ ...formData, ogImage: url })}
            label="Default OG Share Image"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="bg-brand hover:bg-brand-hover text-white px-8 py-3 rounded-md font-bold text-sm transition-colors disabled:opacity-50"
        >
          {loading ? 'সংরক্ষণ করা হচ্ছে...' : 'সব সেটিং সেভ করুন'}
        </button>
      </form>
    </div>
  );
}
