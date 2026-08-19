import React, { useState, useEffect } from 'react';
import { db } from '../../firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { formatImageUrl } from '../../utils/formatImage';
import ImageUploader from './ImageUploader';

export default function SiteSettingsManager() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    whatsappNumber: '01837639776',
    facebookUrl: 'https://www.facebook.com/dulhanbd',
    youtubeUrl: 'https://www.youtube.com/@dulhan-bd',
    headerLogo: '',
    footerLogo: '',
    pixelId: '',
    gtmId: '',
    capiToken: '',
    siteTitle: 'DulhanBD - Women\'s Fashion Accessories, Jewelry & Cosmetics',
    siteDescription: 'DulhanBD - Premium women\'s bags, clutches, jewelry collections, skincare & cosmetics, watches, and gift combos in Bangladesh.',
    ogImage: '',
    deliveryChargeInside: 70,
    deliveryChargeOutside: 120,
    bkashDiscountPercentage: 10
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const docRef = doc(db, 'settings', 'site_settings');
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setFormData(prev => ({
          ...prev,
          ...docSnap.data()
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
        headerLogo: formData.headerLogo ? formatImageUrl(formData.headerLogo.trim()) : '',
        footerLogo: formData.footerLogo ? formatImageUrl(formData.footerLogo.trim()) : '',
        ogImage: formData.ogImage ? formatImageUrl(formData.ogImage.trim()) : ''
      };
      await setDoc(doc(db, 'settings', 'site_settings'), payload);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (e) {
      console.error(e);
      alert('Error saving settings.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm">
      <h2 className="text-2xl font-bold mb-6">সাইট সেটিং ও SEO</h2>
      
      {success && (
        <div className="bg-green-50 text-green-700 p-4 rounded-xl mb-6 font-bold">
          সেটিং সফলভাবে আপডেট হয়েছে!
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6 max-w-2xl">
        {/* Logo & Branding */}
        <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
          <h3 className="font-bold text-lg mb-2 text-brand">লোগো ও ব্র্যান্ডিং (Logo & Branding)</h3>
          <p className="text-xs text-gray-500 mb-4">
            গুগল ড্রাইভ লিংক, ইমেজ লিংক দিন অথবা সরাসরি কম্পিউটার/মোবাইল থেকে ফাইল আপলোড করুন। খালি রাখলে ডিফল্ট লোগো প্রদর্শিত হবে।
          </p>
          
          <div className="space-y-5">
            <ImageUploader
              value={formData.headerLogo || ''}
              onChange={url => setFormData({...formData, headerLogo: url})}
              label="১. হেডার লোগো (Header Logo - ওয়েবসাইটের ওপরে প্রদর্শিত হবে)"
              placeholder="হেডার লোগোর ড্রাইভ/ইমেজ লিংক দিন অথবা ফাইল আপলোড করুন..."
            />

            <ImageUploader
              value={formData.footerLogo || ''}
              onChange={url => setFormData({...formData, footerLogo: url})}
              label="২. ফুটার লোগো (Footer Logo - ওয়েবসাইটের নিচে প্রদর্শিত হবে)"
              placeholder="ফুটার লোগোর ড্রাইভ/ইমেজ লিংক দিন অথবা ফাইল আপলোড করুন..."
            />
          </div>
        </div>

        <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
          <h3 className="font-bold text-lg mb-4 text-brand">Tracking & Analytics</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">
                Meta Pixel ID
              </label>
              <input
                type="text"
                value={formData.pixelId || ''}
                onChange={e => setFormData({...formData, pixelId: e.target.value})}
                className="w-full bg-white border border-gray-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-accent/20 focus:border-brand transition-all"
                placeholder="e.g. 123456789012345"
              />
              <p className="text-xs text-gray-500 mt-1">Leave blank to disable Meta Pixel tracking.</p>
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">
                Facebook Conversions API Access Token
              </label>
              <textarea
                value={formData.capiToken || ''}
                onChange={e => setFormData({...formData, capiToken: e.target.value})}
                className="w-full bg-white border border-gray-300 rounded-xl px-4 py-2 min-h-[80px] focus:ring-2 focus:ring-accent/20 focus:border-brand transition-all"
                placeholder="EAAI..."
              />
              <p className="text-xs text-gray-500 mt-1">Leave blank to disable CAPI. Required for Server-Side events.</p>
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">
                Google Tag Manager ID
              </label>
              <input
                type="text"
                value={formData.gtmId || ''}
                onChange={e => setFormData({...formData, gtmId: e.target.value})}
                className="w-full bg-white border border-gray-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-accent/20 focus:border-brand transition-all"
                placeholder="e.g. GTM-XXXXXXX"
              />
              <p className="text-xs text-gray-500 mt-1">Leave blank to disable Google Tag Manager.</p>
            </div>
          </div>
        </div>

        <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
          <h3 className="font-bold text-lg mb-4 text-brand">Customer Support & Social Links</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">
                WhatsApp নাম্বার (লাইভ সাপোর্ট ও অর্ডারের জন্য)
              </label>
              <input
                type="text"
                value={formData.whatsappNumber || ''}
                onChange={e => setFormData({...formData, whatsappNumber: e.target.value})}
                className="w-full bg-white border border-gray-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-accent/20 focus:border-brand transition-all"
                placeholder="e.g. 01700000000"
              />
              <p className="text-xs text-gray-500 mt-1">কাস্টমাররা এই ওয়াটসঅ্যাপ নাম্বারে সরাসরি মেসেজ দিয়ে লাইভ সাপোর্ট ও অর্ডার করতে পারবে।</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  Facebook Page URL
                </label>
                <input
                  type="text"
                  value={formData.facebookUrl || ''}
                  onChange={e => setFormData({...formData, facebookUrl: e.target.value})}
                  className="w-full bg-white border border-gray-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-accent/20 focus:border-brand transition-all"
                  placeholder="https://www.facebook.com/dulhanbd"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  YouTube Channel URL
                </label>
                <input
                  type="text"
                  value={formData.youtubeUrl || ''}
                  onChange={e => setFormData({...formData, youtubeUrl: e.target.value})}
                  className="w-full bg-white border border-gray-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-accent/20 focus:border-brand transition-all"
                  placeholder="https://www.youtube.com/@dulhan-bd"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
          <h3 className="font-bold text-lg mb-4 text-brand">Delivery & Payment Settings</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">
                ডেলিভারি চার্জ (ঢাকার ভিতরে)
              </label>
              <input
                type="number"
                value={formData.deliveryChargeInside}
                onChange={e => setFormData({...formData, deliveryChargeInside: Number(e.target.value)})}
                className="w-full bg-white border border-gray-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-accent/20 focus:border-brand transition-all"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">
                ডেলিভারি চার্জ (ঢাকার বাইরে)
              </label>
              <input
                type="number"
                value={formData.deliveryChargeOutside}
                onChange={e => setFormData({...formData, deliveryChargeOutside: Number(e.target.value)})}
                className="w-full bg-white border border-gray-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-accent/20 focus:border-brand transition-all"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">
                বিকাশ পেমেন্ট ডিসকাউন্ট (%)
              </label>
              <input
                type="number"
                value={formData.bkashDiscountPercentage}
                onChange={e => setFormData({...formData, bkashDiscountPercentage: Number(e.target.value)})}
                className="w-full bg-white border border-gray-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-accent/20 focus:border-brand transition-all"
              />
            </div>
          </div>
        </div>

        <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-4">
          <h3 className="font-bold text-lg mb-2 text-brand">SEO Settings (Global)</h3>
          
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">
              Default Site Title
            </label>
            <input
              type="text"
              value={formData.siteTitle || ''}
              onChange={e => setFormData({...formData, siteTitle: e.target.value})}
              className="w-full bg-white border border-gray-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-accent/20 focus:border-brand transition-all"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">
              Default Site Description
            </label>
            <textarea
              value={formData.siteDescription || ''}
              onChange={e => setFormData({...formData, siteDescription: e.target.value})}
              className="w-full bg-white border border-gray-300 rounded-xl px-4 py-2 min-h-[100px] focus:ring-2 focus:ring-accent/20 focus:border-brand transition-all"
            />
          </div>
          
          <ImageUploader
            value={formData.ogImage || ''}
            onChange={url => setFormData({...formData, ogImage: url})}
            label="Default OG Image (For Facebook/Social Share)"
            placeholder="ছবির লিংক দিন অথবা ফাইল আপলোড করুন..."
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="bg-brand text-white px-8 py-3 rounded-xl font-bold hover:bg-brand/90 transition-all disabled:opacity-50"
        >
          {loading ? 'সংরক্ষণ করা হচ্ছে...' : 'সেভ করুন'}
        </button>
      </form>
    </div>
  );
}
