import React, { useState, useEffect } from 'react';
import { db } from '../../firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import toast from 'react-hot-toast';
import { formatImageUrl } from '../../utils/formatImage';
import ImageUploader from './ImageUploader';

export default function SiteSettingsManager() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    helplinePhone: '+880 1837-639776',
    whatsappNumber: '01837639776',
    supportEmail: 'dulhanbd11@gmail.com',
    facebookUrl: 'https://www.facebook.com/dulhanbd1',
    youtubeUrl: 'https://www.youtube.com/@dulhan-bd',
    headerLogo: '',
    footerLogo: '',
    bkashNumber: '01580739209',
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
    antiFakeEnabled: true,
    requireCaptcha: true,
    orderCooldownMinutes: 10,
    maxPendingOrdersPerPhone: 2,
    maxOrdersPerIpPerHour: 3,
  });

  useEffect(() => {
    fetchSettings();
  }, []);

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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccess(false);
    try {
      const payload = {
        ...formData,
        ogImage: formData.ogImage ? formatImageUrl(formData.ogImage.trim()) : '',
        headerLogo: formData.headerLogo ? formatImageUrl(formData.headerLogo.trim()) : '',
        footerLogo: formData.footerLogo ? formatImageUrl(formData.footerLogo.trim()) : '',
      };
      await setDoc(doc(db, 'settings', 'site_settings'), payload, { merge: true });
      setSuccess(true);
      toast.success('সেটিং সফলভাবে আপডেট হয়েছে!');
      setTimeout(() => setSuccess(false), 3000);
    } catch (e) {
      console.error(e);
      toast.error('সেটিং সেভ করতে সমস্যা হয়েছে।');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-surface rounded-lg p-6 border border-border-subtle text-ink">
      <h2 className="text-xl sm:text-2xl font-bold mb-6">সাইট সেটিং, ব্র্যান্ডিং ও অ্যান্টি-ফেইক</h2>

      {success && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 p-4 rounded-lg mb-6 font-bold text-sm">
          সেটিং সফলভাবে আপডেট হয়েছে!
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6 max-w-3xl">
        {/* Branding & Logos */}
        <div className="bg-canvas p-5 rounded-lg border border-border-subtle space-y-4">
          <h3 className="font-bold text-base text-brand">স্টোর ব্র্যান্ডিং ও লোগো</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-ink mb-1.5">হেডার লোগো URL</label>
              <ImageUploader
                value={formData.headerLogo || ''}
                onChange={(url) => setFormData({ ...formData, headerLogo: url })}
                placeholder="/logo-landscape.svg"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-ink mb-1.5">ফুটার লোগো URL</label>
              <ImageUploader
                value={formData.footerLogo || ''}
                onChange={(url) => setFormData({ ...formData, footerLogo: url })}
                placeholder="/logo-square.svg"
              />
            </div>
          </div>
        </div>

        {/* Contact & Social */}
        <div className="bg-canvas p-5 rounded-lg border border-border-subtle space-y-4">
          <h3 className="font-bold text-base text-brand">যোগাযোগ ও সোশ্যাল লিংক</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-ink mb-1.5">হেল্পলাইন ফোন নম্বর</label>
              <input
                type="text"
                value={formData.helplinePhone || ''}
                onChange={(e) => setFormData({ ...formData, helplinePhone: e.target.value })}
                className="w-full bg-surface border border-border-subtle rounded-md px-3.5 py-2 text-sm focus:outline-none focus:border-brand"
                placeholder="+880 1837-639776"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-ink mb-1.5">WhatsApp নম্বর</label>
              <input
                type="text"
                value={formData.whatsappNumber || ''}
                onChange={(e) => setFormData({ ...formData, whatsappNumber: e.target.value })}
                className="w-full bg-surface border border-border-subtle rounded-md px-3.5 py-2 text-sm focus:outline-none focus:border-brand"
                placeholder="01837639776"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-ink mb-1.5">সাপোর্ট ও অর্ডার ইমেইল</label>
              <input
                type="email"
                value={formData.supportEmail || ''}
                onChange={(e) => setFormData({ ...formData, supportEmail: e.target.value })}
                className="w-full bg-surface border border-border-subtle rounded-md px-3.5 py-2 text-sm focus:outline-none focus:border-brand"
                placeholder="dulhanbd11@gmail.com"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-ink mb-1.5">বিকাশ পার্সোনাল নম্বর</label>
              <input
                type="text"
                value={formData.bkashNumber || ''}
                onChange={(e) => setFormData({ ...formData, bkashNumber: e.target.value })}
                className="w-full bg-surface border border-border-subtle rounded-md px-3.5 py-2 text-sm focus:outline-none focus:border-brand"
                placeholder="01580739209"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-ink mb-1.5">Facebook পেজ লিংক</label>
              <input
                type="url"
                value={formData.facebookUrl || ''}
                onChange={(e) => setFormData({ ...formData, facebookUrl: e.target.value })}
                className="w-full bg-surface border border-border-subtle rounded-md px-3.5 py-2 text-sm focus:outline-none focus:border-brand"
                placeholder="https://www.facebook.com/dulhanbd1"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-ink mb-1.5">YouTube চ্যানেল লিংক</label>
              <input
                type="url"
                value={formData.youtubeUrl || ''}
                onChange={(e) => setFormData({ ...formData, youtubeUrl: e.target.value })}
                className="w-full bg-surface border border-border-subtle rounded-md px-3.5 py-2 text-sm focus:outline-none focus:border-brand"
                placeholder="https://www.youtube.com/@dulhan-bd"
              />
            </div>
          </div>
        </div>

        {/* Tracking & Analytics */}
        <div className="bg-canvas p-5 rounded-lg border border-border-subtle space-y-4">
          <h3 className="font-bold text-base text-brand">Tracking & Analytics</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-ink mb-1.5">Meta Pixel ID</label>
              <input
                type="text"
                value={formData.pixelId || ''}
                onChange={(e) => setFormData({ ...formData, pixelId: e.target.value })}
                className="w-full bg-surface border border-border-subtle rounded-md px-3.5 py-2 text-sm focus:outline-none focus:border-brand"
                placeholder="e.g. 123456789012345"
              />
              <p className="text-xs text-muted mt-1">Meta Pixel ট্র্যাকিং বন্ধ রাখতে খালি রাখুন।</p>
            </div>
            <div>
              <label className="block text-xs font-bold text-ink mb-1.5">
                Facebook Conversions API Access Token
              </label>
              <textarea
                value={formData.capiToken || ''}
                onChange={(e) => setFormData({ ...formData, capiToken: e.target.value })}
                className="w-full bg-surface border border-border-subtle rounded-md px-3.5 py-2 text-sm min-h-[76px] focus:outline-none focus:border-brand"
                placeholder="EAAI..."
              />
              <p className="text-xs text-muted mt-1">সার্ভার-সাইড CAPI ইভেন্টের জন্য প্রয়োজন।</p>
            </div>
            <div>
              <label className="block text-xs font-bold text-ink mb-1.5">Google Tag Manager ID</label>
              <input
                type="text"
                value={formData.gtmId || ''}
                onChange={(e) => setFormData({ ...formData, gtmId: e.target.value })}
                className="w-full bg-surface border border-border-subtle rounded-md px-3.5 py-2 text-sm focus:outline-none focus:border-brand"
                placeholder="e.g. GTM-XXXXXXX"
              />
            </div>
          </div>
        </div>

        {/* Delivery & Payment */}
        <div className="bg-canvas p-5 rounded-lg border border-border-subtle space-y-4">
          <h3 className="font-bold text-base text-brand">ডেলিভারি ও পেমেন্ট সেটিংস</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-ink mb-1.5">ডেলিভারি চার্জ (ঢাকার ভিতরে)</label>
              <input
                type="number"
                value={formData.deliveryChargeInside}
                onChange={(e) =>
                  setFormData({ ...formData, deliveryChargeInside: Number(e.target.value) })
                }
                className="w-full bg-surface border border-border-subtle rounded-md px-3.5 py-2 text-sm focus:outline-none focus:border-brand tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-ink mb-1.5">ডেলিভারি চার্জ (ঢাকার বাইরে)</label>
              <input
                type="number"
                value={formData.deliveryChargeOutside}
                onChange={(e) =>
                  setFormData({ ...formData, deliveryChargeOutside: Number(e.target.value) })
                }
                className="w-full bg-surface border border-border-subtle rounded-md px-3.5 py-2 text-sm focus:outline-none focus:border-brand tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-ink mb-1.5">বিকাশ পেমেন্ট ডিসকাউন্ট (%)</label>
              <input
                type="number"
                value={formData.bkashDiscountPercentage}
                onChange={(e) =>
                  setFormData({ ...formData, bkashDiscountPercentage: Number(e.target.value) })
                }
                className="w-full bg-surface border border-border-subtle rounded-md px-3.5 py-2 text-sm focus:outline-none focus:border-brand tabular-nums"
              />
            </div>
          </div>
        </div>

        {/* Anti-Fake Order Settings */}
        <div className="bg-beige/70 p-5 rounded-lg border border-border-subtle space-y-4">
          <h3 className="font-bold text-base text-brand">ফেইক অর্ডার প্রতিরোধ সেটিংস (Anti-Fake Order)</h3>
          <div className="space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.antiFakeEnabled !== false}
                onChange={(e) => setFormData({ ...formData, antiFakeEnabled: e.target.checked })}
                className="w-4 h-4 accent-brand rounded"
              />
              <span className="text-sm font-bold text-ink">ফেইক অর্ডার প্রতিরোধ সিস্টেম চালু রাখুন</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.requireCaptcha !== false}
                onChange={(e) => setFormData({ ...formData, requireCaptcha: e.target.checked })}
                className="w-4 h-4 accent-brand rounded"
              />
              <span className="text-sm font-bold text-ink">
                চেকআউট ও ল্যান্ডিং পেজে হিউম্যান ভেরিফিকেশন (গণিত যাচাই) চালু রাখুন
              </span>
            </label>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div>
              <label className="block text-xs font-bold text-ink mb-1.5">অর্ডার কুলডাউন (মিনিট)</label>
              <input
                type="number"
                min={1}
                max={120}
                value={formData.orderCooldownMinutes}
                onChange={(e) =>
                  setFormData({ ...formData, orderCooldownMinutes: Math.max(1, Number(e.target.value)) })
                }
                className="w-full bg-surface border border-border-subtle rounded-md px-3 py-2 text-sm focus:outline-none focus:border-brand tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-ink mb-1.5">
                একই নম্বরে সর্বোচ্চ Pending অর্ডার
              </label>
              <input
                type="number"
                min={1}
                max={10}
                value={formData.maxPendingOrdersPerPhone}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    maxPendingOrdersPerPhone: Math.max(1, Number(e.target.value)),
                  })
                }
                className="w-full bg-surface border border-border-subtle rounded-md px-3 py-2 text-sm focus:outline-none focus:border-brand tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-ink mb-1.5">
                একই IP থেকে ঘণ্টায় সর্বোচ্চ অর্ডার
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={formData.maxOrdersPerIpPerHour}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    maxOrdersPerIpPerHour: Math.max(1, Number(e.target.value)),
                  })
                }
                className="w-full bg-surface border border-border-subtle rounded-md px-3 py-2 text-sm focus:outline-none focus:border-brand tabular-nums"
              />
            </div>
          </div>
        </div>

        {/* SEO Settings */}
        <div className="bg-canvas p-5 rounded-lg border border-border-subtle space-y-4">
          <h3 className="font-bold text-base text-brand">SEO Settings (Global)</h3>

          <div>
            <label className="block text-xs font-bold text-ink mb-1.5">Default Site Title</label>
            <input
              type="text"
              value={formData.siteTitle || ''}
              onChange={(e) => setFormData({ ...formData, siteTitle: e.target.value })}
              className="w-full bg-surface border border-border-subtle rounded-md px-3.5 py-2 text-sm focus:outline-none focus:border-brand"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-ink mb-1.5">Default Site Description</label>
            <textarea
              value={formData.siteDescription || ''}
              onChange={(e) => setFormData({ ...formData, siteDescription: e.target.value })}
              className="w-full bg-surface border border-border-subtle rounded-md px-3.5 py-2 text-sm min-h-[96px] focus:outline-none focus:border-brand"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-ink mb-1.5">
              Default OG Image URL (For Facebook/Social Share)
            </label>
            <input
              type="url"
              value={formData.ogImage || ''}
              onChange={(e) => setFormData({ ...formData, ogImage: e.target.value })}
              className="w-full bg-surface border border-border-subtle rounded-md px-3.5 py-2 text-sm focus:outline-none focus:border-brand"
              placeholder="https://dulhanbd.com/og-image.jpg"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="bg-brand text-white px-7 py-3 rounded-md font-bold text-sm hover:bg-brand-hover transition-colors disabled:opacity-50"
        >
          {loading ? 'সংরক্ষণ করা হচ্ছে...' : 'সেভ করুন'}
        </button>
      </form>
    </div>
  );
}
